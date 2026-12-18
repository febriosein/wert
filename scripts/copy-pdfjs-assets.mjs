// Copies the files pdf.js loads at runtime (worker, standard fonts, CMaps, WASM decoders,
// ICC profiles) from node_modules/pdfjs-dist into public/pdfjs, so they are served from this
// site and always match the installed pdfjs-dist version. Runs on every `npm install`
// (postinstall) and before dev/build. public/pdfjs is generated: it is git-ignored.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "pdfjs-dist");
const out = join(root, "public", "pdfjs");

if (!existsSync(src)) {
  console.warn("[pdfjs] pdfjs-dist is not installed; skipping asset copy.");
  process.exit(0);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(src, "build", "pdf.worker.min.mjs"), join(out, "pdf.worker.min.mjs"));
for (const dir of ["standard_fonts", "cmaps", "wasm", "iccs"]) {
  if (existsSync(join(src, dir))) cpSync(join(src, dir), join(out, dir), { recursive: true });
}
cpSync(join(src, "LICENSE"), join(out, "LICENSE"));
console.log("[pdfjs] assets copied to public/pdfjs");
