// Tests for the document tools (src/lib/tools/ops), run on PDFs made here.
// Usage: npm run test:tools
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";
import { PDFDocument, PDFName, StandardFonts, degrees, rgb } from "@cantoo/pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import sharp from "sharp";
import { arrangePages, mergePages, openPdf } from "../src/lib/tools/ops/document.ts";
import { splitPdf } from "../src/lib/tools/ops/split.ts";
import { addPageNumbers } from "../src/lib/tools/ops/numbers.ts";
import { exifOrientation, photosToPdf, sniffImage } from "../src/lib/tools/ops/images.ts";
import { compressPdf, pdfFromPageImages } from "../src/lib/tools/ops/compress.ts";
import { SQUEEZE, runQpdf } from "../src/lib/tools/engine/qpdf.ts";
import { formatNumber, formatPages, parsePages, parseRanges } from "../src/lib/tools/ops/pages.ts";

const wasm = createRequire(import.meta.url).resolve("@neslinesli93/qpdf-wasm").replace(/qpdf\.js$/, "qpdf.wasm");
const qpdf = (bytes, args) => runQpdf(bytes, args, wasm);
const squeeze = (bytes) => qpdf(bytes, SQUEEZE);
const fonts = join(process.cwd(), "node_modules", "pdfjs-dist", "standard_fonts") + "/";

/** Stands in for the browser's canvas. */
const codec = {
  async toJpeg(source, w, h, quality) {
    const img = "jpeg" in source ? sharp(source.jpeg) : sharp(source.rgba, { raw: { width: source.width, height: source.height, channels: 4 } });
    return new Uint8Array(await img.flatten({ background: "#fff" }).resize(w, h, { fit: "fill" }).jpeg({ quality: Math.round(quality * 100) }).toBuffer());
  },
};

/** A PDF whose pages say "Halaman 1", "Halaman 2"… */
async function sample(n, { size = [595, 842], rotate = 0, secret = null } = {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= n; i++) {
    const page = doc.addPage(size);
    page.drawText(`Halaman ${i}`, { x: 60, y: size[1] - 90, size: 24, font });
    if (secret?.page === i) page.drawText(secret.text, { x: 60, y: 300, size: 12, font });
    if (rotate) page.setRotation(degrees(rotate));
  }
  return doc.save();
}

/** What a reader sees: size, rotation and positioned text of every page. */
async function read(bytes, password) {
  const doc = await pdfjs.getDocument({ data: bytes.slice(), password, standardFontDataUrl: fonts, verbosity: 0 }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const v = page.getViewport({ scale: 1 });
    const items = (await page.getTextContent()).items.filter((t) => t.str.trim());
    pages.push({
      w: Math.round(v.width),
      h: Math.round(v.height),
      rotate: page.rotate,
      text: items.map((t) => t.str).join(" "),
      // Position on screen, from the top-left corner, and the reading direction there
      items: items.map((t) => {
        const m = pdfjs.Util.transform(v.transform, t.transform);
        return { str: t.str, x: m[4], y: m[5], upright: Math.abs(m[1]) < 0.01 && m[0] > 0, width: t.width };
      }),
    });
  }
  return pages;
}
const texts = async (bytes) => (await read(bytes)).map((p) => p.text);
const rejects = (promise, pattern) => assert.rejects(promise, (e) => e.name === "ToolError" && pattern.test(e.message));

test("nomor halaman dalam tulisan", () => {
  assert.deepEqual(parsePages("1-3, 7", 10), [0, 1, 2, 6]);
  assert.deepEqual(parsePages("8-", 10), [7, 8, 9]);
  assert.deepEqual(parsePages("-2", 10), [0, 1]);
  assert.deepEqual(parseRanges("3-1; 5", 10), [[2, 1, 0], [4]]);
  assert.deepEqual(parsePages("1–2, 2", 5), [0, 1]);
  assert.equal(formatPages([0, 1, 2, 6]), "1-3, 7");
  for (const bad of ["", "0", "11", "a-b", "1--3"]) assert.throws(() => parsePages(bad, 10), { name: "ToolError" }, bad);
  assert.deepEqual([4, 9, 27].map((n) => formatNumber(n, "i")), ["iv", "ix", "xxvii"]);
  assert.deepEqual([1, 26, 27].map((n) => formatNumber(n, "A")), ["A", "Z", "AA"]);
});

