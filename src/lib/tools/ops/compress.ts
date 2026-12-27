import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFString, decodePDFRawStream } from "@cantoo/pdf-lib";
import { openPdf, removeUnreachable, savePdf } from "./document";
import { ToolError, type Progress } from "./errors";
import { imageSizes } from "./placements";

/** Turns pixels into JPEG. The browser does it with a canvas; tests bring their own. */
export interface ImageCodec {
  /** Returns null when the image can't be decoded. */
  toJpeg(source: ImageSource, width: number, height: number, quality: number): Promise<Uint8Array | null>;
}

export type ImageSource = { jpeg: Uint8Array } | { rgba: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };

export interface CompressLevel {
  /** Images shown sharper than this are reduced to it. */
  dpi: number;
  /** JPEG quality, 0–1. */
  quality: number;
}

export type LevelName = "ringan" | "seimbang" | "kuat";

export const LEVELS: Record<LevelName, CompressLevel> = {
  ringan: { dpi: 220, quality: 0.85 },
  seimbang: { dpi: 150, quality: 0.72 },
  kuat: { dpi: 100, quality: 0.5 },
};

/** Tried in turn, mildest first, until the file is small enough. */
const TARGET_STEPS: CompressLevel[] = [
  { dpi: 220, quality: 0.85 },
  { dpi: 170, quality: 0.78 },
  { dpi: 140, quality: 0.68 },
  { dpi: 115, quality: 0.58 },
  { dpi: 96, quality: 0.48 },
  { dpi: 76, quality: 0.38 },
];

export interface CompressOptions {
  level: LevelName;
  /** Aim for at most this many bytes, using the mildest level that gets there. */
  targetBytes?: number;
}

export interface CompressResult {
  bytes: Uint8Array;
  /** The original was already as small as it gets and is returned unchanged. */
  unchanged: boolean;
  /** Whether the target size was met (true when there was none). */
  reached: boolean;
}

/** Rewrites the file's structure as compactly as possible (qpdf). */
export type Squeeze = (bytes: Uint8Array) => Promise<Uint8Array>;

/**
 * Makes a PDF smaller by reducing its images to the sharpness they are shown at. Text and lines
 * are not touched: they stay sharp and searchable.
 */
export async function compressPdf(
  bytes: Uint8Array,
  options: CompressOptions,
  codec: ImageCodec,
  squeeze: Squeeze,
  onProgress?: Progress
): Promise<CompressResult> {
  const { targetBytes } = options;
  if (targetBytes !== undefined && !(targetBytes >= 20 * 1024)) throw new ToolError("Target ukuran terlalu kecil. Isi minimal 0,02 MB.");
  const steps = targetBytes ? TARGET_STEPS : [LEVELS[options.level]];

  let best = bytes;
  for (const [i, level] of steps.entries()) {
    if (targetBytes && best.length <= targetBytes) break;
    const doc = await openPdf(bytes);
    const changed = await shrinkImages(doc, level, codec, (f) => onProgress?.((i + f * 0.9) / steps.length));
    dropExtras(doc);
    await removeUnreachable(doc);
    let result = await savePdf(doc);
    try {
      result = shorter(result, await squeeze(result));
    } catch {
      // qpdf refused the file: pdf-lib's version is still valid
    }
    best = shorter(best, result);
    onProgress?.((i + 1) / steps.length);
    if (changed === 0) break; // no images left to reduce: more steps give the same file
  }
  // Under 3% smaller isn't worth a new file
  const unchanged = best.length > bytes.length * 0.97;
  if (unchanged) best = bytes;
  return { bytes: best, unchanged, reached: !targetBytes || best.length <= targetBytes };
}

const shorter = (a: Uint8Array, b: Uint8Array) => (b.length < a.length ? b : a);
const name = (s: string) => PDFName.of(s);

/** Data no reader or printer shows: page thumbnails and editors' private notes. */
function dropExtras(doc: PDFDocument) {
  for (const page of doc.getPages()) {
    page.node.delete(name("Thumb"));
    page.node.delete(name("PieceInfo"));
  }
  doc.catalog.delete(name("PieceInfo"));
}

