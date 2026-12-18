import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  FileArchive,
  File as FileIcon,
  Link2,
  type LucideIcon,
} from "lucide-react";
import { getLinkPlatformInfo } from "@/lib/links";

export type FileKindKey = "pdf" | "doc" | "image" | "sheet" | "slide" | "archive" | "other" | "link";

export interface FileItem {
  id: string;
  display_name: string;
  ext: string;
  size_bytes: number;
  status: "uploading" | "ready" | "processing" | "failed";
  pdf_key?: string | null;
  docx_key?: string | null;
  expires_at?: string | null;
  created_at: string;
  kind?: "document" | "image" | "archive" | "link";
  url?: string | null;
  storage_key?: string | null;
}

/** Extensions accepted by the upload API (keep in sync with /api/files). */
export const UPLOAD_EXTS = ["pdf", "docx", "xlsx", "pptx", "jpg", "jpeg", "png", "heic", "zip"];
export const UPLOAD_ACCEPT = UPLOAD_EXTS.map((e) => `.${e}`).join(",");
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export interface FileLike {
  ext?: string | null;
  url?: string | null;
  storage_key?: string | null;
}

export interface FileTypeInfo {
  key: FileKindKey;
  /** Short label shown in badges, e.g. "PDF", "Word". */
  label: string;
  Icon: LucideIcon;
  /** Tailwind classes: solid accent, subtle background, readable text. */
  solid: string;
  subtle: string;
  text: string;
}

const STYLES: Record<FileKindKey, Omit<FileTypeInfo, "label" | "key">> = {
  pdf: { Icon: FileText, solid: "bg-ft-pdf", subtle: "bg-ft-pdf-subtle", text: "text-ft-pdf-text" },
  doc: { Icon: FileText, solid: "bg-ft-doc", subtle: "bg-ft-doc-subtle", text: "text-ft-doc-text" },
  image: { Icon: ImageIcon, solid: "bg-ft-image", subtle: "bg-ft-image-subtle", text: "text-ft-image-text" },
  sheet: { Icon: FileSpreadsheet, solid: "bg-ft-sheet", subtle: "bg-ft-sheet-subtle", text: "text-ft-sheet-text" },
  slide: { Icon: Presentation, solid: "bg-ft-slide", subtle: "bg-ft-slide-subtle", text: "text-ft-slide-text" },
  archive: { Icon: FileArchive, solid: "bg-ft-other", subtle: "bg-ft-other-subtle", text: "text-ft-other-text" },
  other: { Icon: FileIcon, solid: "bg-ft-other", subtle: "bg-ft-other-subtle", text: "text-ft-other-text" },
  link: { Icon: Link2, solid: "bg-ft-link", subtle: "bg-ft-link-subtle", text: "text-ft-link-text" },
};

export const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp", "gif", "heic"];

export function cleanExt(ext?: string | null) {
  return (ext || "").toLowerCase().replace(/^\./, "");
}

export function isLinkItem(file: FileLike) {
  return cleanExt(file.ext) === "link" || Boolean(file.url) || Boolean(file.storage_key?.startsWith("link:"));
}

export function linkUrlOf(file: FileLike) {
  return file.url || (file.storage_key?.startsWith("link:") ? file.storage_key.slice(5) : "");
}

export function isImageExt(ext?: string | null) {
  return IMAGE_EXTS.includes(cleanExt(ext));
}

export function kindOf(file: FileLike): FileKindKey {
  if (isLinkItem(file)) return "link";
  const e = cleanExt(file.ext);
  if (e === "pdf") return "pdf";
  if (["docx", "doc", "odt", "rtf", "txt"].includes(e)) return "doc";
  if (IMAGE_EXTS.includes(e)) return "image";
  if (["xlsx", "xls", "csv", "ods"].includes(e)) return "sheet";
  if (["pptx", "ppt", "odp"].includes(e)) return "slide";
  if (["zip", "rar", "7z", "tar", "gz"].includes(e)) return "archive";
  return "other";
}

const LABELS: Record<FileKindKey, string> = {
  pdf: "PDF",
  doc: "Word",
  image: "Foto",
  sheet: "Excel",
  slide: "PPT",
  archive: "ZIP",
  other: "File",
  link: "Tautan",
};

export function fileTypeInfo(file: FileLike): FileTypeInfo {
  const key = kindOf(file);
  let label = LABELS[key];
  if (key === "link") {
    const info = getLinkPlatformInfo(linkUrlOf(file));
    label = info.platform === "web" ? "Tautan" : info.label;
  } else if (key === "other" && file.ext) {
    label = cleanExt(file.ext).toUpperCase();
  }
  return { key, label, ...STYLES[key] };
}

/** Coarse, calm expiry description (no seconds ticker). */
export function expiryInfo(expiresAt?: string | null): {
  label: string;
  short: string;
  tone: "none" | "calm" | "soon" | "urgent";
} {
  if (!expiresAt) return { label: "Disimpan sampai kamu hapus", short: "Tanpa batas", tone: "none" };
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return { label: "Sedang dihapus", short: "Habis", tone: "urgent" };
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  if (hours >= 1) {
    return {
      label: `Terhapus otomatis ${hours} jam lagi`,
      short: `${hours} jam lagi`,
      tone: hours < 6 ? "soon" : "calm",
    };
  }
  const m = Math.max(1, minutes);
  return { label: `Terhapus otomatis ${m} menit lagi`, short: `${m} mnt lagi`, tone: "urgent" };
}
