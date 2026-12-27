import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFPageLeaf,
  PDFRef,
  PDFStream,
  degrees,
  type PDFFont,
  type PDFObject,
  type PDFPage,
} from "@cantoo/pdf-lib";
import { ToolError, wrongPassword } from "./errors";
import { PAPER, type PaperName } from "./pages";

const name = (s: string) => PDFName.of(s);

/** Opens a PDF for editing. PDFs that only restrict printing or copying open without a password. */
export async function openPdf(bytes: Uint8Array, password = ""): Promise<PDFDocument> {
  if (!hasPdfHeader(bytes)) throw new ToolError("File ini bukan PDF.", "broken");
  const options = { updateMetadata: false, throwOnInvalidObject: false } as const;
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, options);
  } catch (err) {
    if (!/encrypt/i.test(String((err as Error)?.message))) {
      throw new ToolError("PDF ini rusak atau tidak bisa dibaca.", "broken");
    }
    try {
      doc = await PDFDocument.load(bytes, { ...options, password });
    } catch (locked) {
      if (password) throw /password/i.test(String((locked as Error)?.message)) ? wrongPassword() : new ToolError("PDF ini rusak atau tidak bisa dibaca.", "broken");
      throw new ToolError("PDF ini dikunci dengan sandi. Buka kuncinya dulu, lalu coba lagi.", "locked");
    }
  }
  // A damaged file can open and only fail once its pages are read
  let count = 0;
  try {
    const pages = doc.getPages();
    count = pages.length;
    // Pages may share one list of drawing instructions: adding to one would add to all of them
    for (const { node } of pages) {
      const contents = node.get(name("Contents"));
      const list = contents instanceof PDFRef ? doc.context.lookup(contents) : null;
      if (list instanceof PDFArray) node.set(name("Contents"), list.clone(doc.context));
    }
  } catch {
    throw new ToolError("PDF ini rusak atau tidak bisa dibaca.", "broken");
  }
  if (count === 0) throw new ToolError("PDF ini tidak punya halaman.", "broken");
  return doc;
}

/** The header may sit after a few stray bytes, as many real files have. */
function hasPdfHeader(bytes: Uint8Array) {
  const head = String.fromCharCode(...bytes.subarray(0, 1024));
  return head.includes("%PDF-");
}

export function savePdf(doc: PDFDocument): Promise<Uint8Array> {
  return doc.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false, rewrite: true });
}

/**
 * The built-in PDF fonts know Latin letters only, and pdf-lib writes "?" for everything else.
 * Better to say so than to print question marks.
 */
export function requireLetters(font: PDFFont, text: string, what: string) {
  const mark = font.encodeText("?").toString();
  const unknown = [...new Set(text)].filter((c) => c !== "?" && font.encodeText(c).toString() === mark);
  if (unknown.length) throw new ToolError(`${what} memuat karakter yang tidak didukung: ${unknown.slice(0, 5).join(" ")}. Pakai huruf, angka, dan tanda baca biasa.`);
}

const norm = (angle: number) => ((Math.round(angle / 90) * 90) % 360 + 360) % 360;

export const rotationOf = (page: PDFPage) => norm(page.getRotation().angle);

export function turnPage(page: PDFPage, by: number) {
  if (norm(by)) page.setRotation(degrees(norm(page.getRotation().angle + by)));
}

/** A page as the reader sees it: its visible box, turned by /Rotate. */
export interface View {
  /** Visible width and height, in points. */
  w: number;
  h: number;
  /** Angle that makes added text read upright. */
  angle: number;
  /** Page coordinates of a point measured from the visible bottom-left corner. */
  at(x: number, y: number): { x: number; y: number };
}

export function viewOf(page: PDFPage): View {
  const box = page.getCropBox();
  const r = rotationOf(page);
  const [w, h] = r % 180 ? [box.height, box.width] : [box.width, box.height];
  const at = (x: number, y: number) => {
    if (r === 90) return { x: box.x + box.width - y, y: box.y + x };
    if (r === 180) return { x: box.x + box.width - x, y: box.y + box.height - y };
    if (r === 270) return { x: box.x + y, y: box.y + box.height - x };
    return { x: box.x + x, y: box.y + y };
  };
  return { w, h, angle: r, at };
}

