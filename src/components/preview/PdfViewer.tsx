"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { cn } from "@/lib/utils";

/** Runtime assets copied from pdfjs-dist by scripts/copy-pdfjs-assets.mjs. */
const ASSETS = "/pdfjs/";

export class PreviewHttpError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

/** Loads a PDF from a same-origin URL with pdf.js (no browser PDF plugin needed). */
export async function loadPdf(url: string): Promise<PDFDocumentProxy> {
  // Fetch ourselves: one request (no Range round-trips) and real HTTP status codes for errors.
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) throw new PreviewHttpError(res.status);
  const data = new Uint8Array(await res.arrayBuffer());

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${ASSETS}pdf.worker.min.mjs`;
  // pdf.js 6 never evaluates font code, so there is no isEvalSupported switch to turn off.
  return pdfjs.getDocument({
    data,
    standardFontDataUrl: `${ASSETS}standard_fonts/`,
    cMapUrl: `${ASSETS}cmaps/`,
    cMapPacked: true,
    wasmUrl: `${ASSETS}wasm/`,
    iccUrl: `${ASSETS}iccs/`,
  }).promise;
}

interface PageSize {
  w: number;
  h: number;
}

/**
 * Draws every page of a PDF on canvases, works the same in every browser (also Android,
 * where PDFs cannot be shown inside a page, and Chrome set to "download PDFs").
 * Pages render only near the viewport and are released when far away, so long
 * documents stay light.
 */
export function PdfViewer({
  url,
  zoom,
  onStatus,
  onDocument,
}: {
  url: string;
  /** Percent of the fitted width. */
  zoom: number;
  onStatus: (status: "ready" | "error", error?: unknown) => void;
  onDocument?: (doc: PDFDocumentProxy | null) => void;
}) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<PageSize[]>([]);
  const [fitWidth, setFitWidth] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  // Latest callbacks without re-running the loader.
  const statusRef = useRef(onStatus);
  const documentRef = useRef(onDocument);
  useEffect(() => {
    statusRef.current = onStatus;
    documentRef.current = onDocument;
  });

  useEffect(() => {
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;
    (async () => {
      try {
        loaded = await loadPdf(url);
        const sizes: PageSize[] = [];
        for (let i = 1; i <= loaded.numPages; i++) {
          const page = await loaded.getPage(i);
          const v = page.getViewport({ scale: 1 });
          sizes.push({ w: v.width, h: v.height });
        }
        if (cancelled) return;
        setDoc(loaded);
        setPages(sizes);
        documentRef.current?.(loaded);
        statusRef.current("ready");
      } catch (err) {
        if (!cancelled) statusRef.current("error", err);
      }
    })();
    return () => {
      cancelled = true;
      documentRef.current?.(null);
      void loaded?.loadingTask.destroy();
    };
  }, [url]);

  // Fit pages to the available width (minus a little breathing room), up to a comfortable max.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    // ResizeObserver also reports the initial size right after observe().
    const ro = new ResizeObserver(() => setFitWidth(Math.min(el.clientWidth - 24, 900)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scaleWidth = Math.max(160, Math.round((fitWidth * zoom) / 100));

  return (
    <div ref={rootRef} className="flex min-h-full flex-col items-center gap-4 px-3 py-4 sm:py-6">
      {doc && fitWidth > 0 && (
        <>
          <p className="sr-only">{pages.length} halaman</p>
          {pages.map((size, i) => (
            <PdfPage key={i} doc={doc} pageNumber={i + 1} size={size} cssWidth={scaleWidth} />
          ))}
        </>
      )}
    </div>
  );
}

/** The nearest ancestor that scrolls vertically, or null for the page itself. */
function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (/(auto|scroll|overlay)/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

function PdfPage({
  doc,
  pageNumber,
  size,
  cssWidth,
}: {
  doc: PDFDocumentProxy;
  pageNumber: number;
  size: PageSize;
  cssWidth: number;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const cssHeight = Math.round((cssWidth * size.h) / size.w);

  // Render only around the visible part of the scroll area; release far-away pages. The scroll
  // area itself must be the observer's root: measured against the window, the margin is cut off
  // by the dialog's scroll box and pages would only draw once already on screen.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), {
      root: scrollParent(el),
      rootMargin: "1200px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!near) {
      // Free the bitmap memory of pages far off screen.
      canvas.width = 0;
      canvas.height = 0;
      return;
    }
    let task: RenderTask | null = null;
    let cancelled = false;
    (async () => {
      const page = await doc.getPage(pageNumber);
      if (cancelled) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (cssWidth / size.w) * ratio });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      task = page.render({ canvas, viewport });
      try {
        await task.promise;
        if (!cancelled) setDrawn(true);
      } catch {
        /* cancelled by a newer render */
      }
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, pageNumber, near, cssWidth, size.w]);

  return (
    <div
      ref={boxRef}
      className={cn("relative shrink-0 overflow-hidden rounded-sm bg-white shadow-md", !drawn && "animate-pulse")}
      style={{ width: cssWidth, height: cssHeight }}
    >
      <canvas
        ref={canvasRef}
        aria-label={`Halaman ${pageNumber}`}
        role="img"
        className="block size-full"
      />
    </div>
  );
}

/**
 * Print fallback for browsers without a built-in PDF viewer: renders each page to a JPEG
 * (about 150 dpi) and returns a printable HTML document plus the blob URLs to revoke later.
 */
export async function pdfToPrintableHtml(doc: PDFDocumentProxy): Promise<{ html: string; urls: string[] }> {
  const urls: string[] = [];
  const imgs: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 150 / 72 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    canvas.width = 0;
    canvas.height = 0;
    if (!blob) continue;
    const u = URL.createObjectURL(blob);
    urls.push(u);
    imgs.push(`<img src="${u}" alt="">`);
  }
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page { margin: 0; }
html, body { margin: 0; padding: 0; }
img { display: block; width: 100%; height: auto; break-after: page; }
img:last-child { break-after: auto; }
</style></head><body>${imgs.join("")}</body></html>`;
  return { html, urls };
}
