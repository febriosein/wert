import { readable, type Qpdf } from "../engine/qpdf";
import { ToolError } from "./errors";

export interface LockOptions {
  /** Asked for when the PDF is opened. */
  password: string;
  /** What readers allow after that. Most apps follow these, but only the password really protects. */
  print: boolean;
  copy: boolean;
  modify: boolean;
}

/** AES-256 takes at most this many bytes of password. */
const MAX_PASSWORD = 127;

/**
 * Locks a PDF with AES-256. The second ("owner") password PDF asks for is random and thrown away:
 * whoever knows the opening password can lift everything with the unlock tool.
 */
export async function lockPdf(bytes: Uint8Array, o: LockOptions, qpdf: Qpdf): Promise<Uint8Array> {
  if (!o.password) throw new ToolError("Isi sandinya dulu.");
  if (new TextEncoder().encode(o.password).length > MAX_PASSWORD) throw new ToolError("Sandinya terlalu panjang. Maksimal 127 huruf.");
  const owner = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
  const args = [
    "--encrypt",
    `--user-password=${o.password}`,
    `--owner-password=${owner}`,
    "--bits=256",
    `--print=${o.print ? "full" : "none"}`,
    `--extract=${o.copy ? "y" : "n"}`,
    `--modify=${o.modify ? "all" : "none"}`,
    "--",
  ];
  return qpdf(bytes, args).catch((err) => {
    throw readable(err);
  });
}

/** Removes the lock with the password the user knows. Leave it out for PDFs that only carry restrictions. */
export async function unlockPdf(bytes: Uint8Array, password: string, qpdf: Qpdf): Promise<Uint8Array> {
  return qpdf(bytes, [`--password=${password}`, "--decrypt"]).catch((err) => {
    throw readable(err);
  });
}
