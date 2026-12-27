import type { PDFDocumentProxy } from "pdfjs-dist";
import type { PageImage } from "../ops/compress";
import { withDensity } from "../ops/density";
import { ToolError, type Progress } from "../ops/errors";

interface DrawOptions {
  /** Dots per inch. */
  dpi: number;
  type: "jpg" | "png";
  /** JPEG quality, 0–1. */
  quality?: number;
  gray?: boolean;
  /** 0-based; every page when left out. */
  pages?: number[];
  /** Keep the paper transparent instead of white. */
  clear?: boolean;
}

export interface DrawnPage {
  /** 0-based. */
  page: number;
  bytes: Uint8Array;
  /** Pixels. */
  width: number;
  height: number;
  /** Page size in points. */
  w: number;
  h: number;
}

/** Largest picture to make, in pixels. Safari on phones and tablets silently gives empty ones above its limit. */
function maxPixels(): number {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return ios ? 16_000_000 : 100_000_000;
}

/** Sharpness a page can really be drawn at: posters would need more pixels than a browser allows. */
export function reachableDpi(size: { w: number; h: number }, dpi: number): number {
  const [w, h] = [size.w / 72, size.h / 72];
  return Math.min(dpi, Math.sqrt(maxPixels() / (w * h)), 16_000 / Math.max(w, h));
}

/** Pages as pictures. One at a time on the same canvas, so memory use stays level. */
export async function drawPages(doc: PDFDocumentProxy, o: DrawOptions, onProgress?: Progress, signal?: AbortSignal): Promise<DrawnPage[]> {
  const drawn: DrawnPage[] = [];
  const pages = o.pages ?? Array.from({ length: doc.numPages }, (_, i) => i);
  const canvas = document.createElement("canvas");
  // Asked for before pdf.js does, which would ask for one without transparency
  if (o.clear) canvas.getContext("2d");
  try {
    for (const [i, index] of pages.entries()) {
      signal?.throwIfAborted();
      const page = await doc.getPage(index + 1);
      const size = page.getViewport({ scale: 1 });
      const dpi = reachableDpi({ w: size.width, h: size.height }, o.dpi);
      const viewport = page.getViewport({ scale: dpi / 72 });
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      // "print" doesn't wait for animation frames, which stop while the tab is in the background
      await page.render({ canvas, viewport, intent: "print", background: o.clear ? "rgba(0,0,0,0)" : undefined }).promise;
      if (o.gray) toGray(canvas);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, o.type === "jpg" ? "image/jpeg" : "image/png", o.quality));
      if (!blob) throw new ToolError("Memori perangkat ini tidak cukup untuk gambar sebesar itu. Pilih ketajaman yang lebih rendah.");
      const bytes = withDensity(new Uint8Array(await blob.arrayBuffer()), Math.round(dpi));
      drawn.push({ page: index, bytes, width: canvas.width, height: canvas.height, w: size.width, h: size.height });
      page.cleanup();
      onProgress?.((i + 1) / pages.length);
    }
  } finally {
    canvas.width = canvas.height = 0;
  }
  return drawn;
}

/** Every page as a JPEG with its size on paper, to build a PDF of pictures from. */
export async function pageImages(
  doc: PDFDocumentProxy,
  options: { dpi: number; quality: number; gray?: boolean },
  onProgress?: Progress,
  signal?: AbortSignal
): Promise<PageImage[]> {
  return (await drawPages(doc, { ...options, type: "jpg" }, onProgress, signal)).map(({ bytes, w, h }) => ({ jpeg: bytes, w, h }));
}

function toGray(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  ctx.putImageData(image, 0, 0);
}
