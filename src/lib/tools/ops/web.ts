import { readable, type Qpdf } from "../engine/qpdf";

/**
 * Orders the file so that a browser can show the first page while the rest is still coming in
 * ("linearized", or "fast web view" in Acrobat). Nothing visible changes.
 */
export async function forWeb(bytes: Uint8Array, qpdf: Qpdf): Promise<Uint8Array> {
  return qpdf(bytes, ["--linearize", "--object-streams=generate"]).catch((err) => {
    throw readable(err);
  });
}

/** Whether a PDF is ordered that way already. Editing a file afterwards undoes it: its length no longer matches. */
export function isForWeb(bytes: Uint8Array): boolean {
  const head = String.fromCharCode(...bytes.subarray(0, 1024));
  const length = /\/Linearized\b/.test(head) && /\/L\s+(\d+)/.exec(head);
  return !!length && Number(length[1]) === bytes.length;
}
