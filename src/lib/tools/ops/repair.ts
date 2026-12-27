import { PDFName, PDFNumber } from "@cantoo/pdf-lib";
import { isDamaged, readable, type Qpdf } from "../engine/qpdf";
import { openPdf, savePdf } from "./document";
import { ToolError } from "./errors";

/**
 * Runs qpdf on PDFs as they come from users. Browsers quietly open slightly damaged ones (a download
 * that was cut off, a wrong index, stray bytes at the end), but this build of qpdf refuses them.
 * Those are written anew by pdf-lib first. `extra` are more PDFs, by path.
 */
export async function runOnAny(qpdf: Qpdf, bytes: Uint8Array, args: string[], { extra = {}, password }: { extra?: Record<string, Uint8Array>; password?: string } = {}) {
  try {
    return await qpdf(bytes, args, extra);
  } catch (err) {
    if (!isDamaged(err)) throw readable(err);
  }
  const mended = await mend(bytes, password);
  const others: Record<string, Uint8Array> = {};
  for (const [path, pdf] of Object.entries(extra)) others[path] = await mend(pdf);
  return qpdf(mended, args, others).catch((err) => {
    throw readable(err);
  });
}

async function mend(bytes: Uint8Array, password?: string): Promise<Uint8Array> {
  const doc = await openPdf(bytes, password);
  // Better no result than one that silently lacks a page
  const recorded = doc.catalog.Pages().get(PDFName.of("Count"));
  if (recorded instanceof PDFNumber && doc.getPageCount() < recorded.asNumber()) throw new ToolError("PDF ini rusak: ada halaman yang tidak bisa dibaca.", "broken");
  return savePdf(doc);
}
