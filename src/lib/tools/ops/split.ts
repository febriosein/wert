import { PDFDocument } from "@cantoo/pdf-lib";
import { openPdf, rotationOf, savePdf, viewOf } from "./document";
import { ToolError, type Progress } from "./errors";
import { formatPages } from "./pages";

export type SplitRule =
  /** One file per n pages. */
  | { by: "every"; n: number }
  /** One file per list of 0-based pages. */
  | { by: "ranges"; ranges: number[][] }
  /** Odd pages in one file, even pages in another. */
  | { by: "parity" }
  /** Files of at most this many bytes. */
  | { by: "size"; maxBytes: number }
  /** Cuts pages down the middle, for scans of an open book. */
  | { by: "halves"; onlyWide: boolean; rightFirst: boolean };

export interface OutFile {
  /** Without extension. */
  name: string;
  bytes: Uint8Array;
  pages: number;
  /** A PDF when left out. */
  type?: "jpg" | "png";
  /** Shown next to the name instead of the number of pages, e.g. an image's size. */
  detail?: string;
}

const MAX_FILES = 500;

export async function splitPdf(bytes: Uint8Array, rule: SplitRule, baseName: string, onProgress?: Progress): Promise<OutFile[]> {
  const src = await openPdf(bytes);
  const total = src.getPageCount();
  const width = String(total).length;
  const pad = (p: number) => String(p + 1).padStart(width, "0");

  if (rule.by === "halves") {
    const out = await cutInHalf(src, rule);
    return [{ name: `${baseName} - dibelah`, bytes: await savePdf(out), pages: out.getPageCount() }];
  }
  if (rule.by === "size") return splitBySize(src, rule.maxBytes, (a, b) => `${baseName} - hal ${a === b ? pad(a) : `${pad(a)}-${pad(b)}`}`, onProgress);

  let chunks: { pages: number[]; label: string }[];
  if (rule.by === "every") {
    if (!Number.isInteger(rule.n) || rule.n < 1) throw new ToolError("Isi jumlah halaman per file, minimal 1.");
    chunks = [];
    for (let i = 0; i < total; i += rule.n) {
      const pages = Array.from({ length: Math.min(rule.n, total - i) }, (_, k) => i + k);
      chunks.push({ pages, label: pages.length === 1 ? pad(i) : `${pad(i)}-${pad(pages[pages.length - 1])}` });
    }
  } else if (rule.by === "parity") {
    if (total < 2) throw new ToolError("PDF ini hanya punya satu halaman.");
    chunks = [0, 1].map((k) => ({
      pages: Array.from({ length: total }, (_, i) => i).filter((i) => i % 2 === k),
      label: k ? "genap" : "ganjil",
    }));
  } else {
    chunks = rule.ranges.map((pages) => ({ pages, label: formatPages(pages).replace(/, /g, "+") }));
  }
  if (chunks.length > MAX_FILES) throw new ToolError(`Hasilnya ${chunks.length} file. Maksimal ${MAX_FILES} file sekaligus.`);

  const files: OutFile[] = [];
  for (const [i, chunk] of chunks.entries()) {
    const label = chunk.label === "ganjil" || chunk.label === "genap" ? chunk.label : `hal ${chunk.label}`;
    files.push({ name: `${baseName} - ${label}`, bytes: await savePdf(await subset(src, chunk.pages)), pages: chunk.pages.length });
    onProgress?.((i + 1) / chunks.length);
  }
  return files;
}

async function subset(src: PDFDocument, pages: number[]): Promise<PDFDocument> {
  const out = await PDFDocument.create({ updateMetadata: false });
  for (const page of await out.copyPages(src, pages)) out.addPage(page);
  return out;
}

/** Longest runs of pages that stay under the limit. Fonts are shared, so sizes must be measured. */
async function splitBySize(
  src: PDFDocument,
  maxBytes: number,
  nameOf: (first: number, last: number) => string,
  onProgress?: Progress
): Promise<OutFile[]> {
  if (!(maxBytes >= 50 * 1024)) throw new ToolError("Ukuran maksimum terlalu kecil. Isi minimal 0,05 MB.");
  const total = src.getPageCount();
  const files: OutFile[] = [];
  const build = async (from: number, count: number) =>
    savePdf(await subset(src, Array.from({ length: count }, (_, i) => from + i)));

  let guess = total;
  for (let start = 0; start < total; ) {
    const left = total - start;
    let good = 0;
    let goodBytes: Uint8Array | null = null;
    let bad = left + 1;
    let count = Math.min(guess, left);
    while (bad - good > 1) {
      const bytes = await build(start, count);
      if (bytes.length <= maxBytes) {
        good = count;
        goodBytes = bytes;
        count = Math.min(bad - 1, count * 2);
      } else {
        bad = count;
        // Aim by how far over it was, but always inside the open interval
        count = Math.max(good + 1, Math.min(bad - 1, Math.floor((count * maxBytes) / bytes.length)));
      }
      if (count <= good) count = Math.min(bad - 1, good + Math.max(1, Math.floor((bad - good) / 2)));
      if (count === good) break;
    }
    // A single page over the limit still has to go somewhere
    const size = Math.max(good, 1);
    files.push({ name: nameOf(start, start + size - 1), bytes: goodBytes ?? (await build(start, 1)), pages: size });
    if (files.length > MAX_FILES) throw new ToolError("Hasilnya terlalu banyak file. Naikkan ukuran maksimumnya.");
    guess = size;
    start += size;
    onProgress?.(start / total);
  }
  return files;
}

async function cutInHalf(src: PDFDocument, rule: { onlyWide: boolean; rightFirst: boolean }): Promise<PDFDocument> {
  const views = src.getPages().map(viewOf);
  const plan = views.flatMap((v, page): { page: number; side: "left" | "right" | null }[] => {
    if (rule.onlyWide && v.w <= v.h) return [{ page, side: null }];
    return (rule.rightFirst ? (["right", "left"] as const) : (["left", "right"] as const)).map((side) => ({ page, side }));
  });
  if (plan.every((p) => p.side === null)) {
    throw new ToolError("Tidak ada halaman mendatar untuk dibelah. Matikan pilihan \"hanya halaman mendatar\" kalau semua halaman mau dibelah.");
  }
  const out = await PDFDocument.create({ updateMetadata: false });
  const pages = await out.copyPages(src, plan.map((p) => p.page));
  plan.forEach(({ side }, i) => {
    const page = out.addPage(pages[i]);
    if (!side) return;
    const box = page.getCropBox();
    const r = rotationOf(page);
    // Which half of the unturned page the reader sees on that side
    const low = r === 0 || r === 90 ? side === "left" : side === "right";
    const alongX = r % 180 === 0;
    const w = alongX ? box.width / 2 : box.width;
    const h = alongX ? box.height : box.height / 2;
    const x = alongX && !low ? box.x + w : box.x;
    const y = !alongX && !low ? box.y + h : box.y;
    page.setMediaBox(x, y, w, h);
    page.setCropBox(x, y, w, h);
  });
  return out;
}
