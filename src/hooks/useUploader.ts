"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { validateMagicBytes } from "@/lib/storage/validator";
import { MAX_UPLOAD_BYTES, UPLOAD_EXTS } from "@/lib/file-types";
import { formatBytes } from "@/lib/utils";

export interface UploadItem {
  id: string;
  file: File;
  name: string;
  size: number;
  progress: number;
  status: "validating" | "uploading" | "done" | "error";
  error?: string;
}

interface UploaderOptions {
  /** Upload through the phone QR token route instead of the signed-URL flow. */
  token?: string;
  /** Replace an existing file instead of adding a new one. */
  replaceFileId?: string;
  onUploaded?: (item: UploadItem) => void;
}

function extOf(name: string) {
  return name.split(".").pop()?.toLowerCase() || "";
}

/** Returns a human message when a file can't be uploaded, before any network call. */
export function preflightError(file: File): string | null {
  const ext = extOf(file.name);
  if (!UPLOAD_EXTS.includes(ext)) {
    if (ext === "doc") return "File .doc versi lama belum didukung. Simpan ulang sebagai .docx atau PDF.";
    if (ext === "ppt" || ext === "xls") return `File .${ext} versi lama belum didukung. Simpan ulang sebagai .${ext}x atau PDF.`;
    return `Format .${ext || "?"} belum didukung. Pakai PDF, Word, Excel, PowerPoint, foto, atau ZIP.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `Ukurannya ${formatBytes(file.size)}, lebih dari batas 50 MB. Kompres dulu lewat Alat PDF.`;
  }
  if (file.size === 0) return "File kosong (0 byte).";
  return null;
}

export function useUploader({ token, replaceFileId, onUploaded }: UploaderOptions = {}) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  const onUploadedRef = useRef(onUploaded);
  useEffect(() => {
    onUploadedRef.current = onUploaded;
  });

  const patch = useCallback((id: string, partial: Partial<UploadItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...partial } : i)));
  }, []);

  const run = useCallback(
    async (item: UploadItem) => {
      const controller = new AbortController();
      controllers.current.set(item.id, controller);
      const ext = extOf(item.file.name);

      const early = preflightError(item.file);
      if (early) {
        patch(item.id, { status: "error", error: early });
        return;
      }

      // Client-side magic bytes check (rejects renamed files early)
      try {
        const head = new Uint8Array(await item.file.slice(0, 64).arrayBuffer());
        const validation = validateMagicBytes(head, ext);
        if (!validation.valid) {
          patch(item.id, { status: "error", error: validation.reason || "Isi file tidak sesuai formatnya." });
          return;
        }
      } catch {
        // Older browsers without Blob.arrayBuffer: let the server validate.
      }

      patch(item.id, { status: "uploading", progress: 5 });

      try {
        if (replaceFileId || token) {
          // Form upload (replace, or phone QR route)
          const formData = new FormData();
          formData.append("file", item.file);
          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open(replaceFileId ? "PUT" : "POST", replaceFileId ? `/api/files/${replaceFileId}/replace` : `/api/u/${token}/upload`);
            xhr.upload.onprogress = (e) => {
              if (e.lengthComputable) patch(item.id, { progress: Math.round(5 + (e.loaded / e.total) * 90) });
            };
            xhr.onload = () => {
              let data: { error?: string } = {};
              try {
                data = JSON.parse(xhr.responseText || "{}");
              } catch {
                /* non-JSON */
              }
              if (xhr.status >= 200 && xhr.status < 300) resolve();
              else reject(new Error(data.error || `Upload gagal (kode ${xhr.status}).`));
            };
            xhr.onerror = () => reject(new Error("Koneksi terputus. Periksa internet lalu coba lagi."));
            xhr.onabort = () => reject(new DOMException("aborted", "AbortError"));
            controller.signal.addEventListener("abort", () => xhr.abort());
            xhr.send(formData);
          });
        } else {
          // A) Ask the server for a signed upload URL
          const initRes = await fetch("/api/files/init", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileName: item.file.name, fileSize: item.file.size, ext, mime: item.file.type }),
            signal: controller.signal,
          });
          const initData = await initRes.json();
          if (!initRes.ok) throw new Error(initData.error || "Upload tidak bisa dimulai.");
          patch(item.id, { progress: 10 });

          // B) Upload the bytes straight to storage with real progress
          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open("PUT", initData.signedUrl);
            xhr.setRequestHeader("Content-Type", item.file.type || "application/octet-stream");
            xhr.upload.onprogress = (e) => {
              if (e.lengthComputable) patch(item.id, { progress: Math.round(10 + (e.loaded / e.total) * 85) });
            };
            xhr.onload = () =>
              xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Penyimpanan menolak file (kode ${xhr.status}).`));
            xhr.onerror = () => reject(new Error("Koneksi terputus. Periksa internet lalu coba lagi."));
            xhr.onabort = () => reject(new DOMException("aborted", "AbortError"));
            controller.signal.addEventListener("abort", () => xhr.abort());
            xhr.send(item.file);
          });

          // C) Register the file
          const completeRes = await fetch("/api/files/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileId: initData.fileId,
              storageKey: initData.storageKey,
              fileName: item.file.name,
              size: item.file.size,
              ext,
              mime: item.file.type,
            }),
          });
          const completeData = await completeRes.json();
          if (!completeRes.ok) throw new Error(completeData.error || "File terkirim, tapi gagal disimpan.");
        }

        patch(item.id, { status: "done", progress: 100 });
        onUploadedRef.current?.({ ...item, status: "done", progress: 100 });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setItems((prev) => prev.filter((i) => i.id !== item.id));
          return;
        }
        patch(item.id, { status: "error", error: err instanceof Error ? err.message : "Upload gagal." });
      } finally {
        controllers.current.delete(item.id);
      }
    },
    [patch, replaceFileId, token]
  );

  const add = useCallback(
    (files: File[] | FileList) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      const next: UploadItem[] = list.map((file) => ({
        id: crypto.randomUUID(),
        file,
        name: file.name,
        size: file.size,
        progress: 0,
        status: "validating",
      }));
      setItems((prev) => [...prev.filter((i) => i.status !== "done"), ...next]);
      next.forEach((i) => void run(i));
    },
    [run]
  );

  const cancel = useCallback((id: string) => {
    const c = controllers.current.get(id);
    if (c) c.abort();
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const retry = useCallback(
    (id: string) => {
      setItems((prev) => {
        const found = prev.find((i) => i.id === id);
        if (found) {
          const fresh = { ...found, status: "validating" as const, progress: 0, error: undefined };
          queueMicrotask(() => void run(fresh));
          return prev.map((i) => (i.id === id ? fresh : i));
        }
        return prev;
      });
    },
    [run]
  );

  const clearFinished = useCallback(() => {
    setItems((prev) => prev.filter((i) => i.status === "uploading" || i.status === "validating"));
  }, []);

  const busy = items.some((i) => i.status === "uploading" || i.status === "validating");

  return { items, add, cancel, retry, clearFinished, busy };
}