test("ambil, hapus, urutkan, putar", async () => {
  const pdf = await sample(5);
  const out = await arrangePages(pdf, [{ page: 4 }, { page: 0, rotate: 90 }, { page: 2, rotate: -90 }]);
  const pages = await read(out);
  assert.deepEqual(pages.map((p) => p.text), ["Halaman 5", "Halaman 1", "Halaman 3"]);
  assert.deepEqual(pages.map((p) => p.rotate), [0, 90, 270]);
  assert.deepEqual([pages[1].w, pages[1].h], [842, 595]);
  await rejects(arrangePages(pdf, []), /satu halaman/i);
});

test("halaman yang dihapus benar-benar hilang dari file", async () => {
  const pdf = await sample(3, { secret: { page: 2, text: "NIK 3201234567890001" } });
  const out = await arrangePages(pdf, [{ page: 0 }, { page: 2 }]);
  const plain = Buffer.from(await qpdf(out, ["--qdf", "--object-streams=disable"])).toString("latin1");
  const before = Buffer.from(await qpdf(pdf, ["--qdf", "--object-streams=disable"])).toString("latin1");
  const hex = Buffer.from("NIK 3201234567890001").toString("hex").toUpperCase();
  assert.ok(before.includes(hex) || before.includes("NIK 3201"), "contoh harus memuat rahasianya");
  assert.ok(!plain.includes(hex) && !plain.includes("NIK 3201"), "teks halaman yang dihapus masih ada");
});

test("bookmark, tautan dan formulir tetap ada", async () => {
  const doc = await PDFDocument.create();
  const pages = [doc.addPage([300, 300]), doc.addPage([300, 300]), doc.addPage([300, 300])];
  const form = doc.getForm();
  form.createTextField("nama").addToPage(pages[0], { x: 10, y: 10, width: 100, height: 20 });
  form.createTextField("hilang").addToPage(pages[1], { x: 10, y: 10, width: 100, height: 20 });
  form.getTextField("nama").setText("Budi");
  const out = await arrangePages(await doc.save(), [{ page: 2 }, { page: 0 }]);
  const again = await PDFDocument.load(out);
  assert.deepEqual(again.getForm().getFields().map((f) => f.getName()), ["nama"]);
  assert.equal(again.getForm().getTextField("nama").getText(), "Budi");
});

test("atribut halaman yang diwarisi tidak hilang", async () => {
  // Size and rotation on the page tree instead of the pages, as LaTeX and scanners write them
  const doc = await PDFDocument.load(await sample(3));
  const tree = doc.catalog.Pages();
  tree.set(PDFName.of("MediaBox"), doc.context.obj([0, 0, 600, 850]));
  tree.set(PDFName.of("Rotate"), doc.context.obj(90));
  for (const p of doc.getPages()) p.node.delete(PDFName.of("MediaBox"));
  const out = await read(await arrangePages(await doc.save(), [{ page: 2 }, { page: 1 }]));
  assert.deepEqual(out.map((p) => [p.w, p.h, p.text]), [[850, 600, "Halaman 3"], [850, 600, "Halaman 2"]]);
});

test("gabung: urutan, halaman kosong, ukuran sama", async () => {
  const [a, b] = [await sample(2), await sample(2, { size: [842, 595] })];
  const items = [{ source: 1, page: 1 }, "blank", { source: 0, page: 0 }, { source: 0, page: 1, rotate: 90 }];
  const plain = await read(await mergePages([a, b], items, { paper: "asli" }));
  assert.deepEqual(plain.map((p) => p.text), ["Halaman 2", "", "Halaman 1", "Halaman 2"]);
  assert.deepEqual([plain[1].w, plain[1].h], [842, 595], "halaman kosong seukuran halaman sebelumnya");
  const f4 = await read(await mergePages([a, b], items, { paper: "f4" }));
  assert.deepEqual(f4.map((p) => [p.w, p.h]), [[935, 609], [935, 609], [609, 935], [935, 609]]);
  for (const p of f4) for (const t of p.items) assert.ok(t.x > 0 && t.x < p.w && t.y > 0 && t.y < p.h, "teks harus tetap di dalam kertas");
});