/** Scales a page to fit a paper size, centred, keeping its orientation. */
export function fitPage(page: PDFPage, target: { w: number; h: number }) {
  const view = viewOf(page);
  const wide = view.w > view.h;
  const [short, long] = [Math.min(target.w, target.h), Math.max(target.w, target.h)];
  const [tw, th] = wide ? [long, short] : [short, long];
  if (Math.abs(tw - view.w) < 1 && Math.abs(th - view.h) < 1) return;

  const box = page.getCropBox();
  const scale = Math.min(tw / view.w, th / view.h);
  // Paper size in the page's own (unturned) direction
  const [pw, ph] = view.angle % 180 ? [th, tw] : [tw, th];
  if (Math.abs(scale - 1) > 0.001) {
    page.scaleContent(scale, scale);
    page.scaleAnnotations(scale, scale);
  }
  const x = box.x * scale - (pw - box.width * scale) / 2;
  const y = box.y * scale - (ph - box.height * scale) / 2;
  for (const key of ["BleedBox", "TrimBox", "ArtBox"]) page.node.delete(name(key));
  page.setMediaBox(x, y, pw, ph);
  page.setCropBox(x, y, pw, ph);
}

export interface PageChoice {
  /** 0-based page of the original. */
  page: number;
  /** Degrees to add, clockwise. */
  rotate?: number;
}

/**
 * Keeps the chosen pages of one PDF, in the order given. Works on the original document, so
 * bookmarks, links and form fields of the kept pages survive. Pages left out are really gone:
 * everything only they used is removed from the file.
 */
export async function arrangePages(bytes: Uint8Array, choices: PageChoice[]): Promise<Uint8Array> {
  if (choices.length === 0) throw new ToolError("Minimal satu halaman harus tersisa.");
  const doc = await openPdf(bytes);
  const pages = doc.getPages();
  for (const c of choices) {
    if (!pages[c.page]) throw new ToolError(`Halaman ${c.page + 1} tidak ada.`);
    if (c.rotate) turnPage(pages[c.page], c.rotate);
  }

  const kept = choices.map((c) => c.page);
  if (new Set(kept).size !== kept.length) throw new ToolError("Satu halaman dipilih dua kali.");
  const inOrder = kept.length === pages.length && kept.every((p, i) => p === i);
  if (!inOrder) {
    const keep = new Set(kept);
    const dropped = pages.filter((_, i) => !keep.has(i));
    rebuildPageTree(doc, kept.map((i) => pages[i]));
    if (dropped.length) forgetPages(doc, dropped);
    doc.catalog.delete(name("PageLabels")); // numbered by position, now wrong
    await removeUnreachable(doc);
  }
  return savePdf(doc);
}

/** One flat page tree with exactly these pages. */
function rebuildPageTree(doc: PDFDocument, pages: PDFPage[]) {
  const rootRef = doc.catalog.get(name("Pages")) as PDFRef;
  const root = doc.context.lookup(rootRef, PDFDict);
  for (const page of pages) {
    // Attributes a page inherited from a tree node that is about to go
    for (const key of PDFPageLeaf.InheritableEntries) {
      const value = page.node.getInheritableAttribute(name(key));
      if (value && !page.node.get(name(key))) page.node.set(name(key), value);
    }
  }
  for (const key of PDFPageLeaf.InheritableEntries) root.delete(name(key));
  for (const page of pages) page.node.set(name("Parent"), rootRef);
  root.set(name("Kids"), doc.context.obj(pages.map((p) => p.ref)));
  root.set(name("Count"), PDFNumber.of(pages.length));
}

