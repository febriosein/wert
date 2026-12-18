/**
 * Client-side previews for Excel (.xlsx) and PowerPoint (.pptx).
 *
 * Both renderers read the Office Open XML package with JSZip + the browser's DOMParser and
 * return a self-contained HTML document (plus blob URLs for embedded pictures, to revoke
 * when the preview closes). The same document is shown in a sandboxed iframe and printed.
 *
 * Every piece of text from the file is HTML-escaped; the iframe also has no allow-scripts.
 * Fidelity goal: "you can see and print your content", not a pixel-perfect Office clone.
 */
import JSZip from "jszip";

export interface RenderedDoc {
  html: string;
  urls: string[];
}

/* ------------------------------------------------------------------ */
/* XML helpers (namespace-agnostic, by local name) */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const parseXml = (xml: string) => new DOMParser().parseFromString(xml, "application/xml");

function all(el: Document | Element | null | undefined, local: string): Element[] {
  return el ? Array.from(el.getElementsByTagNameNS("*", local)) : [];
}
function first(el: Document | Element | null | undefined, local: string): Element | null {
  return el ? (el.getElementsByTagNameNS("*", local)[0] ?? null) : null;
}
function kids(el: Element | null | undefined, local?: string): Element[] {
  return el ? Array.from(el.children).filter((c) => !local || c.localName === local) : [];
}
function kid(el: Element | null | undefined, local: string): Element | null {
  return kids(el, local)[0] ?? null;
}
/** Attribute by local name, ignoring its prefix. */
function attr(el: Element | null | undefined, local: string): string | null {
  if (!el) return null;
  for (const a of Array.from(el.attributes)) if (a.localName === local) return a.value;
  return null;
}
/**
 * A relationship attribute such as r:id or r:embed: only a namespaced one counts, because
 * elements like <p:sldId id="256" r:id="rId2"> also carry a plain "id".
 */
function relId(el: Element | null | undefined, local: "id" | "embed"): string | null {
  if (!el) return null;
  for (const a of Array.from(el.attributes)) if (a.localName === local && a.namespaceURI) return a.value;
  return null;
}
const num = (v: string | null | undefined, d = 0) => (v == null || v === "" || isNaN(Number(v)) ? d : Number(v));

async function readXml(zip: JSZip, path: string): Promise<Document | null> {
  const f = zip.file(path);
  return f ? parseXml(await f.async("string")) : null;
}

function resolvePath(fromPart: string, target: string) {
  if (target.startsWith("/")) return target.slice(1);
  const parts = fromPart.split("/").slice(0, -1);
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg && seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}

interface Rel {
  target: string;
  type: string;
}

async function readRels(zip: JSZip, part: string): Promise<Map<string, Rel>> {
  const dir = part.split("/").slice(0, -1).join("/");
  const name = part.split("/").pop();
  const doc = await readXml(zip, `${dir}/_rels/${name}.rels`);
  const map = new Map<string, Rel>();
  for (const r of all(doc, "Relationship")) {
    if (r.getAttribute("TargetMode") === "External") continue;
    map.set(r.getAttribute("Id") || "", {
      target: resolvePath(part, r.getAttribute("Target") || ""),
      type: r.getAttribute("Type") || "",
    });
  }
  return map;
}

const relOfType = (rels: Map<string, Rel>, suffix: string) =>
  Array.from(rels.values()).find((r) => r.type.endsWith(suffix))?.target ?? null;

/* ================================================================== */
/* Excel                                                              */
/* ================================================================== */

const MAX_ROWS = 1000;
const MAX_COLS = 52;

const colName = (i: number) => {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};

function cellRef(ref: string): { r: number; c: number } {
  const m = /^([A-Z]+)(\d+)$/.exec(ref.toUpperCase());
  if (!m) return { r: 0, c: 0 };
  let c = 0;
  for (const ch of m[1]) c = c * 26 + (ch.charCodeAt(0) - 64);
  return { r: Number(m[2]) - 1, c: c - 1 };
}

const BUILTIN_DATE_IDS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);

function isDateFormat(id: number, code: string | undefined) {
  if (BUILTIN_DATE_IDS.has(id)) return true;
  if (!code) return false;
  const c = code.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, "");
  return /[dy]/i.test(c) || /h+[^a-z]*m|m+[^a-z]*s/i.test(c);
}