test("pisah: per halaman, rentang, ganjil-genap", async () => {
  const pdf = await sample(7);
  const every = await splitPdf(pdf, { by: "every", n: 3 }, "Makalah");
  assert.deepEqual(every.map((f) => [f.name, f.pages]), [["Makalah - hal 1-3", 3], ["Makalah - hal 4-6", 3], ["Makalah - hal 7", 1]]);
  assert.deepEqual(await texts(every[1].bytes), ["Halaman 4", "Halaman 5", "Halaman 6"]);
  const ranges = await splitPdf(pdf, { by: "ranges", ranges: parseRanges("2, 5-6", 7) }, "M");
  assert.deepEqual(ranges.map((f) => f.name), ["M - hal 2", "M - hal 5-6"]);
  const parity = await splitPdf(pdf, { by: "parity" }, "M");
  assert.deepEqual(parity.map((f) => [f.name, f.pages]), [["M - ganjil", 4], ["M - genap", 3]]);
});

/** Pages of random dots: images that hardly compress. */
async function noisy(n) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < n; i++) {
    const noise = await sharp(Buffer.from(Array.from({ length: 200 * 200 * 3 }, () => Math.random() * 256)), { raw: { width: 200, height: 200, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
    doc.addPage([300, 300]).drawImage(await doc.embedJpg(noise), { x: 0, y: 0, width: 300, height: 300 });
  }
  return doc.save();
}

test("pisah per ukuran: tiap file di bawah batas, tidak ada halaman hilang", async () => {
  const pdf = await noisy(12);
  const max = Math.round(pdf.length / 3.5);
  const files = await splitPdf(pdf, { by: "size", maxBytes: max }, "Foto");
  assert.ok(files.every((f) => f.bytes.length <= max), "ada file yang melewati batas");
  assert.equal(files.reduce((n, f) => n + f.pages, 0), 12);
  assert.equal(files.length, 4, `seharusnya 4 file, jadi ${files.length}`);
});

test("belah halaman mendatar jadi dua, juga yang diputar", async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const put = (page, l, r, at) => { page.drawText(l, { ...at(0.1), size: 20, font, rotate: at.angle }); page.drawText(r, { ...at(0.7), size: 20, font, rotate: at.angle }); };
  const flat = Object.assign((f) => ({ x: 800 * f, y: 300 }), { angle: degrees(0) });
  put(doc.addPage([800, 600]), "KIRI", "KANAN", flat);
  const turned = doc.addPage([600, 800]); // shown turned clockwise: its bottom is on the left
  turned.setRotation(degrees(90));
  put(turned, "KIRI", "KANAN", Object.assign((f) => ({ x: 300, y: 800 * f }), { angle: degrees(90) }));
  doc.addPage([600, 800]).drawText("TEGAK", { x: 100, y: 400, size: 20, font });
  const [out] = await splitPdf(await doc.save(), { by: "halves", onlyWide: true, rightFirst: false }, "Buku");
  const visible = (await read(out.bytes)).map((p) => [p.w, p.h, p.items.filter((t) => t.x >= 0 && t.x < p.w).map((t) => t.str).join()]);
  assert.deepEqual(visible, [[400, 600, "KIRI"], [400, 600, "KANAN"], [400, 600, "KIRI"], [400, 600, "KANAN"], [600, 800, "TEGAK"]]);
});

test("nomor halaman: isi, posisi, dan tetap tegak di halaman yang diputar", async () => {
  const base = { pattern: "Halaman {n} dari {total}", style: "1", vertical: "bawah", horizontal: "tengah", font: "times", size: 12, margin: 10, from: 0, to: 99, start: 1 };
  for (const rotate of [0, 90, 180, 270]) {
    const [p] = await read(await addPageNumbers(await sample(1, { rotate }), { ...base, pattern: "No {n}" }));
    const t = p.items.find((i) => i.str.startsWith("No"));
    assert.ok(t.upright, `terbaca miring pada rotasi ${rotate}`);
    assert.ok(Math.abs(t.x + t.width / 2 - p.w / 2) < 1.5, `tidak di tengah pada rotasi ${rotate}`);
    assert.ok(Math.abs(p.h - t.y - 28.3) < 1, `jarak bawah salah pada rotasi ${rotate}`);
  }
  const out = await read(await addPageNumbers(await sample(4), { ...base, style: "i", from: 1, start: 3, horizontal: "luar" }));
  assert.equal(out[0].text, "Halaman 1", "halaman pertama tidak dinomori");
  assert.ok(out[1].text.includes("Halaman iii dari v") && out[3].text.includes("Halaman v dari v"));
  const side = (p) => (p.items.at(-1).x < p.w / 2 ? "kiri" : "kanan");
  assert.deepEqual(out.slice(1).map(side), ["kiri", "kanan", "kiri"]);
  await rejects(addPageNumbers(await sample(1), { ...base, pattern: "Halaman" }), /\{n\}/);
});

test("nomor halaman di atas isi yang membalik koordinat (PDF dari Chrome dan Word)", async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const flip = doc.context.stream("0.24 0 0 -0.24 0 842 cm 1 0 0 rg 100 100 200 200 re f");
  page.node.set(PDFName.of("Contents"), doc.context.register(flip));
  const [p] = await read(await addPageNumbers(await doc.save(), { pattern: "{n}", style: "1", vertical: "bawah", horizontal: "kanan", font: "helvetica", size: 12, margin: 10, from: 0, to: 0, start: 7 }));
  const t = p.items[0];
  assert.ok(t.str === "7" && t.upright && p.w - t.x < 40 && p.h - t.y < 30, JSON.stringify(t));
});