async function shrinkImages(doc: PDFDocument, level: CompressLevel, codec: ImageCodec, onProgress: Progress): Promise<number> {
  const shown = imageSizes(doc);
  const images = doc.context
    .enumerateIndirectObjects()
    .filter((e): e is [PDFRef, PDFRawStream] => e[1] instanceof PDFRawStream && e[1].dict.lookup(name("Subtype")) === name("Image"));
  let changed = 0;
  for (const [i, [ref, image]] of images.entries()) {
    try {
      if (await shrinkImage(doc, ref, image, shown.get(ref.tag), level, codec)) changed++;
    } catch {
      // An image we can't read stays exactly as it was
    }
    onProgress((i + 1) / images.length);
  }
  return changed;
}

async function shrinkImage(
  doc: PDFDocument,
  ref: PDFRef,
  image: PDFRawStream,
  shown: { w: number; h: number } | undefined,
  level: CompressLevel,
  codec: ImageCodec
): Promise<boolean> {
  const { dict } = image;
  const int = (key: string) => {
    const v = dict.lookup(name(key));
    return v instanceof PDFNumber ? v.asNumber() : 0;
  };
  const [w, h] = [int("Width"), int("Height")];
  if (!w || !h || w * h < 4096 || image.contents.length < 12 * 1024) return false;
  // Stencils, colour-key masks and inverted images depend on exact pixel values
  if (dict.lookup(name("ImageMask"))?.toString() === "true") return false;
  if (dict.lookup(name("Mask")) instanceof PDFArray || dict.has(name("Decode"))) return false;

  // Pixels needed at the size shown; an image never painted is measured against A4's width
  const dpi = shown && shown.w > 1 && shown.h > 1 ? Math.max(w / (shown.w / 72), h / (shown.h / 72)) : w / 8.27;
  const scale = Math.min(1, level.dpi / dpi);
  const [nw, nh] = [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];

  const source = readImage(doc, image, w, h);
  if (!source) return false;
  const jpeg = await codec.toJpeg(source, nw, nh, level.quality);
  // Recompressing costs a little quality, so it has to pay off
  if (!jpeg || jpeg.length > image.contents.length * 0.85) return false;

  const next = dict.clone(doc.context) as PDFDict;
  next.set(name("Width"), PDFNumber.of(nw));
  next.set(name("Height"), PDFNumber.of(nh));
  next.set(name("ColorSpace"), name("DeviceRGB"));
  next.set(name("BitsPerComponent"), PDFNumber.of(8));
  next.set(name("Filter"), name("DCTDecode"));
  next.delete(name("DecodeParms"));
  next.delete(name("Length"));
  doc.context.assign(ref, PDFRawStream.of(next, jpeg));
  return true;
}

/** The image as something a codec can read, or null for kinds better left alone. */
function readImage(doc: PDFDocument, image: PDFRawStream, w: number, h: number): ImageSource | null {
  const { dict } = image;
  const filter = dict.lookup(name("Filter"));
  const filters = filter instanceof PDFArray ? filter.asArray().map((f) => doc.context.lookup(f)) : filter ? [filter] : [];
  const colors = colorsOf(doc, dict.lookup(name("ColorSpace")));
  if (!colors) return null; // CMYK, spot colours…

  if (filters.length === 1 && filters[0] === name("DCTDecode")) {
    // Viewers ignore EXIF rotation inside a PDF, a browser would apply it
    return colors.palette ? null : { jpeg: withoutExif(image.getContents()) };
  }
  if (filters.some((f) => f !== name("FlateDecode") && f !== name("LZWDecode") && f !== name("ASCII85Decode"))) return null;

  const bits = dict.lookup(name("BitsPerComponent"));
  if (!(bits instanceof PDFNumber) || bits.asNumber() !== 8) return null;
  const n = colors.palette ? 1 : colors.channels;
  const parms = dict.lookup(name("DecodeParms"));
  const last = parms instanceof PDFArray ? doc.context.lookup(parms.get(parms.size() - 1)) : parms;
  let raw = decodePDFRawStream(image).decode() as Uint8Array;
  if (last instanceof PDFDict) {
    const predictor = last.lookup(name("Predictor"));
    const kind = predictor instanceof PDFNumber ? predictor.asNumber() : 1;
    if (kind >= 10) raw = undoPng(raw, w * n, n);
    else if (kind !== 1) return null;
  }
  if (raw.length < w * h * n) return null;

  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0, o = 0; i < w * h; i++, o += 4) {
    if (colors.palette) {
      const p = raw[i] * 3;
      rgba[o] = colors.palette[p];
      rgba[o + 1] = colors.palette[p + 1];
      rgba[o + 2] = colors.palette[p + 2];
    } else if (n === 1) rgba[o] = rgba[o + 1] = rgba[o + 2] = raw[i];
    else {
      rgba[o] = raw[i * 3];
      rgba[o + 1] = raw[i * 3 + 1];
      rgba[o + 2] = raw[i * 3 + 2];
    }
    rgba[o + 3] = 255;
  }
  return { rgba, width: w, height: h };
}

