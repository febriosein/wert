import {
  PDFArray,
  PDFDocument,
  PDFName,
  StandardFonts,
  beginMarkedContent,
  beginText,
  concatTransformationMatrix,
  drawObject,
  endMarkedContent,
  endText,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setFillingColor,
  setFontAndSize,
  setGraphicsState,
  setTextMatrix,
  showText,
  type PDFOperator,
  type PDFPage,
} from "@cantoo/pdf-lib";
import { openPdf, requireLetters, savePdf, viewOf } from "./document";
import { ToolError, type Progress } from "./errors";
import type { PhotoInput } from "./images";

export type MarkFont = "helvetica" | "times" | "courier";
export type MarkSpot = `${"atas" | "tengah" | "bawah"}-${"kiri" | "tengah" | "kanan"}`;

export interface MarkLook {
  /** Width of the text or picture as a share of the page's width, 0–1. Less if it would stick out. */
  width: number;
  /** Degrees, counterclockwise. */
  angle: number;
  place: MarkSpot | "penuh";
}

export interface WatermarkOptions extends MarkLook {
  mark: { text: string; font: MarkFont; /** "#rrggbb" */ color: string } | { image: PhotoInput };
  /** 0–1. */
  opacity: number;
  layer: "atas" | "bawah";
  /** 0-based. */
  pages: number[];
}

/** Height of capital letters, as a share of the font size: text is centred on those. */
export const CAP_HEIGHT = 0.72;

/** Distance from the paper's edges and between repeats, as shares of the page's shorter side. */
const EDGE = 0.04;
const GAP = 0.09;

export interface PlacedMark {
  w: number;
  h: number;
  /** Centres, in points from the visible bottom-left corner. */
  at: { x: number; y: number }[];
}

/** Where a mark goes on a page. `ratio` is its height over its width. Also used for the preview. */
export function placeMark(page: { w: number; h: number }, ratio: number, look: MarkLook): PlacedMark {
  const turn = (look.angle * Math.PI) / 180;
  const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  const edge = Math.min(page.w, page.h) * EDGE;
  let w = page.w * look.width;
  // The box around the turned mark has to fit on the paper
  w *= Math.min(1, (page.w - 2 * edge) / (w * (cos + ratio * sin)), (page.h - 2 * edge) / (w * (sin + ratio * cos)));
  const h = w * ratio;
  const [bw, bh] = [w * cos + h * sin, w * sin + h * cos];

  if (look.place !== "penuh") {
    const [row, column] = look.place.split("-");
    const x = column === "kiri" ? edge + bw / 2 : column === "kanan" ? page.w - edge - bw / 2 : page.w / 2;
    const y = row === "bawah" ? edge + bh / 2 : row === "atas" ? page.h - edge - bh / 2 : page.h / 2;
    return { w, h, at: [{ x, y }] };
  }

  const gap = Math.min(page.w, page.h) * GAP;
  const [stepX, stepY] = [bw + gap, bh + gap];
  const at: PlacedMark["at"] = [];
  const rows = Math.ceil(page.h / stepY / 2);
  const columns = Math.ceil(page.w / stepX / 2) + 1;
  for (let r = rows; r >= -rows; r--) {
    for (let c = -columns; c <= columns; c++) {
      // Every other row is moved half a step, like bricks
      const x = page.w / 2 + (c + (r % 2 ? 0.5 : 0)) * stepX;
      const y = page.h / 2 + r * stepY;
      if (x > -bw / 2 && x < page.w + bw / 2 && y > -bh / 2 && y < page.h + bh / 2) at.push({ x, y });
    }
  }
  return { w, h, at };
}

const FONTS: Record<MarkFont, StandardFonts> = {
  helvetica: StandardFonts.HelveticaBold,
  times: StandardFonts.TimesRomanBold,
  courier: StandardFonts.CourierBold,
};