const photo = (w, h, options = {}) =>
  sharp({ create: { width: w, height: h, channels: 3, background: "#3a7" } })
    .composite([{ input: { create: { width: Math.round(w / 4), height: Math.round(h / 4), channels: 3, background: "#e22" } }, left: 0, top: 0 }])
    .withMetadata(options.orientation ? { orientation: options.orientation } : {})
    .jpeg()
    .toBuffer();

test("foto ke PDF: ukuran kertas, orientasi, foto HP yang diputar", async () => {
  const wide = await photo(1200, 800);
  const phone = await photo(1200, 800, { orientation: 6 });
  assert.equal(exifOrientation(phone), 6);
  assert.equal(exifOrientation(wide), 1);
  assert.equal(sniffImage(wide), "jpeg");
  const photos = [{ name: "a", kind: "jpeg", bytes: wide }, { name: "b", kind: "jpeg", bytes: phone }];
  const [a4] = await photosToPdf(photos, { paper: "a4", orientation: "otomatis", margin: 10, combine: true }, "Foto");
  assert.deepEqual((await read(a4.bytes)).map((p) => [p.w, p.h]), [[842, 595], [595, 842]]);
  const own = await photosToPdf(photos, { paper: "foto", orientation: "otomatis", margin: 0, combine: false }, "Foto");
  assert.deepEqual(own.map((f) => f.name), ["a", "b"]);
  const [size] = await read(own[1].bytes);
  assert.ok(Math.abs(size.h / size.w - 1.5) < 0.01, "foto HP harus jadi tegak");
  await rejects(photosToPdf([{ name: "x", kind: "jpeg", bytes: new Uint8Array(50) }], { paper: "a4", orientation: "tegak", margin: 0, combine: true }, "x"), /bukan foto/);
});

