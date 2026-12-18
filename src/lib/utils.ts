import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format bytes to human readable string (KB, MB, GB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Format remaining time until expiration
 */
export function formatCountdown(expiresAt?: string | Date | null): {
  text: string;
  isUrgent: boolean;
  isWarning: boolean;
  isExpired: boolean;
} {
  if (!expiresAt) {
    return {
      text: "Tidak pernah dihapus",
      isUrgent: false,
      isWarning: false,
      isExpired: false,
    };
  }

  const expDate = new Date(expiresAt);
  const now = new Date();
  const diffMs = expDate.getTime() - now.getTime();

  if (diffMs <= 0) {
    return {
      text: "Kedaluwarsa",
      isUrgent: true,
      isWarning: true,
      isExpired: true,
    };
  }

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  let text = "";
  if (hours > 0) {
    text = `Dihapus dalam ${hours} j ${minutes} m`;
  } else {
    text = `Dihapus dalam ${minutes} m`;
  }

  return {
    text,
    isUrgent: hours < 1,      // < 1 hour (red)
    isWarning: hours < 6,     // < 6 hours (yellow)
    isExpired: false,
  };
}

const MAX_NAME_LENGTH = 150;

/**
 * A file's display name as the user wrote it: spaces, brackets and every language stay. Only
 * what could do harm goes: control characters and invisible direction marks (which can make
 * "tugas‮fdp.exe" read as a PDF), path separators and the characters Windows forbids in file
 * names, so a downloaded copy saves cleanly. Storage keys never use this name.
 */
export function sanitizeFilename(filename: string, fallback = "dokumen"): string {
  const cleaned = filename
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/ (\.[^. ]+)$/, "$1") // "rapat tim .pptx" → "rapat tim.pptx"
    .trim()
    .replace(/^\.+/, "");
  if (!cleaned) return fallback;
  if (cleaned.length <= MAX_NAME_LENGTH) return cleaned;
  // Shorten without losing the extension
  const dot = cleaned.lastIndexOf(".");
  const ext = dot > 0 && cleaned.length - dot <= 10 ? cleaned.slice(dot) : "";
  return cleaned.slice(0, MAX_NAME_LENGTH - ext.length).trimEnd() + ext;
}

/**
 * Content-Disposition that never throws: header values must be Latin-1, so a name such as
 * "Laporan – Bab 2.pdf" or one with an emoji would make the response fail. The plain filename
 * gets a safe ASCII copy; filename* carries the real UTF-8 name, which browsers use.
 */
export function contentDisposition(type: "inline" | "attachment", name: string) {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `${type}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/**
 * Generate a random 12-char recovery code: WERT-XXXX-XXXX
 */
export function generateRecoveryCode(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // Base32 without ambiguous 0/O, 1/I
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += chars[Math.floor(Math.random() * chars.length)];
    part2 += chars[Math.floor(Math.random() * chars.length)];
  }
  return `WERT-${part1}-${part2}`;
}

/**
 * Map extension to broad kind
 */
export function getFileKind(ext: string): "document" | "image" | "archive" {
  const cleanExt = ext.toLowerCase().replace(".", "");
  if (["jpg", "jpeg", "png", "heic", "webp"].includes(cleanExt)) {
    return "image";
  }
  if (["zip", "rar", "7z", "tar", "gz"].includes(cleanExt)) {
    return "archive";
  }
  return "document";
}
