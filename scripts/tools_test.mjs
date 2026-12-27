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
import { withDensity } from "../src/lib/tools/ops/density.ts";
import { findImages } from "../src/lib/tools/ops/extract.ts";
import { overlayPage, overlayPdf, overlayScale } from "../src/lib/tools/ops/overlay.ts";
import { lockPdf, unlockPdf } from "../src/lib/tools/ops/secure.ts";
import { addWatermark, placeMark } from "../src/lib/tools/ops/watermark.ts";
import { forWeb, isForWeb } from "../src/lib/tools/ops/web.ts";
import { SQUEEZE, runQpdf } from "../src/lib/tools/engine/qpdf.ts";
import { formatNumber, formatPages, parsePages, parseRanges } from "../src/lib/tools/ops/pages.ts";

const wasm = createRequire(import.meta.url).resolve("@neslinesli93/qpdf-wasm").replace(/qpdf\.js$/, "qpdf.wasm");
const qpdf = async (bytes, args, extra) => {
  const before = process.exitCode;
  try {
    return await runQpdf(bytes, args, wasm, extra);
  } finally {
    // In Node, qpdf sets the exit code of the whole process, also for failures a test expects
    process.exitCode = before;
  }
};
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
  await rejects(addPageNumbers(await sample(1), { ...base, pattern: "★ {n}" }), /tidak didukung: ★/);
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

const allowed = { print: true, copy: true, modify: true };

test("kunci: tidak terbuka tanpa sandi, terbuka dengan sandi yang benar", async () => {
  const pdf = await sample(2);
  for (const password of ["rahasia123", "--sandi dengan spasi", "kopi☕é", "'\"\\$(x)", "a".repeat(127)]) {
    const locked = await lockPdf(pdf, { ...allowed, password }, qpdf);
    assert.match(Buffer.from(locked).toString("latin1"), /\/CFM\s*\/AESV3/, "harus AES-256");
    await assert.rejects(read(locked), { name: "PasswordException" });
    await assert.rejects(read(locked, "salah"), { name: "PasswordException" });
    assert.deepEqual((await read(locked, password)).map((p) => p.text), ["Halaman 1", "Halaman 2"], password);
    assert.ok(!Buffer.from(locked).includes(password), "sandi tertulis di dalam file");
    await rejects(openPdf(locked), /dikunci/);
    await rejects(unlockPdf(locked, "salah", qpdf), /Sandinya salah/);
    assert.deepEqual(await texts(await unlockPdf(locked, password, qpdf)), ["Halaman 1", "Halaman 2"]);
  }
  await rejects(lockPdf(pdf, { ...allowed, password: "" }, qpdf), /Isi sandinya/);
  await rejects(lockPdf(pdf, { ...allowed, password: "é".repeat(64) }, qpdf), /terlalu panjang/);
});

test("kunci: larangan cetak, salin, ubah tercatat, dan bisa dilepas lagi", async () => {
  const pdf = await sample(1);
  const rights = async (bytes, password) => (await pdfjs.getDocument({ data: bytes.slice(), password, verbosity: 0 }).promise).getPermissions().then((flags) => flags && [...flags]);
  const { PRINT, COPY, MODIFY_CONTENTS } = pdfjs.PermissionFlag;
  const strict = await rights(await lockPdf(pdf, { password: "x", print: false, copy: false, modify: false }, qpdf), "x");
  for (const flag of [PRINT, COPY, MODIFY_CONTENTS]) assert.ok(!strict.includes(flag), `izin ${flag} harus dicabut`);
  const loose = await rights(await lockPdf(pdf, { password: "x", ...allowed }, qpdf), "x");
  for (const flag of [PRINT, COPY, MODIFY_CONTENTS]) assert.ok(loose === null || loose.includes(flag), `izin ${flag} harus ada`);
  const restricted = await qpdf(pdf, ["--encrypt", "", "pemilik", "256", "--print=none", "--"]);
  assert.equal(await rights(await unlockPdf(restricted, "", qpdf)), null);
  // Locking a PDF that already carries restrictions replaces them
  assert.deepEqual((await read(await lockPdf(restricted, { password: "y", ...allowed }, qpdf), "y")).map((p) => p.text), ["Halaman 1"]);
  await rejects(unlockPdf(new TextEncoder().encode("%PDF-1.7\nrusak"), "", qpdf), /rusak/);
});

