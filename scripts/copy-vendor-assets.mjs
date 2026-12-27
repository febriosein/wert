// Copies the engine files the browser loads at runtime from node_modules into public/vendor, so
// they are served from this site (never a CDN) and always match the installed package:
//   pdfjs-<version>/  worker, standard fonts, CMaps, WASM decoders and ICC profiles. The legacy
//                     build: the modern one needs JavaScript features only very recent browsers
//                     have, and photocopy-shop computers are often a year or more behind.
//   qpdf-<version>/   qpdf.wasm (compression, passwords, web optimisation)
// The version is in the path, so these files can be cached forever (next.config.ts). Runs on every
// `npm install` (postinstall) and before dev/build. public/vendor is generated and git-ignored.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vendor = join(root, "public", "vendor");

const packageDir = (name) => join(root, "node_modules", ...name.split("/"));
const versionOf = (name) => JSON.parse(readFileSync(join(packageDir(name), "package.json"), "utf8")).version;

rmSync(vendor, { recursive: true, force: true });
rmSync(join(root, "public", "pdfjs"), { recursive: true, force: true }); // former location

if (existsSync(packageDir("pdfjs-dist"))) {
  const src = packageDir("pdfjs-dist");
  const out = join(vendor, `pdfjs-${versionOf("pdfjs-dist")}`);
  mkdirSync(out, { recursive: true });
  cpSync(join(src, "legacy", "build", "pdf.worker.min.mjs"), join(out, "pdf.worker.min.mjs"));
  for (const dir of ["standard_fonts", "cmaps", "wasm", "iccs"]) {
    if (existsSync(join(src, dir))) cpSync(join(src, dir), join(out, dir), { recursive: true });
  }
  cpSync(join(src, "LICENSE"), join(out, "LICENSE"));
  console.log(`[vendor] ${out.slice(root.length + 1)}`);
}

if (existsSync(packageDir("@neslinesli93/qpdf-wasm"))) {
  const src = packageDir("@neslinesli93/qpdf-wasm");
  const out = join(vendor, `qpdf-${versionOf("@neslinesli93/qpdf-wasm")}`);
  mkdirSync(out, { recursive: true });
  cpSync(join(src, "dist", "qpdf.wasm"), join(out, "qpdf.wasm"));
  cpSync(join(src, "LICENSE"), join(out, "LICENSE"));
  console.log(`[vendor] ${out.slice(root.length + 1)}`);
}
