import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, decodePDFRawStream } from "@cantoo/pdf-lib";

/**
 * How large each image is shown, in points: the largest use counts. Found by reading the drawing
 * instructions of every page, following the transformations in effect when an image is painted.
 */
export function imageSizes(doc: PDFDocument): Map<string, { w: number; h: number }> {
  const sizes = new Map<string, { w: number; h: number }>();
  for (const page of doc.getPages()) {
    const resources = page.node.getInheritableAttribute(PDFName.of("Resources"));
    const content = contentOf(doc, page.node.lookup(PDFName.of("Contents")));
    if (content) walk(doc, content, doc.context.lookup(resources), [1, 0, 0, 1, 0, 0], sizes, 0);
  }
  return sizes;
}

type Matrix = [number, number, number, number, number, number];

const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[1] * n[2],
  m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2],
  m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4],
  m[4] * n[1] + m[5] * n[3] + n[5],
];

function contentOf(doc: PDFDocument, obj: unknown): Uint8Array | null {
  const streams = obj instanceof PDFArray ? obj.asArray().map((o) => doc.context.lookup(o)) : [obj];
  const parts: Uint8Array[] = [];
  for (const s of streams) {
    if (!(s instanceof PDFStream)) continue;
    try {
      parts.push(s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getContents());
    } catch {
      return null; // an unusual filter: treat its images as not measured
    }
  }
  if (parts.length === 1) return parts[0];
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length + 1, 0));
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    all[at + p.length] = 10;
    at += p.length + 1;
  }
  return all;
}

function walk(doc: PDFDocument, code: Uint8Array, resources: unknown, start: Matrix, sizes: Map<string, { w: number; h: number }>, depth: number) {
  if (!(resources instanceof PDFDict) || depth > 8) return;
  const xobjects = resources.lookup(PDFName.of("XObject"));
  if (!(xobjects instanceof PDFDict)) return;

  let ctm = start;
  const stack: Matrix[] = [];
  let args: (number | string)[] = [];
  for (const token of tokens(code)) {
    if (typeof token === "number" || token[0] === "/") {
      args.push(token);
      if (args.length > 40) args = args.slice(-10);
      continue;
    }
    if (token === "q") stack.push(ctm);
    else if (token === "Q") ctm = stack.pop() ?? start;
    else if (token === "cm" && args.length >= 6) {
      const m = args.slice(-6);
      if (m.every((v) => typeof v === "number")) ctm = multiply(m as Matrix, ctm);
    } else if (token === "Do" && typeof args[args.length - 1] === "string") {
      const key = PDFName.of((args[args.length - 1] as string).slice(1));
      const ref = xobjects.get(key);
      const obj = xobjects.lookup(key);
      if (obj instanceof PDFStream) {
        const kind = obj.dict.lookup(PDFName.of("Subtype"));
        if (kind === PDFName.of("Image") && ref instanceof PDFRef) {
          const w = Math.hypot(ctm[0], ctm[1]);
          const h = Math.hypot(ctm[2], ctm[3]);
          const before = sizes.get(ref.tag);
          sizes.set(ref.tag, { w: Math.max(w, before?.w ?? 0), h: Math.max(h, before?.h ?? 0) });
        } else if (kind === PDFName.of("Form")) {
          const inner = contentOf(doc, obj);
          const m = obj.dict.lookup(PDFName.of("Matrix"));
          const own = m instanceof PDFArray ? m.asArray().map((v) => (v instanceof PDFNumber ? v.asNumber() : NaN)) : [];
          const next = own.length === 6 && own.every(Number.isFinite) ? multiply(own as Matrix, ctm) : ctm;
          if (inner) walk(doc, inner, obj.dict.lookup(PDFName.of("Resources")) ?? resources, next, sizes, depth + 1);
        }
      }
    }
    args = [];
  }
}

const SPACE = new Set([0, 9, 10, 12, 13, 32]);
const DELIMITER = new Set([...'()<>[]{}/%'].map((c) => c.charCodeAt(0)));

/** Numbers, /names and operators of a content stream. Strings, arrays and inline images are skipped. */
function* tokens(b: Uint8Array): Generator<number | string> {
  let i = 0;
  while (i < b.length) {
    const c = b[i];
    if (SPACE.has(c)) i++;
    else if (c === 0x25) while (i < b.length && b[i] !== 10 && b[i] !== 13) i++;
    else if (c === 0x28) {
      let depth = 0;
      for (; i < b.length; i++) {
        if (b[i] === 0x5c) i++;
        else if (b[i] === 0x28) depth++;
        else if (b[i] === 0x29 && --depth === 0) break;
      }
      i++;
    } else if (c === 0x3c && b[i + 1] !== 0x3c) {
      while (i < b.length && b[i] !== 0x3e) i++;
      i++;
    } else if (c !== 0x2f && DELIMITER.has(c)) i++;
    else {
      const from = i++;
      while (i < b.length && !SPACE.has(b[i]) && !DELIMITER.has(b[i])) i++;
      const word = String.fromCharCode(...b.subarray(from, Math.min(i, from + 200)));
      if (word === "ID") {
        // Inline image: skip its bytes up to EI on its own
        i++;
        while (i < b.length && !(b[i] === 0x45 && b[i + 1] === 0x49 && SPACE.has(b[i - 1]) && (i + 2 >= b.length || SPACE.has(b[i + 2])))) i++;
        i += 2;
        continue;
      }
      const n = /^[+-]?(\d+\.?\d*|\.\d+)$/.test(word) ? Number(word) : NaN;
      yield Number.isNaN(n) ? word : n;
    }
  }
}
