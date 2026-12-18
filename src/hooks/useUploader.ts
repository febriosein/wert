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
  /** Upload for a phone QR session (no login) instead of the signed-in page. */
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

interface Reservation {
  fileId?: string;
  storageKey?: string;
  signedUrl: string;
}

interface Endpoint {
  url: string;
  method: "POST" | "PUT" | "DELETE";
}

/**
 * Every upload goes straight to storage through a signed URL, in three steps on the server:
 * reserve (place on the page + signed URL), complete (check what was stored), cancel.
 */
function endpointsFor(token?: string, replaceFileId?: string) {
  if (replaceFileId) {
    const url = `/api/files/${replaceFileId}/replace`;
    return {
      reserve: { url, method: "POST" } as Endpoint,
      complete: { url, method: "PUT" } as Endpoint,
      cancel: (): Endpoint => ({ url, method: "DELETE" }),
    };
  }
  if (token) {
    const url = `/api/u/${token}/upload`;
    return {
      reserve: { url, method: "POST" } as Endpoint,
      complete: { url, method: "PUT" } as Endpoint,
      cancel: (): Endpoint => ({ url, method: "DELETE" }),
    };
  }
  return {
    reserve: { url: "/api/files/init", method: "POST" } as Endpoint,
    complete: { url: "/api/files/complete", method: "POST" } as Endpoint,
    cancel: (r: Reservation): Endpoint => ({ url: `/api/files/${r.fileId}`, method: "DELETE" }),
  };
}

export function useUploader({ token, replaceFileId, onUploaded }: UploaderOptions = {}) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  // Upload reservations are requested one at a time (the uploads themselves still run together),
  // so each one sees the space the previous one took instead of being refused with it near the limit.
  const reservations = useRef<Promise<unknown>>(Promise.resolve());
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

      const api = endpointsFor(token, replaceFileId);
      const send = (route: Endpoint, body: Record<string, unknown>, keepalive = false) =>
        fetch(route.url, {
          method: route.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          keepalive,
        });

      // What the server prepared for this upload; given back if the upload doesn't finish.
      let reserved: Reservation | null = null;

      try {
        // A) Ask the server to reserve the file's place and give a signed upload URL. Reservations
        // are made one at a time, and never aborted mid-request: one made after a cancel must still
        // come back so it can be given back.
        const reserve = async () => {
          if (controller.signal.aborted) throw new DOMException("aborted", "AbortError");
          const res = await send(api.reserve, { fileName: item.file.name, fileSize: item.file.size, ext, mime: item.file.type });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || "Upload tidak bisa dimulai.");
          return data as Reservation;
        };
        const pending = reservations.current.then(reserve, reserve);
        reservations.current = pending.catch(() => {});
        reserved = await pending;
        if (controller.signal.aborted) throw new DOMException("aborted", "AbortError");
        patch(item.id, { progress: 10 });

        // B) Upload the bytes straight to storage with real progress (they never pass through our
        // server, whose functions accept at most 4.5 MB)
        const signedUrl = reserved.signedUrl;
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", signedUrl);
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

        // C) Let the server check the stored file and add it to the page
        const completeRes = await send(api.complete, {
          fileId: reserved.fileId,
          storageKey: reserved.storageKey,
          fileName: item.file.name,
          mime: item.file.type,
        });
        const completeData = await completeRes.json().catch(() => ({}));
        if (!completeRes.ok) throw new Error(completeData.error || "File terkirim, tapi gagal disimpan.");
        reserved = null;

        patch(item.id, { status: "done", progress: 100 });
        onUploadedRef.current?.({ ...item, status: "done", progress: 100 });
      } catch (err) {
        if (reserved) {
          // Give the reserved place back now instead of when it expires.
          const cancel = api.cancel(reserved);
          void send(cancel, { fileId: reserved.fileId, storageKey: reserved.storageKey }, true).catch(() => {});
        }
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
