import { supabaseAdmin } from "@/lib/supabase/admin";
import { validateMagicBytes } from "@/lib/storage/validator";
import { sanitizeFilename } from "@/lib/utils";
import { MAX_UPLOAD_BYTES } from "@/lib/limits";

/**
 * Direct uploads: the browser sends the file straight to Supabase Storage through a signed URL,
 * because a Vercel function accepts at most 4.5 MB of request body. The server only prepares the
 * upload and afterwards checks what was really stored.
 */

export const UPLOAD_EXTS = new Set(["docx", "pdf", "xlsx", "pptx", "jpg", "jpeg", "png", "heic", "zip"]);

export interface UploadRequest {
  fileName: string;
  fileSize: number;
  ext: string;
  mime: string;
}

/** Reads and checks what the browser says it is about to upload. */
export function parseUploadRequest(body: Record<string, unknown>, fallbackName = "dokumen"): UploadRequest | { error: string } {
  const fileName = sanitizeFilename(typeof body.fileName === "string" && body.fileName ? body.fileName : fallbackName);
  const fileSize = Number(body.fileSize);
  const ext = String(body.ext || fileName.split(".").pop() || "").toLowerCase();
  const mime = typeof body.mime === "string" && body.mime ? body.mime.slice(0, 200) : "application/octet-stream";

  if (!UPLOAD_EXTS.has(ext)) {
    return { error: `Tipe file .${ext} tidak didukung. Tipe yang didukung: DOCX, PDF, PPTX, XLSX, JPG, PNG, HEIC, ZIP.` };
  }
  if (!Number.isSafeInteger(fileSize) || fileSize <= 0) {
    return { error: "Ukuran file tidak valid." };
  }
  if (fileSize > MAX_UPLOAD_BYTES) {
    return { error: "Ukuran file melebihi batas 50 MB." };
  }
  return { fileName, fileSize, ext, mime };
}

/** A URL the browser can upload one file to, valid for two hours. */
export async function signedUploadUrl(storageKey: string): Promise<string> {
  const { data, error } = await supabaseAdmin.storage.from("uploads").createSignedUploadUrl(storageKey);
  if (error || !data) throw new Error(`Gagal membuat signed URL: ${error?.message}`);
  return data.signedUrl;
}

/**
 * Checks a file the browser uploaded directly: that it arrived, its real size (the only size the
 * server trusts), and that its content matches its extension.
 */
export async function inspectUpload(storageKey: string, ext: string): Promise<{ size: number } | { error: string }> {
  const { data: stored, error } = await supabaseAdmin.storage.from("uploads").download(storageKey);
  if (error || !stored) return { error: "File belum sampai di penyimpanan. Coba unggah lagi." };
  if (stored.size === 0) return { error: "File kosong (0 byte)." };
  if (stored.size > MAX_UPLOAD_BYTES) return { error: "Ukuran file melebihi batas 50 MB." };

  const validation = validateMagicBytes(new Uint8Array(await stored.slice(0, 64).arrayBuffer()), ext);
  if (!validation.valid) return { error: validation.reason || "File tidak valid." };
  return { size: stored.size };
}

export async function removeUpload(storageKey: string) {
  await supabaseAdmin.storage
    .from("uploads")
    .remove([storageKey])
    .catch(() => {});
}
