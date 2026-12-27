import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFObjectCopier, PDFRawStream, PDFRef, PDFStream, type PDFObject } from "@cantoo/pdf-lib";
import { colorsOf, withoutExif } from "./compress";
import { openPdf, savePdf } from "./document";
import type { Progress } from "./errors";

export interface FoundImage {
  /** 0-based page where it is first used. */
  page: number;
  w: number;
  h: number;
  /** The photo exactly as it is stored in the PDF. Without it, the image is the next page of `sheets`. */
  jpeg?: Uint8Array;
}

export interface FoundImages {
  images: FoundImage[];
  /**
   * A PDF with one page per image that isn't a plain JPEG, one point per pixel. Drawing those pages
   * gives the images: that way every kind works (scans, transparency, print colours…).
   */
  sheets: Uint8Array | null;
}

const name = (s: string) => PDFName.of(s);

/**
 * Every picture used in a PDF, once each, in page order. Very small ones written straight into the
 * drawing instructions ("inline images", a few pixels as a rule) are not included.
 */
export async function findImages(bytes: Uint8Array, onProgress?: Progress): Promise<FoundImages> {
  const doc = await openPdf(bytes);
  const found = new Map<string, { page: number; image: PDFRawStream }>();
  const visited = new Set<string>();
  const pages = doc.getPages();
  for (const [i, page] of pages.entries()) {
    const add = (ref: PDFRef, image: PDFRawStream) => {
      if (!found.has(ref.tag)) found.set(ref.tag, { page: i, image });
    };
    collect(doc, page.node.getInheritableAttribute(name("Resources")), add, visited, 0);
    const annots = page.node.lookup(name("Annots"));
    if (annots instanceof PDFArray) for (const a of annots.asArray()) collectAppearance(doc, a, add, visited);
    onProgress?.(((i + 1) / pages.length) * 0.5);
  }

  const images: FoundImage[] = [];
  const sheets = await PDFDocument.create({ updateMetadata: false });
  const copier = PDFObjectCopier.for(doc.context, sheets.context);
  const seen = new Set<string>();
  let done = 0;
  for (const { page, image } of found.values()) {
    onProgress?.(0.5 + (++done / found.size) * 0.5);
    const size = (key: string, short: string) => {
      const v = image.dict.lookup(name(key)) ?? image.dict.lookup(name(short));
      return v instanceof PDFNumber ? v.asNumber() : 0;
    };
    const [w, h] = [size("Width", "W"), size("Height", "H")];
    if (w < 1 || h < 1) continue;
    // Many programs store the same logo again for every page. Icons of one colour differ only in their transparency.
    const mask = image.dict.lookup(name("SMask")) ?? image.dict.lookup(name("Mask"));
    const print = [w, h, image, mask, image.dict.get(name("ImageMask")), image.dict.lookup(name("Decode"))]
      .map((v) => (v instanceof PDFRawStream ? `${v.contents.length}:${hash(v.contents)}` : String(v)))
      .join("|");
    if (seen.has(print)) continue;
    seen.add(print);
    if (isPlainJpeg(doc, image)) {
      images.push({ page, w, h, jpeg: withoutExif(image.getContents()) });
      continue;
    }
    const sheet = sheets.addPage([w, h]);
    const key = sheet.node.newXObject("Gambar", sheets.context.register(copier.copy(image)));
    // Stencils are black ink without a background, like a fax: on a transparent picture some apps show black on black
    const paper = image.dict.lookup(name("ImageMask"))?.toString() === "true" ? `q 1 g 0 0 ${w} ${h} re f Q ` : "";
    sheet.node.set(name("Contents"), sheets.context.register(sheets.context.flateStream(`${paper}q ${w} 0 0 ${h} 0 0 cm ${key.toString()} Do Q`)));
    images.push({ page, w, h });
  }
  const drawn = sheets.getPageCount();
  return { images, sheets: drawn ? await savePdf(sheets) : null };
}

type Add = (ref: PDFRef, image: PDFRawStream) => void;

/** Pictures reachable from a page's resources, also through groups and patterns. */
function collect(doc: PDFDocument, resources: PDFObject | undefined, add: Add, visited: Set<string>, depth: number) {
  const dict = resources instanceof PDFRef ? doc.context.lookup(resources) : resources;
  if (!(dict instanceof PDFDict) || depth > 12) return;
  for (const kind of ["XObject", "Pattern"]) {
    const entries = dict.lookup(name(kind));
    if (!(entries instanceof PDFDict)) continue;
    for (const [, value] of entries.entries()) visit(doc, value, add, visited, depth);
  }
}

function visit(doc: PDFDocument, value: PDFObject, add: Add, visited: Set<string>, depth: number) {
  const obj = value instanceof PDFRef ? doc.context.lookup(value) : value;
  if (!(obj instanceof PDFStream)) return;
  if (obj.dict.lookup(name("Subtype")) === name("Image")) {
    if (value instanceof PDFRef && obj instanceof PDFRawStream) add(value, obj);
    return;
  }
  if (value instanceof PDFRef) {
    if (visited.has(value.tag)) return;
    visited.add(value.tag);
  }
  collect(doc, obj.dict.get(name("Resources")), add, visited, depth + 1);
}

/** Pictures in stamps and signatures. */
function collectAppearance(doc: PDFDocument, annot: PDFObject, add: Add, visited: Set<string>) {
  const dict = annot instanceof PDFRef ? doc.context.lookup(annot) : annot;
  const looks = dict instanceof PDFDict ? dict.lookup(name("AP")) : null;
  const normal = looks instanceof PDFDict ? looks.get(name("N")) : null;
  if (!normal) return;
  const states = doc.context.lookup(normal);
  if (states instanceof PDFDict) for (const [, state] of states.entries()) visit(doc, state, add, visited, 0);
  else visit(doc, normal, add, visited, 0);
}

/** Whether the stored bytes are a JPEG that looks the same outside the PDF. */
function isPlainJpeg(doc: PDFDocument, { dict }: PDFRawStream): boolean {
  const filter = dict.lookup(name("Filter"));
  const only = filter instanceof PDFArray ? (filter.size() === 1 ? filter.lookup(0) : null) : filter;
  if (only !== name("DCTDecode")) return false;
  if (["SMask", "Mask", "Decode"].some((key) => dict.has(name(key)))) return false;
  const colors = colorsOf(doc, dict.lookup(name("ColorSpace")));
  return !!colors && !colors.palette;
}

/** FNV-1a over at most about 64 thousand bytes, spread over the whole image. */
function hash(b: Uint8Array): number {
  let h = 0x811c9dc5;
  const step = Math.max(1, Math.floor(b.length / 65536));
  for (let i = 0; i < b.length; i += step) h = Math.imul(h ^ b[i], 0x01000193);
  return h >>> 0;
}
