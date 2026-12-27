import type { PDFDocumentProxy } from "pdfjs-dist";
import { openPdfjs } from "@/lib/pdfjs";
import { ToolError } from "./ops/errors";
import { runJob } from "./run";

/** One of the user's own files on their wert page, when a tool was opened from there. */
export interface Origin {
  id: string;
  name: string;
}

export interface PickedFile {
  file: File;
  origin?: Origin;
}

export interface PdfSource {
  id: string;
  /** File name without extension. */
  name: string;
  size: number;
  bytes: Uint8Array;
  /** For drawing pages. */
  doc: PDFDocumentProxy;
  pageCount: number;
  origin?: Origin;
}

export const baseName = (name: string) => name.replace(/\.[^.]{1,5}$/, "") || "dokumen";

/** Reads a picked PDF; a photo becomes a one-page PDF, for combining. */
export async function loadPdfSource({ file, origin }: PickedFile): Promise<PdfSource> {
  let bytes = new Uint8Array(await file.arrayBuffer());
  const name = baseName(file.name);
  if (!String.fromCharCode(...bytes.subarray(0, 1024)).includes("%PDF-")) {
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|heic|webp|gif|bmp)$/i.test(file.name)) {
      throw new ToolError(`"${file.name}" bukan PDF.`, "broken");
    }
    const photo = await runJob("readPhoto", { bytes, name });
    const [pdf] = await runJob("photos", {
      photos: [photo],
      options: { paper: "a4", orientation: "otomatis", margin: 0, combine: true },
      compact: true,
      baseName: name,
    });
    bytes = new Uint8Array(pdf.bytes);
  }
  let doc: PDFDocumentProxy;
  try {
    doc = await openPdfjs(bytes.slice());
  } catch (err) {
    if ((err as Error)?.name === "PasswordException") {
      throw new ToolError(`"${file.name}" dikunci dengan sandi. Buka kuncinya dulu, lalu coba lagi.`, "locked");
    }
    throw new ToolError(`"${file.name}" rusak atau tidak bisa dibaca.`, "broken");
  }
  return { id: crypto.randomUUID(), name, size: file.size, bytes, doc, pageCount: doc.numPages, origin };
}

/** Downloads one of the user's own files so a tool can work on it. */
export async function fetchMyFile(id: string, name: string): Promise<File> {
  const res = await fetch(`/api/files/${id}/preview`, { credentials: "same-origin" });
  if (!res.ok) throw new ToolError(res.status === 401 ? "Sesimu sudah berakhir. Buka lagi halamanmu, lalu coba lagi." : `"${name}" tidak bisa diambil dari halamanmu.`);
  const blob = await res.blob();
  return new File([blob], name, { type: blob.type });
}

let handedOver: PickedFile[] = [];

/** Passes files to the next tool without saving them anywhere. */
export function handOver(files: PickedFile[]) {
  handedOver = files;
}

export const peekHandedOver = () => handedOver;
