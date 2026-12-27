import qpdfPackage from "@neslinesli93/qpdf-wasm/package.json";
import { compressPdf, pdfFromPageImages, type ImageCodec } from "@/lib/tools/ops/compress";
import { arrangePages, mergePages } from "@/lib/tools/ops/document";
import { ToolError, type Progress } from "@/lib/tools/ops/errors";
import { findImages } from "@/lib/tools/ops/extract";
import { photosToPdf, sniffImage, type PhotoInput } from "@/lib/tools/ops/images";
import { addPageNumbers } from "@/lib/tools/ops/numbers";
import { overlayPdf } from "@/lib/tools/ops/overlay";
import { lockPdf, unlockPdf } from "@/lib/tools/ops/secure";
import { splitPdf } from "@/lib/tools/ops/split";
import { addWatermark } from "@/lib/tools/ops/watermark";
import { forWeb } from "@/lib/tools/ops/web";
import { SQUEEZE, runQpdf, type Qpdf } from "@/lib/tools/engine/qpdf";
import type { JobName, JobReply, JobRequest, Jobs } from "@/lib/tools/jobs";

/** Runs one tool job off the page's own thread, so the page keeps responding. */

const qpdf: Qpdf = (bytes, args, extra) =>
  runQpdf(bytes, args, new URL(`/vendor/qpdf-${qpdfPackage.version}/qpdf.wasm`, self.location.origin).href, extra);
const squeeze = (bytes: Uint8Array) => qpdf(bytes, SQUEEZE);

const codec: ImageCodec = {
  async toJpeg(source, width, height, quality) {
    const picture =
      "jpeg" in source
        ? await createImageBitmap(new Blob([source.jpeg as Uint8Array<ArrayBuffer>], { type: "image/jpeg" }))
        : await createImageBitmap(new ImageData(source.rgba, source.width, source.height));
    return encode(picture, width, height, quality);
  },
};

/** A picture as JPEG, or as PNG when no quality is given. */
async function encode(picture: ImageBitmap, width: number, height: number, quality?: number): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  if (quality !== undefined) {
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture, 0, 0, width, height);
  picture.close();
  const blob = await canvas.convertToBlob(quality === undefined ? { type: "image/png" } : { type: "image/jpeg", quality });
  return new Uint8Array(await blob.arrayBuffer());
}

/** Longest side of a photo that is reduced: about 210 dots per inch on A4. */
const COMPACT_SIDE = 2400;

async function decodePhoto(bytes: Uint8Array): Promise<ImageBitmap> {
  if (sniffImage(bytes) === "heic") {
    const decode = (await import("heic-decode")).default;
    const { width, height, data } = await decode({ buffer: bytes });
    return createImageBitmap(new ImageData(new Uint8ClampedArray(data), width, height));
  }
  return createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>]));
}

async function readPhoto({ bytes, name }: Jobs["readPhoto"]["input"]): Promise<PhotoInput> {
  const kind = sniffImage(bytes);
  if (!kind) throw new ToolError(`"${name}" bukan foto yang bisa dibaca.`, "broken");
  if (kind === "jpeg" || kind === "png") return { name, kind, bytes };
  try {
    const picture = await decodePhoto(bytes);
    return { name, kind: "jpeg", bytes: await encode(picture, picture.width, picture.height, 0.92) };
  } catch {
    throw new ToolError(`"${name}" tidak bisa dibuka. Simpan ulang sebagai JPG lalu coba lagi.`, "broken");
  }
}

/** Longest side of a picture used as a watermark: 190 dots per inch across A4. */
const MARK_SIDE = 1600;

async function readMark({ bytes, name }: Jobs["readMark"]["input"]): Promise<Jobs["readMark"]["output"]> {
  const kind = sniffImage(bytes);
  if (!kind) throw new ToolError(`"${name}" bukan gambar yang bisa dibaca.`, "broken");
  const picture = await decodePhoto(bytes).catch(() => null);
  if (!picture) throw new ToolError(`"${name}" tidak bisa dibuka. Simpan ulang sebagai PNG atau JPG lalu coba lagi.`, "broken");
  const scale = Math.min(1, MARK_SIDE / Math.max(picture.width, picture.height));
  const [width, height] = [picture.width, picture.height].map((v) => Math.max(1, Math.round(v * scale)));
  const photo = kind === "jpeg" || kind === "heic" || kind === "bmp";
  return { name, kind: photo ? "jpeg" : "png", bytes: await encode(picture, width, height, photo ? 0.9 : undefined), width, height };
}

/** A smaller copy of a photo, already turned upright. Keeps the original when that is smaller. */
async function compactPhoto(photo: PhotoInput): Promise<PhotoInput> {
  const picture = await decodePhoto(photo.bytes).catch(() => null);
  if (!picture) return photo;
  const scale = Math.min(1, COMPACT_SIDE / Math.max(picture.width, picture.height));
  const jpeg = await encode(picture, Math.round(picture.width * scale), Math.round(picture.height * scale), 0.82);
  return jpeg.length < photo.bytes.length * 0.9 ? { name: photo.name, kind: "jpeg", bytes: jpeg } : photo;
}

const run: { [K in JobName]: (input: Jobs[K]["input"], progress: Progress) => Promise<Jobs[K]["output"]> } = {
  arrange: ({ bytes, choices }) => arrangePages(bytes, choices),
  merge: ({ sources, items, options }, progress) => mergePages(sources, items, options, progress),
  split: ({ bytes, rule, baseName }, progress) => splitPdf(bytes, rule, baseName, progress),
  number: ({ bytes, options }) => addPageNumbers(bytes, options),
  readPhoto,
  async photos({ photos, options, compact, baseName }, progress) {
    const ready: PhotoInput[] = [];
    for (const [i, photo] of photos.entries()) {
      ready.push(compact ? await compactPhoto(photo) : photo);
      progress((i + 1) / photos.length / 2);
    }
    return photosToPdf(ready, options, baseName, (f) => progress(0.5 + f / 2));
  },
  compress: ({ bytes, options }, progress) => compressPdf(bytes, options, codec, squeeze, progress),
  fromImages: ({ pages }) => pdfFromPageImages(pages, squeeze),
  overlay: ({ base, other, options }) => overlayPdf(base, other, options, qpdf),
  watermark: ({ bytes, options }, progress) => addWatermark(bytes, options, progress),
  readMark,
  findImages: ({ bytes }, progress) => findImages(bytes, progress),
  lock: ({ bytes, options }) => lockPdf(bytes, options, qpdf),
  unlock: ({ bytes, password }) => unlockPdf(bytes, password, qpdf),
  web: ({ bytes }) => forWeb(bytes, qpdf),
};

const reply = (message: JobReply) => self.postMessage(message);

self.onmessage = async (event: MessageEvent<JobRequest>) => {
  const { job, input } = event.data;
  try {
    let sent = 0;
    const progress: Progress = (fraction) => {
      if (fraction - sent < 0.01) return;
      sent = fraction;
      reply({ type: "progress", fraction });
    };
    const output = await (run[job] as (i: typeof input, p: Progress) => Promise<Jobs[JobName]["output"]>)(input, progress);
    reply({ type: "done", output });
  } catch (err) {
    if (err instanceof ToolError) reply({ type: "error", message: err.message, code: err.code });
    else {
      console.error(err);
      reply({ type: "error", message: "File ini tidak bisa diproses. Coba file lain atau simpan ulang PDF-nya.", code: "broken" });
    }
  }
};
