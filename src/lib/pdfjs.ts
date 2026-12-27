import type { PDFDocumentProxy } from "pdfjs-dist";

/**
 * pdf.js, loaded on demand. The legacy build on purpose: the modern one fails outright on browsers
 * from before about mid-2025 ("toHex is not a function"), which photocopy shops still run.
 */
export async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const assets = assetsOf(pdfjs.version);
  pdfjs.GlobalWorkerOptions.workerSrc = `${assets}pdf.worker.min.mjs`;
  return pdfjs;
}

/** Runtime files copied by scripts/copy-vendor-assets.mjs, in a folder named after the version. */
const assetsOf = (version: string) => `/vendor/pdfjs-${version}/`;

/** Opens a PDF from its bytes (pdf.js takes ownership of the array: pass a copy to keep yours). */
export async function openPdfjs(data: Uint8Array, password?: string): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfjs();
  const assets = assetsOf(pdfjs.version);
  // pdf.js 6 never evaluates font code, so there is no isEvalSupported switch to turn off.
  return pdfjs.getDocument({
    data,
    password,
    standardFontDataUrl: `${assets}standard_fonts/`,
    cMapUrl: `${assets}cmaps/`,
    cMapPacked: true,
    wasmUrl: `${assets}wasm/`,
    iccUrl: `${assets}iccs/`,
  }).promise;
}
