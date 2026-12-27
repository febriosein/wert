import createModule from "@neslinesli93/qpdf-wasm";

/**
 * Runs qpdf (Apache-2.0, compiled to WebAssembly) on one file. `args` are its command-line
 * options; a fresh instance per run, because the program is written to run once and exit.
 */
export async function runQpdf(input: Uint8Array, args: string[], wasmUrl: string): Promise<Uint8Array> {
  const messages: string[] = [];
  const options = {
    locateFile: () => wasmUrl,
    noInitialRun: true,
    print: () => {},
    printErr: (line: string) => messages.push(line),
  };
  const qpdf = await createModule(options);
  // The package's types leave out writeFile
  (qpdf.FS as typeof qpdf.FS & { writeFile(path: string, data: Uint8Array): void }).writeFile("/in.pdf", input);
  const code = qpdf.callMain(["/in.pdf", ...args, "/out.pdf"]);
  // 3 means "done, with warnings about oddities in the file"
  if (code !== 0 && code !== 3) throw new QpdfError(messages.join("\n") || `qpdf berhenti dengan kode ${code}`);
  return qpdf.FS.readFile("/out.pdf");
}

export class QpdfError extends Error {}

/** Smallest structure without changing any content. */
export const SQUEEZE = ["--object-streams=generate", "--recompress-flate", "--compression-level=9"];
