import type { Qpdf } from "../engine/qpdf";
import { ToolError } from "./errors";
import { formatPages } from "./pages";
import { runOnAny } from "./repair";

export interface OverlayOptions {
  /** On top of the document, or behind it. */
  layer: "atas" | "bawah";
  /** 0-based pages of the document that get a page of the other PDF. */
  pages: number[];
  /** What to do when the other PDF has fewer pages: stop, keep using its last page, or start again. */
  then: "berhenti" | "terakhir" | "ulang";
}

/** Which page of the other PDF lands on the n-th chosen page (both 0-based), or null for none. */
export function overlayPage(n: number, count: number, then: OverlayOptions["then"]): number | null {
  if (n < count) return n;
  return then === "berhenti" ? null : then === "terakhir" ? count - 1 : n % count;
}

/** Size of a page on the page it lands on: centred, made smaller when it doesn't fit, never larger. */
export const overlayScale = (page: { w: number; h: number }, other: { w: number; h: number }) => Math.min(1, page.w / other.w, page.h / other.h);

/** Puts the pages of one PDF over or under those of another, upright as readers show them. See overlayScale. */
export async function overlayPdf(base: Uint8Array, other: Uint8Array, o: OverlayOptions, qpdf: Qpdf): Promise<Uint8Array> {
  if (o.pages.length === 0) throw new ToolError("Pilih minimal satu halaman.");
  const repeat = o.then === "terakhir" ? ["--repeat=z"] : o.then === "ulang" ? ["--repeat=1-z"] : [];
  const args = [
    // Without this the result would keep the restrictions of the first PDF
    "--decrypt",
    o.layer === "atas" ? "--overlay" : "--underlay",
    "/other.pdf",
    `--to=${formatPages(o.pages).replaceAll(" ", "")}`,
    "--from=1-z",
    ...repeat,
    "--",
    "--object-streams=generate",
  ];
  return runOnAny(qpdf, base, args, { extra: { "/other.pdf": other } });
}