/** Grey or RGB colours, directly or through a palette. Null for everything else. */
export function colorsOf(doc: PDFDocument, space: unknown): { channels: 1 | 3; palette?: Uint8Array } | null {
  if (space instanceof PDFName) {
    if (space === name("DeviceRGB") || space === name("RGB")) return { channels: 3 };
    if (space === name("DeviceGray") || space === name("G")) return { channels: 1 };
    return null;
  }
  if (!(space instanceof PDFArray)) return null;
  const kind = space.lookup(0);
  if (kind === name("CalRGB")) return { channels: 3 };
  if (kind === name("CalGray")) return { channels: 1 };
  if (kind === name("ICCBased")) {
    const profile = space.lookup(1);
    const n = profile instanceof PDFRawStream ? profile.dict.lookup(name("N")) : null;
    const channels = n instanceof PDFNumber ? n.asNumber() : 0;
    return channels === 1 || channels === 3 ? { channels } : null;
  }
  if (kind === name("Indexed")) {
    const base = colorsOf(doc, space.lookup(1));
    const table = space.lookup(3);
    if (!base || base.palette || base.channels !== 3) return null;
    const bytes =
      table instanceof PDFRawStream ? decodePDFRawStream(table).decode() : table instanceof PDFString || table instanceof PDFHexString ? table.asBytes() : null;
    if (!bytes) return null;
    const palette = new Uint8Array(768);
    palette.set(bytes.subarray(0, 768));
    return { channels: 3, palette };
  }
  return null;
}

/** Reverses PNG row prediction, which many programs apply before compressing. */
function undoPng(data: Uint8Array, rowBytes: number, step: number): Uint8Array {
  const rows = Math.floor(data.length / (rowBytes + 1));
  const out = new Uint8Array(rows * rowBytes);
  for (let y = 0; y < rows; y++) {
    const type = data[y * (rowBytes + 1)];
    const from = y * (rowBytes + 1) + 1;
    const to = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const a = x >= step ? out[to + x - step] : 0;
      const b = y > 0 ? out[to + x - rowBytes] : 0;
      const c = x >= step && y > 0 ? out[to + x - rowBytes - step] : 0;
      let guess = 0;
      if (type === 1) guess = a;
      else if (type === 2) guess = b;
      else if (type === 3) guess = (a + b) >> 1;
      else if (type === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        guess = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[to + x] = data[from + x] + guess;
    }
  }
  return out;
}

/** A JPEG without its EXIF block. */
export function withoutExif(b: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff && b[i + 1] !== 0xda) {
    const size = 2 + ((b[i + 2] << 8) | b[i + 3]);
    if (b[i + 1] !== 0xe1) parts.push(b.subarray(i, i + size));
    i += size;
  }
  parts.push(b.subarray(i));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export interface PageImage {
  jpeg: Uint8Array;
  /** Page size in points. */
  w: number;
  h: number;
}

/** A PDF whose pages are pictures, for the "as images" mode. */
export async function pdfFromPageImages(pages: PageImage[], squeeze: Squeeze): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  for (const p of pages) {
    const image = await doc.embedJpg(p.jpeg);
    doc.addPage([p.w, p.h]).drawImage(image, { x: 0, y: 0, width: p.w, height: p.h });
  }
  const bytes = await savePdf(doc);
  return squeeze(bytes).catch(() => bytes);
}