function forgetPages(doc: PDFDocument, dropped: PDFPage[]) {
  const { context, catalog } = doc;
  for (const page of dropped) {
    const annots = page.node.lookup(name("Annots"));
    if (annots instanceof PDFArray) {
      for (const a of annots.asArray()) if (a instanceof PDFRef) context.delete(a);
    }
    context.delete(page.ref);
  }
  // The accessibility tree can repeat the text of removed pages
  catalog.delete(name("StructTreeRoot"));
  catalog.delete(name("MarkInfo"));
  const open = catalog.lookup(name("OpenAction"));
  if (open instanceof PDFArray && open.get(0) instanceof PDFRef && !context.lookup(open.get(0))) {
    catalog.delete(name("OpenAction"));
  }
  const form = catalog.lookup(name("AcroForm"));
  if (form instanceof PDFDict) pruneFields(doc, form, "Fields");
}

/** Drops form fields whose boxes were all on removed pages. Returns whether any are left. */
function pruneFields(doc: PDFDocument, owner: PDFDict, key: "Fields" | "Kids"): boolean {
  const list = owner.lookup(name(key));
  if (!(list instanceof PDFArray)) return true;
  const alive = list.asArray().filter((item) => {
    const field = item instanceof PDFRef ? doc.context.lookup(item) : item;
    return field instanceof PDFDict && pruneFields(doc, field, "Kids");
  });
  owner.set(name(key), doc.context.obj(alive as PDFObject[]));
  return alive.length > 0;
}

/** Deletes every object nothing points to any more (pdf-lib would write them all). */
export async function removeUnreachable(doc: PDFDocument) {
  await doc.flush();
  const { context } = doc;
  const seen = new Set<string>();
  const queue: (PDFObject | undefined)[] = [context.trailerInfo.Root, context.trailerInfo.Info];
  while (queue.length) {
    const obj = queue.pop();
    if (obj instanceof PDFRef) {
      if (seen.has(obj.tag)) continue;
      seen.add(obj.tag);
      queue.push(context.lookup(obj));
    } else if (obj instanceof PDFDict) {
      for (const [, value] of obj.entries()) queue.push(value);
    } else if (obj instanceof PDFArray) {
      queue.push(...obj.asArray());
    } else if (obj instanceof PDFStream) {
      queue.push(obj.dict);
    }
  }
  for (const [ref] of context.enumerateIndirectObjects()) if (!seen.has(ref.tag)) context.delete(ref);
}

/** Pages for a combined PDF, from any of the sources. */
export type MergeItem = { source: number; page: number; rotate?: number } | "blank";

export interface MergeOptions {
  /** Same paper for every page: a paper size, or the size of the first page. */
  paper: "asli" | "pertama" | PaperName;
}

/** Combines pages of several PDFs into one, in the order given. */
export async function mergePages(
  sources: Uint8Array[],
  items: MergeItem[],
  options: MergeOptions,
  onProgress?: (fraction: number) => void
): Promise<Uint8Array> {
  if (!items.some((i) => i !== "blank")) throw new ToolError("Belum ada halaman yang dipilih.");
  const out = await PDFDocument.create({ updateMetadata: false });
  const copied = new Map<string, PDFPage>();
  for (const [s, bytes] of sources.entries()) {
    const wanted = items.flatMap((i) => (i !== "blank" && i.source === s ? [i.page] : []));
    if (wanted.length) {
      const doc = await openPdf(bytes);
      const pages = await out.copyPages(doc, wanted);
      wanted.forEach((p, i) => copied.set(`${s}:${p}`, pages[i]));
    }
    onProgress?.(((s + 1) / sources.length) * 0.8);
  }

  let last: { w: number; h: number } = PAPER.a4;
  let first: { w: number; h: number } | null = null;
  for (const item of items) {
    if (item === "blank") {
      out.addPage([last.w, last.h]);
      continue;
    }
    const page = out.addPage(copied.get(`${item.source}:${item.page}`)!);
    turnPage(page, item.rotate ?? 0);
    first ??= viewOf(page);
    if (options.paper === "pertama") fitPage(page, first);
    else if (options.paper !== "asli") fitPage(page, PAPER[options.paper]);
    last = viewOf(page);
  }
  return savePdf(out);
}