test("optimasi web: terurut untuk dibaca sebagian, isi sama", async () => {
  const pdf = await sample(12);
  assert.equal(isForWeb(pdf), false);
  const web = await forWeb(pdf, qpdf);
  assert.equal(isForWeb(web), true);
  assert.deepEqual(await texts(web), await texts(pdf));
  const edited = new Uint8Array(web.length + 10);
  edited.set(web);
  assert.equal(isForWeb(edited), false, "file yang ditambahi setelahnya tidak lagi terurut");
});

/** A one-page letterhead: its text is 20 points from the left and top. */
async function letterhead(size, label, rotate = 0) {
  const doc = await PDFDocument.create();
  for (const text of [label].flat()) {
    const page = doc.addPage(size);
    page.drawText(text, { x: 20, y: size[1] - 40, size: 20 });
    if (rotate) page.setRotation(degrees(rotate));
  }
  return doc.save();
}

test("tumpuk: halaman, pengulangan, dan urutan lapisan", async () => {
  const base = await sample(4);
  const two = await letterhead([595, 842], ["KOP A", "KOP B"]);
  const words = async (o) => (await texts(await overlayPdf(base, two, { layer: "atas", pages: [0, 1, 2, 3], then: "berhenti", ...o }, qpdf))).map((t) => t.replace(/Halaman /, ""));
  assert.deepEqual(await words({}), ["1 KOP A", "2 KOP B", "3", "4"]);
  assert.deepEqual(await words({ then: "terakhir" }), ["1 KOP A", "2 KOP B", "3 KOP B", "4 KOP B"]);
  assert.deepEqual(await words({ then: "ulang" }), ["1 KOP A", "2 KOP B", "3 KOP A", "4 KOP B"]);
  assert.deepEqual(await words({ pages: [1, 3], then: "ulang" }), ["1", "2 KOP A", "3", "4 KOP B"]);
  assert.deepEqual(await words({ layer: "bawah", pages: [0] }), ["KOP A 1", "2", "3", "4"], "di bawah berarti digambar lebih dulu");
  for (const then of ["berhenti", "terakhir", "ulang"]) {
    const shown = (await words({ then })).map((t) => (t.includes("KOP") ? "AB".indexOf(t.at(-1)) : null));
    assert.deepEqual([0, 1, 2, 3].map((n) => overlayPage(n, 2, then)), shown, `pratinjau beda dengan hasil (${then})`);
  }
  await rejects(overlayPdf(base, two, { layer: "atas", pages: [], then: "ulang" }, qpdf), /minimal satu/);
});

test("tumpuk: ukuran dan arah kertas berbeda tetap muat, di tengah, dan tegak", async () => {
  const kop = await letterhead([600, 800], "KOP");
  for (const [size, rotate] of [[[600, 800], 0], [[800, 600], 0], [[800, 600], 90], [[300, 400], 180], [[1000, 1000], 270]]) {
    const [p] = await read(await overlayPdf(await sample(1, { size, rotate }), kop, { layer: "atas", pages: [0], then: "berhenti" }, qpdf));
    const t = p.items.find((i) => i.str === "KOP");
    const scale = overlayScale(p, { w: 600, h: 800 });
    const want = [(p.w - 600 * scale) / 2 + 20 * scale, (p.h - 800 * scale) / 2 + 40 * scale];
    assert.ok(t.upright && Math.abs(t.x - want[0]) < 1 && Math.abs(t.y - want[1]) < 1, `${size} diputar ${rotate}: ${t.x},${t.y} seharusnya ${want}`);
  }
});

const stamp = { mark: { text: "DRAFT", font: "helvetica", color: "#ff0000" }, width: 0.6, angle: 45, place: "tengah-tengah", opacity: 0.3, layer: "atas", pages: [0] };

/** Where the text of a page sits: centre of its capitals and its angle, as the reader sees it. */
async function marks(bytes, page, text) {
  const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0, standardFontDataUrl: fonts }).promise;
  const p = await doc.getPage(page + 1);
  const v = p.getViewport({ scale: 1 });
  return (await p.getTextContent()).items
    .filter((t) => t.str === text)
    .map((t) => {
      const m = pdfjs.Util.transform(v.transform, t.transform);
      const size = Math.hypot(m[0], m[1]);
      const [ux, uy] = [m[0] / size, m[1] / size];
      const [w, h] = [t.width, size * 0.72];
      return { x: m[4] + (ux * w) / 2 + (uy * h) / 2, y: m[5] + (uy * w) / 2 - (ux * h) / 2, w, h, angle: Math.round((Math.atan2(-uy, ux) * 180) / Math.PI), page: v };
    });
}