export async function addWatermark(bytes: Uint8Array, o: WatermarkOptions, onProgress?: Progress): Promise<Uint8Array> {
  if (o.pages.length === 0) throw new ToolError("Pilih minimal satu halaman.");
  const doc = await openPdf(bytes);
  const pages = doc.getPages();
  const paint = "image" in o.mark ? await pictureMark(doc, o.mark.image) : await textMark(doc, o.mark);
  const faded = doc.context.register(doc.context.obj({ Type: "ExtGState", ca: o.opacity, CA: o.opacity }));

  for (const [i, index] of o.pages.entries()) {
    const page = pages[index];
    if (!page) throw new ToolError(`Halaman ${index + 1} tidak ada.`);
    const view = viewOf(page);
    const { w, at } = placeMark(view, paint.ratio, o);
    const angle = ((o.angle + view.angle) * Math.PI) / 180;
    const draw = paint.on(page);
    const operators = [
      pushGraphicsState(),
      // Tells screen readers to skip it
      beginMarkedContent("Artifact"),
      setGraphicsState(page.node.newExtGState("Samar", faded)),
      ...at.flatMap((centre) => draw(view.at(centre.x, centre.y), w, angle)),
      endMarkedContent(),
      popGraphicsState(),
    ];
    if (o.layer === "atas") page.pushOperators(...operators);
    else putBehind(doc, page, operators);
    onProgress?.((i + 1) / o.pages.length);
  }
  return savePdf(doc);
}

interface Paint {
  /** Height over width. */
  ratio: number;
  /** Prepares a page, and gives back what draws the mark around a point there. */
  on(page: PDFPage): (centre: { x: number; y: number }, w: number, angle: number) => PDFOperator[];
}

async function textMark(doc: PDFDocument, mark: { text: string; font: MarkFont; color: string }): Promise<Paint> {
  const text = mark.text.trim();
  if (!text) throw new ToolError("Tulis dulu teks tanda airnya.");
  const font = await doc.embedFont(FONTS[mark.font]);
  requireLetters(font, text, "Teksnya");
  const unit = font.widthOfTextAtSize(text, 1);
  const code = font.encodeText(text);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(mark.color.slice(i, i + 2), 16) / 255);
  return {
    ratio: CAP_HEIGHT / unit,
    on(page) {
      const key = page.node.newFontDictionary(font.name, font.ref);
      return (centre, w, angle) => {
        const size = w / unit;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const start = corner(centre, w, size * CAP_HEIGHT, cos, sin);
        return [
          beginText(),
          setFillingColor(rgb(r, g, b)),
          setFontAndSize(key, size),
          setTextMatrix(cos, sin, -sin, cos, start.x, start.y),
          showText(code),
          endText(),
        ];
      };
    },
  };
}

async function pictureMark(doc: PDFDocument, photo: PhotoInput): Promise<Paint> {
  let image;
  try {
    image = photo.kind === "jpeg" ? await doc.embedJpg(photo.bytes) : await doc.embedPng(photo.bytes);
  } catch {
    throw new ToolError(`"${photo.name}" bukan gambar yang bisa dibaca.`, "broken");
  }
  const ratio = image.height / image.width;
  return {
    ratio,
    on(page) {
      const key = page.node.newXObject("Tanda", image.ref);
      return (centre, w, angle) => {
        const h = w * ratio;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const start = corner(centre, w, h, cos, sin);
        return [
          pushGraphicsState(),
          concatTransformationMatrix(w * cos, w * sin, -h * sin, h * cos, start.x, start.y),
          drawObject(key),
          popGraphicsState(),
        ];
      };
    },
  };
}

/** Bottom-left corner of a turned box, from its centre. */
const corner = (c: { x: number; y: number }, w: number, h: number, cos: number, sin: number) => ({
  x: c.x - (w / 2) * cos + (h / 2) * sin,
  y: c.y - (w / 2) * sin - (h / 2) * cos,
});

/** Draws before everything else on the page, so the page's own content covers it. */
function putBehind(doc: PDFDocument, page: PDFPage, operators: PDFOperator[]) {
  const first = doc.context.register(doc.context.contentStream(operators));
  const contents = page.node.get(PDFName.of("Contents"));
  const own = contents ? doc.context.lookup(contents) : undefined;
  const rest = own instanceof PDFArray ? own.asArray() : contents ? [contents] : [];
  page.node.set(PDFName.of("Contents"), doc.context.obj([first, ...rest]));
}
