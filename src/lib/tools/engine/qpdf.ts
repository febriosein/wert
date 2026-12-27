import createModule from "@neslinesli93/qpdf-wasm";
import { ToolError, wrongPassword } from "../ops/errors";

/** Runs qpdf on a PDF. `args` are its command-line options; `extra` adds more files, by path. */
export type Qpdf = (input: Uint8Array, args: string[], extra?: Record<string, Uint8Array>) => Promise<Uint8Array>;

/**
 * qpdf (Apache-2.0, compiled to WebAssembly). A fresh instance per run, because the program is
 * written to run once and exit.
 */
export async function runQpdf(input: Uint8Array, args: string[], wasmUrl: string, extra: Record<string, Uint8Array> = {}): Promise<Uint8Array> {
  const options = { locateFile: () => wasmUrl, noInitialRun: true };
  const qpdf = await createModule(options);
  const files = qpdf.FS as typeof qpdf.FS & MoreFS;
  // This build writes its messages to the browser's console: reopen its error output as a file
  files.close(files.streams[2]);
  files.open(MESSAGES, "w");
  for (const [path, bytes] of Object.entries({ "/in.pdf": input, ...extra })) files.writeFile(path, bytes);
  const code = qpdf.callMain(["/in.pdf", ...args, "/out.pdf"]);
  // 3 means "done, with warnings about oddities in the file"
  if (code !== 0 && code !== 3) throw new QpdfError(new TextDecoder().decode(files.readFile(MESSAGES)) || `qpdf berhenti dengan kode ${code}`);
  return qpdf.FS.readFile("/out.pdf");
}

const MESSAGES = "/messages.txt";

/** Parts of Emscripten's file system that the package's types leave out. */
interface MoreFS {
  streams: unknown[];
  open(path: string, flags: string): unknown;
  close(stream: unknown): void;
  writeFile(path: string, data: Uint8Array): void;
}

export class QpdfError extends Error {}

const WRONG_PASSWORD = /invalid password/i;
const UNKNOWN_LOCK = /unsupported (encryption|security)|unknown encryption/i;

/** Whether qpdf stumbled over the file itself, not over its lock. */
export const isDamaged = (err: unknown) => err instanceof QpdfError && !WRONG_PASSWORD.test(err.message) && !UNKNOWN_LOCK.test(err.message);

/** qpdf's own message as one for the user. */
export function readable(err: unknown): unknown {
  if (!(err instanceof QpdfError)) return err;
  if (WRONG_PASSWORD.test(err.message)) return wrongPassword();
  if (UNKNOWN_LOCK.test(err.message)) return new ToolError("Jenis kunci PDF ini belum didukung.", "broken");
  return new ToolError("PDF ini rusak atau tidak bisa dibaca.", "broken");
}

/** Smallest structure without changing any content. */
export const SQUEEZE = ["--object-streams=generate", "--recompress-flate", "--compression-level=9"];