function formatNumber(n: number, id: number, code: string | undefined, date1904: boolean) {
  if (isDateFormat(id, code)) {
    const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
    const d = new Date(epoch + Math.round(n * 86400000));
    const pad = (x: number) => String(x).padStart(2, "0");
    const date = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
    const hasTime = n % 1 !== 0 || /h/i.test(code || "");
    return hasTime ? `${date} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : date;
  }
  const pct = id === 9 || id === 10 || (code || "").includes("%");
  const decimals = id === 10 || id === 2 || id === 4 ? 2 : /\.(0+)/.exec(code || "")?.[1].length ?? null;
  const grouping = id === 3 || id === 4 || /#,##/.test(code || "");
  const value = pct ? n * 100 : n;
  const text = value.toLocaleString("id-ID", {
    useGrouping: grouping,
    minimumFractionDigits: decimals ?? 0,
    maximumFractionDigits: decimals ?? 10,
  });
  return pct ? `${text}%` : text;
}

interface CellStyle {
  numFmtId: number;
  bold: boolean;
  italic: boolean;
  fill: string | null;
  align: string | null;
}

export async function renderXlsx(data: ArrayBuffer): Promise<RenderedDoc> {
  const zip = await JSZip.loadAsync(data);
  const wb = await readXml(zip, "xl/workbook.xml");
  if (!wb) throw new Error("Bukan file Excel (.xlsx) yang valid.");
  const wbRels = await readRels(zip, "xl/workbook.xml");
  const date1904 = ["1", "true"].includes(attr(first(wb, "workbookPr"), "date1904") || "");

  const sst = await readXml(zip, "xl/sharedStrings.xml");
  const shared = all(sst, "si").map((si) =>
    all(si, "t")
      .filter((t) => t.parentElement?.localName !== "rPh")
      .map((t) => t.textContent || "")
      .join("")
  );

  // Styles: number format, bold/italic, solid fill, horizontal alignment
  const stylesDoc = await readXml(zip, "xl/styles.xml");
  const numFmts = new Map<number, string>();
  for (const f of all(stylesDoc, "numFmt")) numFmts.set(num(f.getAttribute("numFmtId")), f.getAttribute("formatCode") || "");
  const fonts = kids(first(stylesDoc, "fonts"), "font").map((f) => ({
    bold: !!kid(f, "b") && attr(kid(f, "b"), "val") !== "0",
    italic: !!kid(f, "i") && attr(kid(f, "i"), "val") !== "0",
  }));
  const fills = kids(first(stylesDoc, "fills"), "fill").map((f) => {
    const pf = kid(f, "patternFill");
    const rgb = attr(kid(pf, "fgColor"), "rgb");
    return pf?.getAttribute("patternType") === "solid" && rgb ? `#${rgb.slice(-6)}` : null;
  });
  const xfs: CellStyle[] = kids(first(stylesDoc, "cellXfs"), "xf").map((xf) => ({
    numFmtId: num(xf.getAttribute("numFmtId")),
    bold: fonts[num(xf.getAttribute("fontId"))]?.bold ?? false,
    italic: fonts[num(xf.getAttribute("fontId"))]?.italic ?? false,
    fill: fills[num(xf.getAttribute("fillId"))] ?? null,
    align: attr(kid(xf, "alignment"), "horizontal"),
  }));

  const sections: string[] = [];
  for (const sheet of all(wb, "sheet")) {
    if (sheet.getAttribute("state") === "hidden" || sheet.getAttribute("state") === "veryHidden") continue;
    const target = wbRels.get(relId(sheet, "id") || "")?.target;
    const ws = target ? await readXml(zip, target) : null;
    if (!ws) continue;
    const name = sheet.getAttribute("name") || "Sheet";

    const cells = new Map<string, { text: string; style?: CellStyle; numeric: boolean }>();
    let maxR = -1;
    let maxC = -1;
    for (const row of all(ws, "row")) {
      for (const c of kids(row, "c")) {
        const { r, c: col } = cellRef(c.getAttribute("r") || "");
        if (r >= MAX_ROWS || col >= MAX_COLS) continue;
        const t = c.getAttribute("t");
        const v = kid(c, "v")?.textContent ?? "";
        const style = xfs[num(c.getAttribute("s"))];
        let text = "";
        let numeric = false;
        if (t === "s") text = shared[num(v)] ?? "";
        else if (t === "inlineStr") text = all(kid(c, "is"), "t").map((x) => x.textContent || "").join("");
        else if (t === "str" || t === "e" || t === "d") text = v;
        else if (t === "b") text = v === "1" ? "TRUE" : "FALSE";
        else if (v !== "") {
          numeric = true;
          const id = style?.numFmtId ?? 0;
          text = formatNumber(Number(v), id, numFmts.get(id), date1904);
        }
        if (text === "" && !style?.fill) continue;
        cells.set(`${r}:${col}`, { text, style, numeric });
        maxR = Math.max(maxR, r);
        maxC = Math.max(maxC, col);
      }
    }

    // Merged ranges: the top-left cell spans, the others are skipped
    const spans = new Map<string, { rows: number; cols: number }>();
    const covered = new Set<string>();
    for (const m of all(ws, "mergeCell")) {
      const [a, b] = (m.getAttribute("ref") || "").split(":");
      if (!a || !b) continue;
      const s = cellRef(a);
      const e = cellRef(b);
      spans.set(`${s.r}:${s.c}`, { rows: e.r - s.r + 1, cols: e.c - s.c + 1 });
      for (let r = s.r; r <= e.r; r++) for (let c = s.c; c <= e.c; c++) if (r !== s.r || c !== s.c) covered.add(`${r}:${c}`);
    }

    // Column widths (Excel character units → px)
    const widths: number[] = [];
    for (const col of all(ws, "col")) {
      const w = Math.round(num(col.getAttribute("width"), 8.43) * 7 + 5);
      for (let i = num(col.getAttribute("min")); i <= num(col.getAttribute("max")); i++) if (i - 1 < MAX_COLS) widths[i - 1] = w;
    }

    if (maxR < 0) {
      sections.push(`<section class="sheet"><h2>${esc(name)}</h2><p class="empty">Lembar ini kosong.</p></section>`);
      continue;
    }

    const head = Array.from({ length: maxC + 1 }, (_, c) => `<th style="min-width:${widths[c] ?? 69}px">${colName(c)}</th>`).join("");
    const body: string[] = [];
    for (let r = 0; r <= maxR; r++) {
      const tds: string[] = [];
      for (let c = 0; c <= maxC; c++) {
        const key = `${r}:${c}`;
        if (covered.has(key)) continue;
        const cell = cells.get(key);
        const span = spans.get(key);
        const css: string[] = [];
        if (cell?.style?.bold) css.push("font-weight:700");
        if (cell?.style?.italic) css.push("font-style:italic");
        if (cell?.style?.fill) css.push(`background:${cell.style.fill}`);
        const align = cell?.style?.align || (cell?.numeric ? "right" : null);
        if (align && ["left", "center", "right"].includes(align)) css.push(`text-align:${align}`);
        tds.push(
          `<td${span ? ` rowspan="${span.rows}" colspan="${span.cols}"` : ""}${css.length ? ` style="${css.join(";")}"` : ""}>${esc(cell?.text ?? "")}</td>`
        );
      }
      body.push(`<tr><th class="rn">${r + 1}</th>${tds.join("")}</tr>`);
    }
    const truncated = maxR >= MAX_ROWS - 1 || maxC >= MAX_COLS - 1;
    sections.push(`<section class="sheet"><h2>${esc(name)}</h2><div class="wrap"><table>
<thead><tr><th class="corner"></th>${head}</tr></thead><tbody>${body.join("")}</tbody></table></div>${
      truncated ? `<p class="note">Pratinjau menampilkan ${MAX_ROWS} baris dan ${MAX_COLS} kolom pertama. Unduh file untuk melihat semuanya.</p>` : ""
    }</section>`);
  }

  if (sections.length === 0) throw new Error("Tidak ada lembar yang bisa ditampilkan.");

  const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><style>
