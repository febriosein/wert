import { openPdfjs } from "@/lib/pdfjs";
import { pdfToPrintableHtml } from "@/components/preview/PdfViewer";

/** Prints a PDF that only exists in this tab, without leaving the page. */
export async function printPdf(bytes: Uint8Array): Promise<void> {
  const frame = document.createElement("iframe");
  frame.title = "Bingkai cetak";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  // Not display:none: a browser's PDF viewer does not load in a hidden frame
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;pointer-events:none";
  const urls: string[] = [];
  const cleanup = () =>
    window.setTimeout(() => {
      frame.remove();
      urls.forEach((u) => URL.revokeObjectURL(u));
    }, 60_000);

  const loaded = new Promise<void>((resolve) => {
    frame.onload = () => {
      if (!frame.src && !frame.srcdoc) return;
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } finally {
        cleanup();
        resolve();
      }
    };
  });

  if (navigator.pdfViewerEnabled === false) {
    // No built-in PDF viewer (Android, or set to download PDFs): print pictures of the pages
    const doc = await openPdfjs(bytes.slice());
    const printable = await pdfToPrintableHtml(doc);
    urls.push(...printable.urls);
    frame.srcdoc = printable.html;
  } else {
    const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" }));
    urls.push(url);
    frame.src = url;
  }
  document.body.append(frame);
  await loaded;
}
