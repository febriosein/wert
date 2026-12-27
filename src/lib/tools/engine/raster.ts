import type { PDFDocumentProxy } from "pdfjs-dist";
import type { PageImage } from "../ops/compress";
import type { Progress } from "../ops/errors";

/** Draws every page as a JPEG. One page at a time, so memory use stays level. */
export async function drawPages(
  doc: PDFDocumentProxy,
  { dpi, quality, gray }: { dpi: number; quality: number; gray?: boolean },
  onProgress?: Progress,
  signal?: AbortSignal
): Promise<PageImage[]> {
  const pages: PageImage[] = [];
  const canvas = document.createElement("canvas");
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      signal?.throwIfAborted();
      const page = await doc.getPage(n);
      const size = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: dpi / 72 });
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      // "print" doesn't wait for animation frames, which stop while the tab is in the background
      await page.render({ canvas, viewport, intent: "print" }).promise;
      if (gray) toGray(canvas);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (!blob) throw new Error("canvas is empty");
      pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), w: size.width, h: size.height });
      page.cleanup();
      onProgress?.(n / doc.numPages);
    }
  } finally {
    canvas.width = canvas.height = 0;
  }
  return pages;
}

function toGray(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  ctx.putImageData(image, 0, 0);
}