test("tanda air: di tengah, miring sesuai pilihan, juga di halaman yang diputar", async () => {
  for (const rotate of [0, 90, 180, 270]) {
    for (const layer of ["atas", "bawah"]) {
      const out = await addWatermark(await sample(2, { rotate }), { ...stamp, layer });
      const [m, ...more] = await marks(out, 0, "DRAFT");
      assert.equal(more.length, 0);
      assert.equal(m.angle, 45, `miring ${m.angle} pada rotasi ${rotate}`);
      assert.ok(Math.abs(m.x - m.page.width / 2) < 1 && Math.abs(m.y - m.page.height / 2) < 1, `tidak di tengah pada rotasi ${rotate}: ${m.x},${m.y}`);
      assert.ok(Math.abs(m.w - m.page.width * 0.6) < 1, "lebar tidak sesuai");
      assert.equal((await marks(out, 1, "DRAFT")).length, 0, "halaman lain ikut diberi");
    }
  }
});

test("tanda air: letak di hasil sama dengan pratinjau, dan tidak keluar kertas", async () => {
  const spots = ["atas", "tengah", "bawah"].flatMap((r) => ["kiri", "tengah", "kanan"].map((c) => `${r}-${c}`));
  for (const place of [...spots, "penuh"]) {
    for (const [width, angle] of [[0.3, 0], [1, 90], [0.9, 30]]) {
      const got = await marks(await addWatermark(await sample(1), { ...stamp, width: place === "penuh" ? 0.25 : width, angle, place }), 0, "DRAFT");
      const plan = placeMark({ w: 595, h: 842 }, got[0].h / got[0].w, { width: place === "penuh" ? 0.25 : width, angle, place });
      // pdf.js leaves out text that starts outside the paper, so repeats cut off by the edge may be missing
      if (place !== "penuh") assert.equal(got.length, 1);
      const near = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(842 - a.y - b.y) < 1;
      for (const m of got) assert.ok(plan.at.some((spot) => near(m, spot)), `${place} ${angle}°`);
      if (place === "penuh") {
        const whole = plan.at.filter((s) => s.x > plan.w / 2 && s.x < 595 - plan.w / 2 && s.y > plan.w / 2 && s.y < 842 - plan.w / 2);
        assert.ok(whole.length > 8 && whole.every((s) => got.some((m) => near(m, s))), "tanda air penuh tidak lengkap");
      }
      else {
        const r = (angle * Math.PI) / 180;
        const [bw, bh] = [got[0].w * Math.cos(r) + got[0].h * Math.sin(r), got[0].w * Math.sin(r) + got[0].h * Math.cos(r)];
        assert.ok(got[0].x - bw / 2 > 5 && got[0].x + bw / 2 < 590 && got[0].y - bh / 2 > 5 && got[0].y + bh / 2 < 837, `${place} ${angle}° keluar kertas`);
      }
    }
  }
});

test("tanda air: transparan, urutan lapisan, gambar, dan isian yang salah", async () => {
  const order = async (o) => (await texts(await addWatermark(await sample(1), { ...stamp, ...o })))[0];
  assert.equal(await order({}), "Halaman 1 DRAFT");
  assert.equal(await order({ layer: "bawah" }), "DRAFT Halaman 1");
  const plain = Buffer.from(await qpdf(await addWatermark(await sample(1), stamp), ["--qdf", "--object-streams=disable"])).toString("latin1");
  assert.match(plain, /\/ca 0?\.3/);
  const logo = new Uint8Array(await sharp({ create: { width: 200, height: 100, channels: 4, background: { r: 0, g: 90, b: 200, alpha: 0.5 } } }).png().toBuffer());
  const pictured = await addWatermark(await sample(3), { ...stamp, mark: { image: { name: "logo", kind: "png", bytes: logo } }, angle: 0, width: 0.5, place: "bawah-kanan", pages: [0, 2] });
  const { images } = await findImages(pictured);
  assert.deepEqual(images.map((i) => [i.page, i.w, i.h]), [[0, 200, 100]], "satu gambar dipakai bersama");
  const page = await (await pdfjs.getDocument({ data: pictured.slice(), verbosity: 0 }).promise).getPage(3);
  const ops = await page.getOperatorList();
  const box = ops.argsArray.filter((_, i) => ops.fnArray[i] === pdfjs.OPS.transform).map((m) => Array.from(m, Math.round));
  assert.ok(box.some((m) => m[0] === 298 && m[3] === 149 && m[4] === 274 && m[5] === 24), JSON.stringify(box));
  await rejects(addWatermark(await sample(1), { ...stamp, mark: { ...stamp.mark, text: "  " } }), /Tulis dulu/);
  await rejects(addWatermark(await sample(1), { ...stamp, mark: { ...stamp.mark, text: "秘密" } }), /tidak didukung/);
  await rejects(addWatermark(await sample(1), { ...stamp, pages: [] }), /minimal satu/);
});

