import { StandardFonts, degrees, rgb } from "@cantoo/pdf-lib";
import { openPdf, savePdf, viewOf } from "./document";
import { ToolError } from "./errors";
import { formatNumber, mm, type NumberStyle } from "./pages";

export type NumberFont = "times" | "helvetica" | "courier";

export interface NumberOptions {
  /** {n} is the page's number, {total} the last number. */
  pattern: string;
  style: NumberStyle;
  vertical: "atas" | "bawah";
  /** "luar" puts it on the outer edge for two-sided prints: right on odd pages, left on even ones. */
  horizontal: "kiri" | "tengah" | "kanan" | "luar";
  font: NumberFont;
  size: number;
  /** Distance from the paper's edges, in millimetres. */
  margin: number;
  /** 0-based first and last page that get a number. */
  from: number;
  to: number;
  /** Number of the first of those pages. */
  start: number;
}

const FONTS: Record<NumberFont, StandardFonts> = {
  times: StandardFonts.TimesRoman,
  helvetica: StandardFonts.Helvetica,
  courier: StandardFonts.Courier,
};

export async function addPageNumbers(bytes: Uint8Array, o: NumberOptions): Promise<Uint8Array> {
  const doc = await openPdf(bytes);
  const pages = doc.getPages();
  if (o.from > o.to || o.from < 0 || o.from >= pages.length) throw new ToolError("Halaman awal penomoran tidak ada di PDF ini.");
  if (!o.pattern.includes("{n}")) throw new ToolError("Pola nomor harus memuat {n}, tempat nomornya muncul.");
  if (!(o.start >= 1)) throw new ToolError("Nomor pertama minimal 1.");
  const to = Math.min(o.to, pages.length - 1);
  const total = formatNumber(o.start + to - o.from, o.style);
  const font = await doc.embedFont(FONTS[o.font]);
  const margin = mm(o.margin);

  for (let i = o.from; i <= to; i++) {
    const page = pages[i];
    const view = viewOf(page);
    const text = o.pattern.replaceAll("{n}", formatNumber(o.start + i - o.from, o.style)).replaceAll("{total}", total);
    let width: number;
    try {
      width = font.widthOfTextAtSize(text, o.size);
    } catch {
      throw new ToolError("Pola nomor memuat karakter yang tidak didukung. Pakai huruf dan tanda baca biasa.");
    }
    // Two-sided prints: odd sheets have their outer edge on the right
    const side = o.horizontal === "luar" ? (i % 2 === 0 ? "kanan" : "kiri") : o.horizontal;
    const x = side === "kiri" ? margin : side === "kanan" ? view.w - margin - width : (view.w - width) / 2;
    const y = o.vertical === "bawah" ? margin : view.h - margin - o.size * 0.72;
    page.drawText(text, { ...view.at(x, y), size: o.size, font, color: rgb(0, 0, 0), rotate: degrees(view.angle) });
  }
  return savePdf(doc);
}
