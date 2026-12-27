import { ToolError } from "./errors";

/**
 * Page numbers as people type them: "1-3, 7, 10-" (also "1–3", spaces and trailing commas).
 * Returns one list of 0-based pages per comma-separated part, in the order written.
 */
export function parseRanges(text: string, total: number): number[][] {
  const parts = text
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) throw new ToolError("Tulis halaman yang dipilih, misalnya 1-3, 7.");

  return parts.map((part) => {
    const m = /^(\d+)?\s*(?:([-–—]|sampai|s\/d)\s*(\d+)?)?$/i.exec(part);
    if (!m || (!m[1] && !m[3])) throw new ToolError(`"${part}" bukan nomor halaman. Contoh: 1-3, 7.`);
    const from = m[1] ? Number(m[1]) : 1;
    const to = m[3] ? Number(m[3]) : m[2] ? total : from;
    if (from < 1 || to < 1 || from > total || to > total) {
      throw new ToolError(`Halaman ${part} tidak ada. PDF ini punya ${total} halaman.`);
    }
    const step = from <= to ? 1 : -1;
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from - 1 + i * step);
  });
}

/** The same text as one list without repeats, e.g. for selecting pages. */
export function parsePages(text: string, total: number): number[] {
  return [...new Set(parseRanges(text, total).flat())];
}

/** 0-based pages back to text: [0,1,2,6] → "1-3, 7". */
export function formatPages(pages: number[]): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (sorted[j + 1] === sorted[j] + 1) j++;
    out.push(i === j ? `${sorted[i] + 1}` : `${sorted[i] + 1}-${sorted[j] + 1}`);
    i = j + 1;
  }
  return out.join(", ");
}

const PT_PER_MM = 72 / 25.4;
export const mm = (v: number) => v * PT_PER_MM;

export type PaperName = "a4" | "f4" | "a5" | "a3" | "letter" | "legal";

/** Portrait sizes in points. F4/folio as sold in Indonesia: 215 × 330 mm. */
export const PAPER: Record<PaperName, { label: string; w: number; h: number }> = {
  a4: { label: "A4", w: 595.28, h: 841.89 },
  f4: { label: "F4 / Folio", w: mm(215), h: mm(330) },
  a5: { label: "A5", w: 419.53, h: 595.28 },
  a3: { label: "A3", w: 841.89, h: 1190.55 },
  letter: { label: "Letter", w: 612, h: 792 },
  legal: { label: "Legal", w: 612, h: 1008 },
};

const ROMAN: [number, string][] = [
  [1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"],
  [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"],
];

export type NumberStyle = "1" | "i" | "I" | "a" | "A";

/** 4 → "4", "iv", "IV", "d", "D". */
export function formatNumber(n: number, style: NumberStyle): string {
  if (style === "1" || n < 1) return String(n);
  if (style === "a" || style === "A") {
    let s = "";
    for (let v = n; v > 0; v = Math.floor((v - 1) / 26)) s = String.fromCharCode(97 + ((v - 1) % 26)) + s;
    return style === "a" ? s : s.toUpperCase();
  }
  let s = "";
  let left = n;
  for (const [value, letters] of ROMAN) while (left >= value) { s += letters; left -= value; }
  return style === "i" ? s : s.toUpperCase();
}