test("halaman yang berbagi satu daftar isi tidak saling ketularan", async () => {
  const doc = await PDFDocument.create();
  const [a, b] = [doc.addPage([300, 300]), doc.addPage([300, 300])];
  const shared = doc.context.register(doc.context.obj([doc.context.register(doc.context.stream("0 0 10 10 re f"))]));
  for (const p of [a, b]) p.node.set(PDFName.of("Contents"), shared);
  const pdf = await doc.save();
  assert.deepEqual(await texts(await addWatermark(pdf, { ...stamp, pages: [1] })), ["", "DRAFT"]);
  assert.deepEqual(await texts(await addPageNumbers(pdf, { pattern: "{n}", style: "1", vertical: "bawah", horizontal: "tengah", font: "times", size: 12, margin: 10, from: 0, to: 1, start: 1 })), ["1", "2"]);
});

test("ambil gambar: foto asli utuh, tanpa kembaran, jenis lain ikut", async () => {
  const doc = await PDFDocument.create();
  const jpg = new Uint8Array(await photo(640, 480, { orientation: 6 }));
  const clean = new Uint8Array(await sharp(jpg).jpeg().toBuffer());
  const png = new Uint8Array(await sharp({ create: { width: 120, height: 80, channels: 4, background: { r: 200, g: 0, b: 0, alpha: 0.4 } } }).png().toBuffer());
  const [one, two] = [doc.addPage([400, 400]), doc.addPage([400, 400])];
  one.drawImage(await doc.embedJpg(clean), { x: 0, y: 0, width: 200, height: 150 });
  two.drawImage(await doc.embedPng(png), { x: 0, y: 0, width: 60, height: 40 });
  two.drawImage(await doc.embedJpg(clean), { x: 0, y: 200, width: 200, height: 150 }); // stored a second time
  two.drawImage(await doc.embedJpg(jpg), { x: 200, y: 200, width: 200, height: 150 });
  // Inside a group, as Illustrator and Word write logos
  const inner = await PDFDocument.create();
  inner.addPage([100, 100]).drawImage(await inner.embedJpg(await photo(50, 60)), { x: 0, y: 0, width: 50, height: 60 });
  const [group] = await doc.embedPdf(await inner.save());
  one.drawPage(group, { x: 200, y: 200 });
  const { images, sheets } = await findImages(await doc.save());
  assert.deepEqual(images.map((i) => [i.page, i.w, i.h, i.jpeg ? "jpg" : "lembar"]), [[0, 640, 480, "jpg"], [0, 50, 60, "jpg"], [1, 120, 80, "lembar"], [1, 640, 480, "jpg"]]);
  assert.deepEqual(Buffer.from(images[0].jpeg), Buffer.from(clean), "foto harus sama persis dengan aslinya");
  assert.equal(exifOrientation(images[3].jpeg), 1, "catatan putar foto harus dibuang: PDF juga mengabaikannya");
  assert.deepEqual((await read(sheets)).map((p) => [p.w, p.h]), [[120, 80]], "transparansi bukan gambar tersendiri");
  assert.deepEqual(await findImages(await sample(2)), { images: [], sheets: null });
});

test("ambil gambar: ikon sewarna dengan bentuk berbeda tidak dianggap kembar", async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([200, 200]);
  for (const shape of ['<circle cx="32" cy="32" r="20"/>', '<rect x="10" y="10" width="40" height="40"/>', '<circle cx="32" cy="32" r="20"/>']) {
    const png = await sharp(Buffer.from(`<svg width="64" height="64">${shape}</svg>`)).png().toBuffer();
    page.drawImage(await doc.embedPng(png), { x: 0, y: 0, width: 64, height: 64 });
  }
  assert.equal((await findImages(await doc.save())).images.length, 2);
});