body { margin: 0; padding: 16px; background: #eef1ef; font: 13px/1.35 Calibri, 'Segoe UI', Arial, sans-serif; color: #111; }
.sheet { background: #fff; border-radius: 6px; box-shadow: 0 2px 10px rgba(0,0,0,.08); margin: 0 auto 16px; width: fit-content; max-width: 100%; overflow: hidden; }
h2 { margin: 0; padding: 10px 14px; font-size: 14px; background: #e4faec; color: #074328; border-bottom: 1px solid #cfe9d9; position: sticky; left: 0; }
/* Like Excel: cells don't wrap, columns keep at least their width, the sheet scrolls sideways */
.wrap { overflow: auto; }
table { border-collapse: collapse; }
th, td { border: 1px solid #d9dfdb; padding: 3px 6px; white-space: nowrap; vertical-align: bottom; }
thead th, th.rn { background: #f3f5f4; color: #5b6660; font-weight: 600; font-size: 11px; text-align: center; }
th.rn { width: 36px; }
.empty, .note { padding: 10px 14px; margin: 0; color: #5b6660; font-size: 12px; }
@media print {
  body { background: none; padding: 0; }
  .sheet { box-shadow: none; border-radius: 0; max-width: none; break-after: page; }
  .sheet:last-child { break-after: auto; }
  .wrap { overflow: visible; }
  thead { display: table-header-group; }
}
</style></head><body>${sections.join("")}</body></html>`;
  return { html, urls: [] };
}

/* ================================================================== */
/* PowerPoint                                                         */
/* ================================================================== */

const EMU_PER_PT = 12700;
const IMAGE_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  bmp: "image/bmp",
  webp: "image/webp",
  svg: "image/svg+xml",
};

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  flipH: boolean;
  flipV: boolean;
}

/** Group transform: maps child coordinates into slide coordinates. */
interface Tx {
  ox: number;
  oy: number;
  sx: number;
  sy: number;
}
const IDENTITY: Tx = { ox: 0, oy: 0, sx: 1, sy: 1 };

function readXfrm(xfrm: Element | null): Box | null {
  const off = kid(xfrm, "off");
  const ext = kid(xfrm, "ext");
  if (!off || !ext) return null;
  return {
    x: num(off.getAttribute("x")),
    y: num(off.getAttribute("y")),
    w: num(ext.getAttribute("cx")),
    h: num(ext.getAttribute("cy")),
    rot: num(xfrm!.getAttribute("rot")) / 60000,
    flipH: xfrm!.getAttribute("flipH") === "1",
    flipV: xfrm!.getAttribute("flipV") === "1",
  };
}

const applyTx = (b: Box, t: Tx): Box => ({ ...b, x: t.ox + b.x * t.sx, y: t.oy + b.y * t.sy, w: b.w * t.sx, h: b.h * t.sy });

/* Colors */

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hslToHex(h: number, s: number, l: number): string {
  const f = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r = l;
  let g = l;
  let b = l;
  if (s !== 0) {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = f(p, q, h + 1 / 3);
    g = f(p, q, h);
    b = f(p, q, h - 1 / 3);
  }
  return [r, g, b].map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("");
}

type Theme = Map<string, string>;

/** Color of the first color child of `el` (srgbClr, schemeClr, sysClr, prstClr), with lumMod/lumOff. */
function colorOf(el: Element | null, theme: Theme): string | null {
  if (!el) return null;
  const c = kids(el).find((k) => ["srgbClr", "schemeClr", "sysClr", "prstClr", "scrgbClr"].includes(k.localName));
  if (!c) return null;
  let hex: string | null = null;
  if (c.localName === "srgbClr") hex = c.getAttribute("val");
  else if (c.localName === "sysClr") hex = c.getAttribute("lastClr");
  else if (c.localName === "prstClr") hex = ({ black: "000000", white: "FFFFFF", red: "FF0000", blue: "0000FF", green: "008000" } as Record<string, string>)[c.getAttribute("val") || ""] ?? null;
  else if (c.localName === "schemeClr") {
    const v = c.getAttribute("val") || "";
    const alias: Record<string, string> = { tx1: "dk1", bg1: "lt1", tx2: "dk2", bg2: "lt2" };
    hex = theme.get(alias[v] ?? v) ?? null;
  }
  if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return null;
  // tint mixes toward white, shade toward black (table styles use them for row bands)
  if (kid(c, "tint") || kid(c, "shade")) {
    let rgb = [0, 2, 4].map((i) => parseInt(hex!.slice(i, i + 2), 16));
    for (const m of kids(c)) {
      const v = Math.min(1, Math.max(0, num(m.getAttribute("val"), 100000) / 100000));
      if (m.localName === "tint") rgb = rgb.map((x) => x * v + 255 * (1 - v));
      else if (m.localName === "shade") rgb = rgb.map((x) => x * v);
    }
    hex = rgb.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
  }
  const lumMod = kid(c, "lumMod");
  const lumOff = kid(c, "lumOff");
  if (lumMod || lumOff) {
    const [h, s, l] = hexToHsl(hex);
    const nl = l * (lumMod ? num(lumMod.getAttribute("val"), 100000) / 100000 : 1) + (lumOff ? num(lumOff.getAttribute("val")) / 100000 : 0);
    hex = hslToHex(h, s, nl);
  }
  return `#${hex}`;
}

/** Fill of a spPr-like element: solid, first gradient stop, or none. `undefined` = not specified. */
function fillOf(spPr: Element | null, theme: Theme): string | null | undefined {
  if (!spPr) return undefined;
  if (kid(spPr, "noFill")) return null;
  const solid = kid(spPr, "solidFill");
  if (solid) return colorOf(solid, theme);
  const grad = kid(spPr, "gradFill");
  if (grad) return colorOf(first(grad, "gs"), theme);
  return undefined;
}

interface SlideCtx {
  zip: JSZip;
  cx: number;
  cy: number;
  theme: Theme;
  urls: string[];
  media: Map<string, string>;
  /** Placeholder shapes of the layout and master, for inherited position / text size. */
  layoutPh: Element[];
  masterPh: Element[];
  masterTxStyles: Element | null;
  /** Table styles of the presentation (ppt/tableStyles.xml) by styleId. */
  tableStyles: Map<string, Element>;
}

function phKey(sp: Element) {
  const ph = first(kid(sp, "nvSpPr") ?? kid(sp, "nvPicPr") ?? sp, "ph");
  return ph ? { type: ph.getAttribute("type") || "body", idx: ph.getAttribute("idx") } : null;
}

function findPlaceholder(list: Element[], key: { type: string; idx: string | null }) {
  return (
    (key.idx != null ? list.find((s) => phKey(s)?.idx === key.idx) : undefined) ??
    list.find((s) => phKey(s)?.type === key.type) ??
    (["body", "obj", "subTitle"].includes(key.type) ? list.find((s) => phKey(s)?.type === "body") : undefined) ??
    (key.type === "ctrTitle" ? list.find((s) => phKey(s)?.type === "title") : undefined)
  );
}

interface RunDefaults {
  /** Hundredths of a point. */
  size: number;
  bold: boolean;
  italic: boolean;
  color: string | null;
  /** Inherited paragraph alignment (algn), e.g. "ctr" on a title slide. */
  align: string | null;
  /** Nearest inherited paragraph properties that say how bullets look (buNone/buChar/buAutoNum). */
  bullet: Element | null;
}

const hasBulletRule = (p: Element | null) => !!p && !!(kid(p, "buNone") || kid(p, "buChar") || kid(p, "buAutoNum"));

/**
 * Default look for a paragraph level, inherited like PowerPoint does: the shape's own
 * lstStyle, then its layout and master placeholders, then the master text styles. A shape's
 * style (p:style fontRef, e.g. white text on a filled shape) comes right after its own lstStyle.
 */
function defaultRun(ctx: SlideCtx, sp: Element, inherited: Element[], lvl: number, styleColor: string | null = null): RunDefaults {
  const key = phKey(sp);
  const isTitle = !!key && ["title", "ctrTitle"].includes(key.type);
  const styleName = !key ? "otherStyle" : isTitle ? "titleStyle" : "bodyStyle";
  const level = `lvl${lvl + 1}pPr`;
  const levels = [
    ...[sp, ...inherited].map((owner) => kid(first(owner, "lstStyle"), level)),
    kid(kid(ctx.masterTxStyles, styleName), level),
  ];
  const chain = levels.map((p) => kid(p, "defRPr")).filter((d): d is Element => !!d);
  const pick = (name: string) => chain.map((d) => d.getAttribute(name)).find((v) => v != null) ?? null;
  const sz = pick("sz");
  const colorIn = (p: Element | null) => colorOf(kid(kid(p, "defRPr"), "solidFill"), ctx.theme);
  const [own, ...rest] = levels;
  return {
    size: sz ? num(sz) : !key ? 1800 : isTitle ? 4400 : 2800 - Math.min(lvl, 4) * 200,
    bold: pick("b") === "1",
    italic: pick("i") === "1",
    color: colorIn(own) ?? styleColor ?? rest.map(colorIn).find(Boolean) ?? null,
    align: levels.map((p) => p?.getAttribute("algn")).find((v) => v != null) ?? null,
    bullet: levels.find(hasBulletRule) ?? null,
  };
}

/** Symbol-font bullets drawn with a plain font: what they look like in PowerPoint. */
const SYMBOL_BULLETS: Record<string, string> = { "§": "▪", Ø: "➢", ü: "✓", q: "❑", v: "❖", l: "●", n: "■", o: "○", "Ú": "➔" };

function bulletText(rule: Element): string {
  const bu = kid(rule, "buChar");
  const ch = attr(bu, "char") || "•";
  const font = attr(kid(rule, "buFont"), "typeface") || "";
  return /wingdings|symbol|webdings/i.test(font) ? SYMBOL_BULLETS[ch] ?? "•" : ch;
}

async function mediaUrl(ctx: SlideCtx, path: string): Promise<string | null> {
  if (ctx.media.has(path)) return ctx.media.get(path)!;
  const ext = path.split(".").pop()?.toLowerCase() || "";
  const type = IMAGE_TYPES[ext];
  const f = ctx.zip.file(path);
  if (!type || !f) return null; // EMF/WMF/TIFF can't be shown by browsers
  const url = URL.createObjectURL(new Blob([await f.async("arraybuffer")], { type }));
  ctx.urls.push(url);
  ctx.media.set(path, url);
  return url;
}

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
const cqw = (emu: number, cx: number) => `${((emu / cx) * 100).toFixed(4)}cqw`;

function boxStyle(b: Box, ctx: SlideCtx) {
  const t: string[] = [];
  if (b.rot) t.push(`rotate(${b.rot}deg)`);
  if (b.flipH) t.push("scaleX(-1)");
  if (b.flipV) t.push("scaleY(-1)");
  return `left:${pct(b.x, ctx.cx)};top:${pct(b.y, ctx.cy)};width:${pct(b.w, ctx.cx)};height:${pct(b.h, ctx.cy)}${
    t.length ? `;transform:${t.join(" ")}` : ""
  }`;
}

function renderText(
  ctx: SlideCtx,
  sp: Element,
  txBody: Element,
  inherited: Element[],
  isPlaceholder: boolean,
  styleColor: string | null = null
) {
  const bodyPr = kid(txBody, "bodyPr");
  const scale = num(attr(kid(bodyPr, "normAutofit"), "fontScale"), 100000) / 100000;
  const paragraphs: string[] = [];
  let bulletNo = 0;
  for (const p of kids(txBody, "p")) {
    const pPr = kid(p, "pPr");
    const lvl = num(pPr?.getAttribute("lvl"));
    const def = defaultRun(ctx, sp, inherited, lvl, styleColor);
    const base = def.size * scale;
    const algn = pPr?.getAttribute("algn") ?? def.align;
    const align = algn === "ctr" ? "center" : algn === "r" ? "right" : algn === "just" ? "justify" : "left";

    const runs: string[] = [];
    let firstSize = base;
    for (const r of kids(p)) {
      if (r.localName === "br") {
        runs.push("<br>");
        continue;
      }
      if (r.localName !== "r" && r.localName !== "fld") continue;
      const rPr = kid(r, "rPr");
      const size = rPr?.getAttribute("sz") ? num(rPr.getAttribute("sz")) * scale : base;
      if (runs.length === 0) firstSize = size;
      const css = [`font-size:${cqw((size / 100) * EMU_PER_PT, ctx.cx)}`];
      const b = rPr?.getAttribute("b");
      const it = rPr?.getAttribute("i");
      if (b === "1" || (b == null && def.bold)) css.push("font-weight:700");
      if (it === "1" || (it == null && def.italic)) css.push("font-style:italic");
      if (rPr?.getAttribute("u") && rPr.getAttribute("u") !== "none") css.push("text-decoration:underline");
      const color = colorOf(kid(rPr, "solidFill"), ctx.theme) ?? def.color;
      if (color) css.push(`color:${color}`);
      const face = attr(kid(rPr, "latin"), "typeface");
      if (face && !face.startsWith("+")) css.push(`font-family:'${face.replace(/['"\\<>]/g, "")}',Calibri,Arial,sans-serif`);
      runs.push(`<span style="${css.join(";")}">${esc(kid(r, "t")?.textContent ?? "")}</span>`);
    }

    // Bullets: the paragraph's own rule, else the inherited one (layout/master), else the
    // body-placeholder default
    let bullet = "";
    const hasText = runs.some((x) => x !== "<br>");
    const rule = hasBulletRule(pPr) ? pPr : def.bullet;
    if (hasText && rule) {
      if (kid(rule, "buAutoNum")) bullet = `${++bulletNo}.`;
      else if (kid(rule, "buChar")) bullet = bulletText(rule);
    } else if (hasText && isPlaceholder) {
      const key = phKey(sp);
      if (key && ["body", "obj"].includes(key.type)) bullet = "•";
    }

    const fs = cqw((firstSize / 100) * EMU_PER_PT, ctx.cx);
    const indent = lvl > 0 ? `padding-left:${(lvl * 4).toFixed(1)}%;` : "";
    paragraphs.push(
      `<p style="text-align:${align};font-size:${fs};${indent}">${bullet ? `<span class="bu">${esc(bullet)}</span>` : ""}${
        runs.length ? runs.join("") : "&nbsp;"
      }</p>`
    );
  }

  const anchor = bodyPr?.getAttribute("anchor") ?? (inherited.map((s) => first(s, "bodyPr")?.getAttribute("anchor")).find(Boolean) || "t");
  const justify = anchor === "ctr" ? "center" : anchor === "b" ? "flex-end" : "flex-start";
  const ins = (name: string, d: number) => cqw(num(bodyPr?.getAttribute(name), d), ctx.cx);
  return {
    justify,
    padding: `${ins("tIns", 45720)} ${ins("rIns", 91440)} ${ins("bIns", 45720)} ${ins("lIns", 91440)}`,
    html: paragraphs.join(""),
  };
}

/**
 * Parts of a table style that apply to one cell, in the order PowerPoint layers them (later
 * ones win): whole table, row/column bands, then last/first column, last/first row.
 */
function tableParts(tblPr: Element | null, r: number, c: number, rows: number, cols: number): string[] {
  const on = (name: string) => ["1", "true"].includes(tblPr?.getAttribute(name) ?? "");
  const [firstRow, lastRow, firstCol, lastCol] = [on("firstRow"), on("lastRow"), on("firstCol"), on("lastCol")];
  const parts = ["wholeTbl"];
  const bandRow = r - (firstRow ? 1 : 0);
  if (on("bandRow") && bandRow >= 0 && !(lastRow && r === rows - 1)) parts.push(bandRow % 2 === 0 ? "band1H" : "band2H");
  const bandCol = c - (firstCol ? 1 : 0);
  if (on("bandCol") && bandCol >= 0 && !(lastCol && c === cols - 1)) parts.push(bandCol % 2 === 0 ? "band1V" : "band2V");
  if (lastCol && c === cols - 1) parts.push("lastCol");
  if (firstCol && c === 0) parts.push("firstCol");
  if (lastRow && r === rows - 1) parts.push("lastRow");
  if (firstRow && r === 0) parts.push("firstRow");
  return parts;
}

interface CellLook {
  fill: string | null;
  color: string | null;
  bold: boolean;
  borders: Record<string, string>;
}

const BORDER_SIDES: [string, string[]][] = [
  ["insideH", ["top", "bottom"]],
  ["insideV", ["left", "right"]],
  ["top", ["top"]],
  ["bottom", ["bottom"]],
  ["left", ["left"]],
  ["right", ["right"]],
];

/** Fill, text colour/weight and borders a table style gives a cell. */
function cellLook(style: Element | undefined, parts: string[], ctx: SlideCtx): CellLook {
  const look: CellLook = { fill: null, color: null, bold: false, borders: {} };
  if (!style) return look;
  for (const name of parts) {
    const part = kid(style, name);
    if (!part) continue;
    const tcStyle = kid(part, "tcStyle");
    const fill = kid(tcStyle, "fill");
    if (fill) look.fill = kid(fill, "noFill") ? null : colorOf(kid(fill, "solidFill"), ctx.theme) ?? look.fill;
    const fillRef = kid(tcStyle, "fillRef");
    if (fillRef) look.fill = colorOf(fillRef, ctx.theme) ?? look.fill;
    const bdr = kid(tcStyle, "tcBdr");
    for (const [edge, sides] of BORDER_SIDES) {
      const ln = kid(kid(bdr, edge), "ln");
      if (!ln) continue;
      const color = kid(ln, "noFill") ? null : colorOf(kid(ln, "solidFill"), ctx.theme);
      const line = color ? `${cqw(Math.max(num(ln.getAttribute("w"), 12700), 6350), ctx.cx)} solid ${color}` : "none";
      for (const side of sides) look.borders[side] = line;
    }
    const tx = kid(part, "tcTxStyle");
    if (tx) {
      look.color = colorOf(tx, ctx.theme) ?? colorOf(kid(tx, "fontRef"), ctx.theme) ?? look.color;
      const b = tx.getAttribute("b");
      if (b) look.bold = b === "on";
    }
  }
  return look;
}

/** A table cell paragraph's runs, keeping their own bold/italic/colour. */
function cellRuns(p: Element, ctx: SlideCtx): string {
  return kids(p)
    .filter((r) => r.localName === "r" || r.localName === "fld")
    .map((r) => {
      const rPr = kid(r, "rPr");
      const css: string[] = [];
      if (rPr?.getAttribute("b") === "1") css.push("font-weight:700");
      if (rPr?.getAttribute("b") === "0") css.push("font-weight:400");
      if (rPr?.getAttribute("i") === "1") css.push("font-style:italic");
      const color = colorOf(kid(rPr, "solidFill"), ctx.theme);
      if (color) css.push(`color:${color}`);
      const text = esc(kid(r, "t")?.textContent ?? "");
      return css.length ? `<span style="${css.join(";")}">${text}</span>` : text;
    })
    .join("");
}

async function renderShapes(ctx: SlideCtx, spTree: Element, rels: Map<string, Rel>, tx: Tx): Promise<string> {
  const out: string[] = [];
  for (const el of kids(spTree)) {
    const name = el.localName;

    if (name === "grpSp") {
      const x = kid(kid(el, "grpSpPr"), "xfrm");
      const b = readXfrm(x);
      const chOff = kid(x, "chOff");
      const chExt = kid(x, "chExt");
      let inner = tx;
      if (b && chOff && chExt) {
        const sx = b.w / (num(chExt.getAttribute("cx")) || b.w || 1);
        const sy = b.h / (num(chExt.getAttribute("cy")) || b.h || 1);
        const outer = applyTx(b, tx);
        inner = {
          ox: outer.x - num(chOff.getAttribute("x")) * sx * tx.sx,
          oy: outer.y - num(chOff.getAttribute("y")) * sy * tx.sy,
          sx: sx * tx.sx,
          sy: sy * tx.sy,
        };
      }
      out.push(await renderShapes(ctx, el, rels, inner));
      continue;
    }

    if (name === "sp" || name === "cxnSp") {
      const spPr = kid(el, "spPr");
      const key = phKey(el);
      const inherited = key
        ? [findPlaceholder(ctx.layoutPh, key), findPlaceholder(ctx.masterPh, key)].filter((s): s is Element => !!s)
        : [];
      const own = readXfrm(kid(spPr, "xfrm"));
      const fromPh = inherited.map((s) => readXfrm(kid(kid(s, "spPr"), "xfrm"))).find(Boolean) ?? null;
      const box0 = own ?? fromPh;
      if (!box0) continue;
      const box = own ? applyTx(box0, tx) : box0;

      if (name === "cxnSp" || attr(kid(spPr, "prstGeom"), "prst") === "line") {
        const ln = kid(spPr, "ln");
        const color = colorOf(kid(ln, "solidFill"), ctx.theme) ?? colorOf(first(el, "lnRef"), ctx.theme) ?? "#444";
        const w = Math.max(1, (num(ln?.getAttribute("w"), 12700) / ctx.cx) * 960);
        out.push(
          `<svg class="el" style="${boxStyle(box, ctx)};overflow:visible" viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" y1="0" x2="100" y2="100" stroke="${color}" stroke-width="${w.toFixed(2)}" vector-effect="non-scaling-stroke"/></svg>`
        );
        continue;
      }

      const css = [boxStyle(box, ctx)];
      let fill = fillOf(spPr, ctx.theme);
      if (fill === undefined && el.getAttribute("txBox") !== "1") {
        const ref = first(el, "fillRef");
        if (ref && num(ref.getAttribute("idx")) > 0) fill = colorOf(ref, ctx.theme);
      }
      if (fill) css.push(`background:${fill}`);
      const ln = kid(spPr, "ln");
      if (ln && !kid(ln, "noFill")) {
        const lc = colorOf(kid(ln, "solidFill"), ctx.theme);
        if (lc) css.push(`border:${cqw(Math.max(num(ln.getAttribute("w"), 9525), 6350), ctx.cx)} solid ${lc}`);
      }
      const prst = attr(kid(spPr, "prstGeom"), "prst");
      if (prst === "ellipse") css.push("border-radius:50%");
      else if (prst === "roundRect") css.push("border-radius:8%");

      const txBody = kid(el, "txBody");
      let content = "";
      if (txBody && all(txBody, "t").some((t) => (t.textContent || "").trim())) {
        // A shape's style sets its text colour (white on the default filled shapes)
        const styleColor = colorOf(first(kid(el, "style"), "fontRef"), ctx.theme);
        const t = renderText(ctx, el, txBody, inherited, !!key, styleColor);
        css.push(`justify-content:${t.justify}`, `padding:${t.padding}`);
        content = t.html;
      }
      if (!fill && !content && !css.some((c) => c.startsWith("border:"))) continue;
      out.push(`<div class="el" style="${css.join(";")}">${content}</div>`);
      continue;
    }

    if (name === "pic") {
      const b0 = readXfrm(kid(kid(el, "spPr"), "xfrm"));
      if (!b0) continue;
      const rid = relId(first(el, "blip"), "embed");
      const target = rid ? rels.get(rid)?.target : null;
      const url = target ? await mediaUrl(ctx, target) : null;
      if (!url) continue;
      out.push(`<img class="el" style="${boxStyle(applyTx(b0, tx), ctx)};object-fit:fill" src="${url}" alt="">`);
      continue;
    }

    if (name === "graphicFrame") {
      const b0 = readXfrm(kid(el, "xfrm"));
      if (!b0) continue;
      const box = applyTx(b0, tx);
      const tbl = first(el, "tbl");
      if (tbl) {
        const tblPr = kid(tbl, "tblPr");
        const style = ctx.tableStyles.get(kid(tblPr, "tableStyleId")?.textContent?.trim() || "");
        const trs = kids(tbl, "tr");
        const nCols = Math.max(...trs.map((tr) => kids(tr, "tc").length), 0);
        const rows = trs
          .map(
            (tr, r) =>
              `<tr>${kids(tr, "tc")
                .map((tc, c) => {
                  if (tc.getAttribute("hMerge") === "1" || tc.getAttribute("vMerge") === "1") return "";
                  const span = `${tc.getAttribute("gridSpan") ? ` colspan="${tc.getAttribute("gridSpan")}"` : ""}${tc.getAttribute("rowSpan") ? ` rowspan="${tc.getAttribute("rowSpan")}"` : ""}`;
                  const look = cellLook(style, tableParts(tblPr, r, c, trs.length, nCols), ctx);
                  // The cell's own fill wins over the table style
                  const tcPr = kid(tc, "tcPr");
                  const fill = kid(tcPr, "noFill") ? null : colorOf(kid(tcPr, "solidFill"), ctx.theme) ?? look.fill;
                  const paras = kids(kid(tc, "txBody"), "p");
                  const algn = attr(kid(paras[0] ?? null, "pPr"), "algn");
                  const sz = attr(first(tc, "rPr"), "sz");
                  const css = [`font-size:${cqw((num(sz, 1800) / 100) * EMU_PER_PT, ctx.cx)}`];
                  if (fill) css.push(`background:${fill}`);
                  if (look.color) css.push(`color:${look.color}`);
                  if (look.bold) css.push("font-weight:700");
                  if (algn === "ctr" || algn === "r") css.push(`text-align:${algn === "ctr" ? "center" : "right"}`);
                  for (const [side, line] of Object.entries(look.borders)) css.push(`border-${side}:${line}`);
                  const text = paras.map((p) => cellRuns(p, ctx)).join("<br>");
                  return `<td${span} style="${css.join(";")}">${text}</td>`;
                })
                .join("")}</tr>`
          )
          .join("");
        out.push(`<div class="el" style="${boxStyle(box, ctx)}"><table class="tbl${style ? " styled" : ""}">${rows}</table></div>`);
      } else {
        // Charts, SmartArt, embedded objects: say there is something here
        out.push(`<div class="el ph" style="${boxStyle(box, ctx)}"><span>Grafik / diagram</span></div>`);
      }
    }
  }
  return out.join("");
}

async function backgroundOf(ctx: SlideCtx, docs: [Document | null, Map<string, Rel>][]): Promise<string> {
  for (const [doc, rels] of docs) {
    const bg = first(first(doc, "cSld"), "bg");
    if (!bg) continue;
    const bgPr = kid(bg, "bgPr");
    if (bgPr) {
      const blip = first(bgPr, "blip");
      const target = blip ? rels.get(relId(blip, "embed") || "")?.target : null;
      const url = target ? await mediaUrl(ctx, target) : null;
      if (url) return `background:url(${url}) center/cover no-repeat`;
      const f = fillOf(bgPr, ctx.theme);
      if (f) return `background:${f}`;
    }
    const ref = kid(bg, "bgRef");
    if (ref) {
      const c = colorOf(ref, ctx.theme);
      if (c) return `background:${c}`;
    }
  }
  return "background:#fff";
}

export async function renderPptx(data: ArrayBuffer): Promise<RenderedDoc> {
  const zip = await JSZip.loadAsync(data);
  const pres = await readXml(zip, "ppt/presentation.xml");
  if (!pres) throw new Error("Bukan file PowerPoint (.pptx) yang valid.");
  const sz = first(pres, "sldSz");
  const cx = num(sz?.getAttribute("cx"), 12192000);
  const cy = num(sz?.getAttribute("cy"), 6858000);
  const presRels = await readRels(zip, "ppt/presentation.xml");
  const slidePaths = all(pres, "sldId")
    .map((s) => presRels.get(relId(s, "id") || "")?.target)
    .filter((p): p is string => !!p);

  const urls: string[] = [];
  const media = new Map<string, string>();
  const cache = new Map<string, Promise<[Document | null, Map<string, Rel>]>>();
  const load = (path: string) => {
    if (!cache.has(path)) cache.set(path, Promise.all([readXml(zip, path), readRels(zip, path)]));
    return cache.get(path)!;
  };
  const placeholders = (doc: Document | null) => all(first(doc, "spTree"), "sp").filter((s) => phKey(s));
  const tableStyleDoc = await readXml(zip, "ppt/tableStyles.xml");
  const tableStyles = new Map(all(tableStyleDoc, "tblStyle").map((s) => [s.getAttribute("styleId") || "", s] as const));

  const slides: string[] = [];
  for (const [i, path] of slidePaths.entries()) {
    const [slide, slideRels] = await load(path);
    if (!slide) continue;
    if (slide.documentElement.getAttribute("show") === "0") continue; // hidden slide
    const layoutPath = relOfType(slideRels, "/slideLayout");
    const [layout, layoutRels] = layoutPath ? await load(layoutPath) : [null, new Map<string, Rel>()];
    const masterPath = relOfType(layoutRels, "/slideMaster");
    const [master, masterRels] = masterPath ? await load(masterPath) : [null, new Map<string, Rel>()];
    const themePath = relOfType(masterRels, "/theme");
    const themeDoc = themePath ? (await load(themePath))[0] : null;
    const theme: Theme = new Map();
    for (const c of kids(first(themeDoc, "clrScheme"))) {
      const v = colorOf(c, new Map());
      if (v) theme.set(c.localName, v.slice(1));
    }

    const ctx: SlideCtx = {
      zip,
      cx,
      cy,
      theme,
      urls,
      media,
      layoutPh: placeholders(layout),
      masterPh: placeholders(master),
      masterTxStyles: first(master, "txStyles"),
      tableStyles,
    };
    const bg = await backgroundOf(ctx, [
      [slide, slideRels],
      [layout, layoutRels],
      [master, masterRels],
    ]);
    const shapes = await renderShapes(ctx, first(slide, "spTree")!, slideRels, IDENTITY);
    slides.push(`<section class="slide" style="${bg}" aria-label="Slide ${i + 1}">${shapes}<span class="no">${i + 1}</span></section>`);
  }

  if (slides.length === 0) throw new Error("Presentasi ini tidak punya slide yang bisa ditampilkan.");

  const ratio = cx / cy;
  const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><style>
body { margin: 0; padding: 16px; background: #eef1ef; font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #111;
  display: flex; flex-direction: column; align-items: center; gap: 16px; }
.slide { position: relative; width: min(100%, 960px); aspect-ratio: ${cx} / ${cy}; overflow: hidden; container-type: inline-size;
  box-shadow: 0 2px 10px rgba(0,0,0,.12); border-radius: 4px; flex: none; }
.el { position: absolute; box-sizing: border-box; display: flex; flex-direction: column; margin: 0; }
.el p { margin: 0; line-height: 1.15; overflow-wrap: anywhere; }
.el .bu { display: inline-block; min-width: 1.1em; }
.ph { justify-content: center; align-items: center; border: 1px dashed #9aa5a0; color: #5b6660; font-size: 1.4cqw; background: rgba(255,255,255,.6); }
.tbl { width: 100%; height: 100%; border-collapse: collapse; }
.tbl td { border: 1px solid #b8c2bd; padding: 0.4cqw 0.8cqw; vertical-align: top; }
.tbl.styled td { border: none; }
.no { position: absolute; right: 1cqw; bottom: 0.8cqw; font-size: 1.1cqw; color: #8a948f; }
@page { size: landscape; margin: 8mm; }
@media print {
  body { background: none; padding: 0; gap: 0; display: block; }
  .slide { width: 100%; max-width: ${(194 * ratio).toFixed(1)}mm; margin: 0 auto; box-shadow: none; border-radius: 0; break-after: page; break-inside: avoid; }
  .slide:last-child { break-after: auto; }
  .no { display: none; }
}
</style></head><body>${slides.join("")}</body></html>`;
  return { html, urls };
}
