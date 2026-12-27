// Lets plain Node run the app's TypeScript modules in tests: "@/..." paths, imports without an
// extension, and type stripping. Usage: node --import ./scripts/ts-loader.mjs <script>
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");
const isFile = (p) => existsSync(p) && statSync(p).isFile();
const find = (base) => [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find(isFile);

registerHooks({
  resolve(specifier, context, next) {
    let base = null;
    if (specifier.startsWith("@/")) base = join(src, specifier.slice(2));
    else if (/^\.\.?\//.test(specifier) && context.parentURL?.startsWith("file:")) base = fileURLToPath(new URL(specifier, context.parentURL));
    const file = base && find(base);
    return file ? { url: pathToFileURL(file).href, shortCircuit: true } : next(specifier, context);
  },
  load(url, context, next) {
    return next(url, /\.tsx?$/.test(url) ? { ...context, format: "module-typescript" } : context);
  },
});