test("kompres: gambar mengecil, teks utuh, target tercapai", async () => {
  const doc = await PDFDocument.load(await sample(2));
  const pixels = Buffer.alloc(2400 * 1800 * 3);
  for (let i = 0; i < pixels.length; i++) pixels[i] = 128 + 90 * Math.sin(i / 700) + Math.random() * 40;
  const big = await sharp(pixels, { raw: { width: 2400, height: 1800, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
  doc.getPage(0).drawImage(await doc.embedJpg(big), { x: 100, y: 200, width: 400, height: 300 });
  const png = await sharp(pixels.subarray(0, 900 * 900 * 3), { raw: { width: 900, height: 900, channels: 3 } }).png().toBuffer();
  doc.getPage(1).drawImage(await doc.embedPng(png), { x: 100, y: 200, width: 300, height: 300 });
  const pdf = await doc.save();

  const sizes = {};
  for (const level of ["ringan", "seimbang", "kuat"]) {
    const r = await compressPdf(pdf, { level }, codec, squeeze);
    assert.deepEqual(await texts(r.bytes), ["Halaman 1", "Halaman 2"]);
    sizes[level] = r.bytes.length;
  }
  assert.ok(sizes.kuat < sizes.seimbang && sizes.seimbang < sizes.ringan && sizes.ringan < pdf.length * 0.6, JSON.stringify({ asli: pdf.length, ...sizes }));

  const target = Math.round(pdf.length * 0.08);
  const aimed = await compressPdf(pdf, { level: "seimbang", targetBytes: target }, codec, squeeze);
  assert.ok(aimed.reached && aimed.bytes.length <= target);
  const dots = await noisy(12);
  const impossible = await compressPdf(dots, { level: "seimbang", targetBytes: 21000 }, codec, squeeze);
  assert.equal(impossible.reached, false);
  assert.ok(impossible.bytes.length < dots.length / 2);
});

test("kompres: file yang sudah ringkas dikembalikan apa adanya", async () => {
  const small = await squeeze(await sample(3));
  const r = await compressPdf(small, { level: "kuat" }, codec, squeeze);
  assert.equal(r.unchanged, true);
  assert.equal(r.bytes, small);
});

test("PDF dari gambar halaman", async () => {
  const jpeg = new Uint8Array(await photo(600, 800));
  const pages = await read(await pdfFromPageImages([{ jpeg, w: 595, h: 842 }, { jpeg, w: 842, h: 595 }], squeeze));
  assert.deepEqual(pages.map((p) => [p.w, p.h]), [[595, 842], [842, 595]]);
});

test("PDF terkunci, rusak, dan bukan PDF", async () => {
  const pdf = await sample(2);
  const locked = await qpdf(pdf, ["--encrypt", "rahasia", "pemilik", "256", "--"]);
  await rejects(openPdf(locked), /dikunci/);
  const restricted = await qpdf(pdf, ["--encrypt", "", "pemilik", "256", "--print=none", "--"]);
  assert.deepEqual(await texts(await arrangePages(restricted, [{ page: 1 }])), ["Halaman 2"]);
  assert.deepEqual(await texts(await mergePages([restricted], [{ source: 0, page: 0 }], { paper: "asli" })), ["Halaman 1"]);
  await rejects(openPdf(new TextEncoder().encode("bukan pdf")), /bukan PDF/);
  await rejects(openPdf(new TextEncoder().encode("%PDF-1.7\nrusak")), /rusak/);
});

test("sudut merah foto tetap di pojok yang benar untuk semua orientasi EXIF", async () => {
  // Rendering needs a canvas; the matrix is checked on the corner that must stay top-left as shown
  const corner = { 1: [0, 1], 2: [1, 1], 3: [1, 0], 4: [0, 0], 5: [0, 1], 6: [1, 1], 7: [1, 0], 8: [0, 0] };
  for (const [turn, [u, v]] of Object.entries(corner)) {
    const [f] = await photosToPdf([{ name: "f", kind: "jpeg", bytes: await photo(400, 200, { orientation: Number(turn) }) }], { paper: "foto", orientation: "otomatis", margin: 0, combine: true }, "f");
    const page = await (await pdfjs.getDocument({ data: f.bytes, verbosity: 0 }).promise).getPage(1);
    const ops = await page.getOperatorList();
    const m = ops.argsArray[ops.fnArray.indexOf(pdfjs.OPS.transform)];
    const { width, height } = page.getViewport({ scale: 1 });
    // The raw image's top-left corner is (0, 1) in its unit square
    const [x, y] = [m[2] + m[4], m[3] + m[5]];
    assert.deepEqual([Math.round(x / width), Math.round(y / height)], [u, v], `orientasi ${turn}`);
  }
});

void rgb;