/** Small damage that browsers open without a word. */
const DAMAGE = {
  "posisi indeks salah": (s) => s.replace(/startxref\n\d+/, "startxref\n7"),
  "ujung terpotong": (s) => s.slice(0, s.lastIndexOf("startxref")),
  "sampah di belakang": (s) => s + "\n<html>".repeat(300),
  "indeks bergeser": (s) => s.replace(/\nendobj/g, "\r\nendobj"),
  "panjang isi salah": (s) => s.replace(/\/Length (\d+)/, (_, n) => `/Length ${Number(n) + 7}`),
  "endstream menempel": (s) => s.replace(/endstream\nendobj/g, "endstreamendobj"),
};
const damaged = (bytes, how) => Uint8Array.from(Buffer.from(DAMAGE[how](Buffer.from(bytes).toString("latin1")), "latin1"));

test("PDF cacat ringan: tetap bisa dikunci, dioptimalkan, dan ditumpuk, isinya utuh", async () => {
  const doc = await PDFDocument.load(await sample(3));
  const good = await doc.save({ useObjectStreams: false });
  const texts = async (bytes, password) => (await read(bytes, password)).map((p) => p.text);
  const expected = await texts(good);
  for (const how of Object.keys(DAMAGE)) {
    const bad = damaged(good, how);
    assert.notDeepEqual(Buffer.from(bad), Buffer.from(good), how);
    await assert.rejects(qpdf(bad, []), undefined, `${how}: contoh ini harus ditolak qpdf, kalau tidak tesnya tidak menguji apa-apa`);
    assert.deepEqual(await texts(await forWeb(bad, qpdf)), expected, how);
    const locked = await lockPdf(bad, { password: "Kopi 1", print: true, copy: true, modify: true }, qpdf);
    await assert.rejects(read(locked), { name: "PasswordException" }, how);
    assert.deepEqual(await texts(locked, "Kopi 1"), expected, how);
    const laid = { layer: "atas", pages: [0, 1, 2], then: "terakhir" };
    assert.equal((await read(await overlayPdf(bad, good, laid, qpdf))).length, 3, how);
    assert.equal((await read(await overlayPdf(good, bad, laid, qpdf))).length, 3, how);
  }
  await assert.rejects(forWeb(good.slice(0, 200), qpdf), { name: "ToolError", code: "broken" });
  // A page that can't be read must not just disappear
  const s = Buffer.from(good).toString("latin1");
  const at = s.lastIndexOf(" 0 obj", s.indexOf("/Type /Page\n"));
  await assert.rejects(forWeb(Uint8Array.from(Buffer.from(`${s.slice(0, at)}#####${s.slice(at + 5)}`, "latin1")), qpdf), /halaman yang tidak bisa dibaca/);
});

test("PDF terkunci yang cacat ringan: terbuka dengan sandinya, sandi salah tetap ditolak", async () => {
  for (const how of ["posisi indeks salah", "sampah di belakang"]) {
    const bad = damaged(await lockPdf(await sample(2), { password: "Kopi 1é", print: false, copy: true, modify: true }, qpdf), how);
    const free = await read(await unlockPdf(bad, "Kopi 1é", qpdf));
    assert.equal(free.length, 2, how);
    await assert.rejects(unlockPdf(bad, "kopi 1é", qpdf), /Sandinya salah/, how);
  }
});

test("ukuran cetak ditulis ke JPG dan PNG", async () => {
  const jpeg = new Uint8Array(await sharp({ create: { width: 30, height: 20, channels: 3, background: "#fff" } }).jpeg().toBuffer());
  const png = new Uint8Array(await sharp({ create: { width: 30, height: 20, channels: 3, background: "#fff" } }).png().toBuffer());
  for (const file of [jpeg, png, withDensity(png, 72)]) {
    const meta = await sharp(withDensity(file, 300)).metadata();
    assert.deepEqual([meta.width, meta.height, Math.round(meta.density)], [30, 20, 300], meta.format);
    await sharp(withDensity(file, 300), { failOn: "warning" }).raw().toBuffer();
  }
});

void rgb;
