import { PDFDocument, concatTransformationMatrix, drawObject, popGraphicsState, pushGraphicsState } from "@cantoo/pdf-lib";
import { savePdf } from "./document";
import { ToolError, type Progress } from "./errors";
import { PAPER, mm, type PaperName } from "./pages";
import type { OutFile } from "./split";

export interface PhotoInput {
  /** Without extension. */
  name: string;
  kind: "jpeg" | "png";
  bytes: Uint8Array;
}

export interface PhotoOptions {
  /** "foto": every page takes the shape of its photo. */
  paper: "foto" | PaperName;
  orientation: "otomatis" | "tegak" | "mendatar";
  /** Millimetres. */
  margin: number;
  /** One PDF for all photos, or one each. */
  combine: boolean;
}

/** Photos to PDF. JPEGs go in untouched, so nothing is lost and nothing is recompressed. */
export async function photosToPdf(photos: PhotoInput[], o: PhotoOptions, baseName: string, onProgress?: Progress): Promise<OutFile[]> {
  if (photos.length === 0) throw new ToolError("Pilih minimal satu foto.");
  const groups = o.combine ? [photos] : photos.map((p) => [p]);
  const files: OutFile[] = [];
  let done = 0;
  for (const group of groups) {
    const doc = await PDFDocument.create({ updateMetadata: false });
    for (const photo of group) {
      await addPhoto(doc, photo, o);
      onProgress?.(++done / photos.length);
    }
    files.push({ name: o.combine ? baseName : group[0].name, bytes: await savePdf(doc), pages: group.length });
  }
  return files;
}

async function addPhoto(doc: PDFDocument, photo: PhotoInput, o: PhotoOptions) {
  let image;
  try {
    image = photo.kind === "jpeg" ? await doc.embedJpg(photo.bytes) : await doc.embedPng(photo.bytes);
  } catch {
    throw new ToolError(`"${photo.name}" bukan foto yang bisa dibaca.`, "broken");
  }
  // Phones save the photo as the sensor saw it, plus a note how to turn it. PDF ignores the note.
  const turn = photo.kind === "jpeg" ? exifOrientation(photo.bytes) : 1;
  const [iw, ih] = turn >= 5 ? [image.height, image.width] : [image.width, image.height];

  const margin = mm(o.margin);
  let pw: number;
  let ph: number;
  if (o.paper === "foto") {
    // 96 pixels per inch, but never larger than A4's long side: phone photos would be metres wide
    const s = Math.min(0.75, (PAPER.a4.h - 2 * margin) / Math.max(iw, ih));
    [pw, ph] = [iw * s + 2 * margin, ih * s + 2 * margin];
  } else {
    const { w, h } = PAPER[o.paper];
    const wide = o.orientation === "mendatar" || (o.orientation === "otomatis" && iw > ih);
    [pw, ph] = wide ? [h, w] : [w, h];
  }
  const scale = Math.min((pw - 2 * margin) / iw, (ph - 2 * margin) / ih);
  const [w, h] = [iw * scale, ih * scale];
  const page = doc.addPage([pw, ph]);
  const key = page.node.newXObject("Foto", image.ref);
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(...placement(turn, (pw - w) / 2, (ph - h) / 2, w, h)),
    drawObject(key),
    popGraphicsState()
  );
}

/** Matrix that puts an image in the box x, y, w, h, turned upright per its EXIF orientation. */
function placement(turn: number, x: number, y: number, w: number, h: number): [number, number, number, number, number, number] {
  switch (turn) {
    case 2: return [-w, 0, 0, h, x + w, y];
    case 3: return [-w, 0, 0, -h, x + w, y + h];
    case 4: return [w, 0, 0, -h, x, y + h];
    case 5: return [0, -h, -w, 0, x + w, y + h];
    case 6: return [0, -h, w, 0, x, y + h];
    case 7: return [0, h, w, 0, x, y];
    case 8: return [0, h, -w, 0, x + w, y];
    default: return [w, 0, 0, h, x, y];
  }
}

/** EXIF orientation of a JPEG, 1–8 (1 when there is none). */
export function exifOrientation(b: Uint8Array): number {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 4 || view.getUint16(0) !== 0xffd8) return 1;
  for (let i = 2; i + 4 <= b.length; ) {
    if (b[i] !== 0xff) return 1;
    const marker = b[i + 1];
    if (marker === 0xda || marker === 0xd9) return 1; // image data: no EXIF before it
    const size = view.getUint16(i + 2);
    if (marker === 0xe1 && i + 10 <= b.length && view.getUint32(i + 4) === 0x45786966) {
      const tiff = i + 10;
      if (tiff + 8 > b.length) return 1;
      const little = view.getUint16(tiff) === 0x4949;
      const ifd = tiff + view.getUint32(tiff + 4, little);
      if (ifd + 2 > b.length) return 1;
      const count = view.getUint16(ifd, little);
      for (let k = 0; k < count; k++) {
        const entry = ifd + 2 + k * 12;
        if (entry + 12 > b.length) return 1;
        if (view.getUint16(entry, little) === 0x0112) {
          const v = view.getUint16(entry + 8, little);
          return v >= 1 && v <= 8 ? v : 1;
        }
      }
      return 1;
    }
    i += 2 + size;
  }
  return 1;
}

/** The kind of image the bytes really are, whatever the file name says. */
export function sniffImage(b: Uint8Array): "jpeg" | "png" | "heic" | "webp" | "gif" | "bmp" | null {
  const text = (from: number, n: number) => String.fromCharCode(...b.subarray(from, from + n));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && text(1, 3) === "PNG") return "png";
  if (text(4, 4) === "ftyp" && /^(hei|hev|mif1|msf1)/.test(text(8, 4))) return "heic";
  if (text(0, 4) === "RIFF" && text(8, 4) === "WEBP") return "webp";
  if (text(0, 3) === "GIF") return "gif";
  if (text(0, 2) === "BM") return "bmp";
  return null;
}
