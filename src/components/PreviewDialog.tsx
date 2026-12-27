"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  X,
  LockOpen,
  Printer,
  Download,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Folder,
  File as FileIcon,
  AlertCircle,
  LogOut,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Button, ButtonLink, IconButton } from "@/components/ui/button";
import { PdfViewer, PreviewHttpError, pdfToPrintableHtml } from "@/components/preview/PdfViewer";
import { fileTypeInfo, expiryInfo, kindOf, type FileItem } from "@/lib/file-types";
import { logoutAndLeave } from "@/lib/client-session";
import { useIsClient } from "@/hooks/useClientStore";
import { cn, formatBytes } from "@/lib/utils";

interface ZipEntry {
  name: string;
  sizeBytes: number;
  isDirectory: boolean;
}

interface PreviewDialogProps {
  file: FileItem | null;
  onClose: () => void;
  /** Start printing as soon as the preview is ready (from a "Cetak" button). */
  autoPrint?: boolean;
}

const LOGOUT_SECONDS = 60;

/** Kinds shown as an HTML document in a sandboxed frame (and printed from it). */
const DOC_KINDS = new Set(["doc", "sheet", "slide"]);

const isLocked = (err: unknown) => err instanceof Error && /password/i.test(`${err.name} ${err.message}`);

function previewErrorMessage(err: unknown) {
  if (err instanceof PreviewHttpError) {
    if (err.status === 401) return "Sesimu sudah berakhir. Buka lagi halamanmu untuk melihat file ini.";
    if (err.status === 404) return "File ini sudah tidak ada.";
    if (err.status === 410) return "File ini sudah kedaluwarsa dan dihapus.";
  }
  if (isLocked(err)) return "PDF ini dikunci dengan sandi, jadi tidak bisa ditampilkan di sini.";
  if (err instanceof Error && /^(Bukan file|Tidak ada lembar|Presentasi ini)/.test(err.message)) return err.message;
  return "Pratinjau tidak bisa ditampilkan.";
}

export function PreviewDialog({ file, onClose, autoPrint }: PreviewDialogProps) {
  const mounted = useIsClient();
  if (!file || !mounted) return null;
  // Keyed by file so every document starts with fresh zoom/print state.
  return <PreviewPanel key={file.id} file={file} onClose={onClose} autoPrint={autoPrint} />;
}

function PreviewPanel({ file, onClose, autoPrint }: { file: FileItem; onClose: () => void; autoPrint?: boolean }) {
  const [printing, setPrinting] = useState(false);
  const [afterPrint, setAfterPrint] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(LOGOUT_SECONDS);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [viewState, setViewState] = useState<"loading" | "ready" | "error">("loading");
  const [errorText, setErrorText] = useState("");
  const [locked, setLocked] = useState(false);
  const [docHtml, setDocHtml] = useState<string | null>(null);
  const [zipEntries, setZipEntries] = useState<ZipEntry[] | null>(null);
  const printFrameRef = useRef<HTMLIFrameElement>(null);
  const displayFrameRef = useRef<HTMLIFrameElement>(null);
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const autoPrinted = useRef(false);

  const kind = kindOf(file);
  const isZip = kind === "archive";
  const isImage = kind === "image";
  const isDoc = DOC_KINDS.has(kind);
  const previewUrl = `/api/files/${file.id}/preview`;
  const downloadUrl = `/api/files/${file.id}/download`;
  // Browsers without a PDF viewer (Android, Chrome set to "download PDFs") can't print a PDF frame.
  const nativePdf = typeof navigator === "undefined" || navigator.pdfViewerEnabled !== false;

  const fail = useCallback((err: unknown) => {
    setErrorText(previewErrorMessage(err));
    setLocked(isLocked(err));
    setViewState("error");
  }, []);

  // ZIP listing
  useEffect(() => {
    if (!isZip) return;
    let cancelled = false;
    fetch(`/api/files/${file.id}/archive-contents`)
      .then((r) => r.json())
      .then((d) => !cancelled && setZipEntries(d.success ? d.entries || [] : []))
      .catch(() => !cancelled && setZipEntries([]));
    return () => {
      cancelled = true;
    };
  }, [file.id, isZip]);

  // Word / Excel / PowerPoint: build an HTML document for the sandboxed frame
  useEffect(() => {
    if (!isDoc) return;
    let cancelled = false;
    let urls: string[] = [];
    (async () => {
      try {
        const res = await fetch(previewUrl, { credentials: "same-origin" });
        if (!res.ok) throw new PreviewHttpError(res.status);
        let html: string;
        if (kind === "doc") {
          html = await res.text();
        } else {
          const data = await res.arrayBuffer();
          const office = await import("@/lib/preview/office");
          const rendered = kind === "sheet" ? await office.renderXlsx(data) : await office.renderPptx(data);
          html = rendered.html;
          urls = rendered.urls;
        }
        if (cancelled) {
          urls.forEach((u) => URL.revokeObjectURL(u));
          return;
        }
        setDocHtml(html);
      } catch (err) {
        if (!cancelled) fail(err);
      }
    })();
    return () => {
      cancelled = true;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [isDoc, kind, previewUrl, fail]);

  const finishPrint = useCallback(() => {
    setPrinting(false);
    setSecondsLeft(LOGOUT_SECONDS);
    setAfterPrint(true);
  }, []);

  const handlePrint = useCallback(async () => {
    if (isZip) return;
    setPrinting(true);
    const frame = printFrameRef.current;
    try {
      // Word / Excel / PowerPoint: print exactly what the preview shows
      if (isDoc) {
        const w = displayFrameRef.current?.contentWindow;
        if (!w) throw new Error("not ready");
        w.focus();
        w.print();
        finishPrint();
        return;
      }
      if (!frame) throw new Error("no frame");

      // PDF without a built-in viewer: print page images rendered by pdf.js
      if (kind === "pdf" && !nativePdf && pdfDocRef.current) {
        const { html, urls } = await pdfToPrintableHtml(pdfDocRef.current);
        frame.onload = () => {
          try {
            frame.contentWindow?.focus();
            frame.contentWindow?.print();
          } finally {
            window.setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 60_000);
            finishPrint();
          }
        };
        frame.removeAttribute("src");
        frame.srcdoc = html;
        return;
      }

      // PDF (browser viewer) and photos: load the file in the hidden frame and print it
      frame.onload = () => {
        try {
          frame.contentWindow?.focus();
          frame.contentWindow?.print();
        } catch {
          window.open(previewUrl, "_blank", "noopener");
        } finally {
          finishPrint();
        }
      };
      frame.removeAttribute("srcdoc");
      frame.src = previewUrl;
    } catch {
      window.open(previewUrl, "_blank", "noopener");
      finishPrint();
    }
  }, [isZip, isDoc, kind, nativePdf, previewUrl, finishPrint]);

  // Auto print when opened from a "Cetak" button — once the content it prints from is ready.
  useEffect(() => {
    if (!autoPrint || autoPrinted.current || isZip || viewState === "error") return;
    const needsReady = isDoc || (kind === "pdf" && !nativePdf);
    if (needsReady && viewState !== "ready") return;
    autoPrinted.current = true;
    // Deferred: printing updates state, which must not happen synchronously inside the effect.
    void Promise.resolve().then(handlePrint);
  }, [autoPrint, isZip, isDoc, kind, nativePdf, viewState, handlePrint]);

  // Keyboard: Esc closes, Ctrl/Cmd+P prints this document
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        void handlePrint();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = original;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [onClose, handlePrint]);

  // After-print logout countdown
  useEffect(() => {
    if (!afterPrint) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(interval);
          void logoutAndLeave();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [afterPrint]);

  const type = fileTypeInfo(file);
  const expiry = expiryInfo(file.expires_at);
  const canOpenTab = kind === "pdf" || kind === "image" || kind === "doc";
  const showZoom = (kind === "pdf" || isImage) && viewState !== "error";

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-stretch justify-center sm:p-4 lg:p-6">
      <div aria-hidden className="absolute inset-0 bg-overlay backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Pratinjau ${file.display_name}`}
        className="relative flex w-full max-w-[1120px] flex-col overflow-hidden bg-surface shadow-lg sm:rounded-2xl sm:border sm:border-border animate-dialog-in"
      >
        {/* Toolbar */}
        <header className="flex shrink-0 items-center gap-3 border-b border-border px-3 py-2.5 sm:px-5 sm:py-3">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", type.subtle, type.text)}>
            <type.Icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[15px] font-semibold leading-tight sm:text-base" title={file.display_name}>
              {file.display_name}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground tabular">
              <span>{type.label}</span>
              <span aria-hidden>·</span>
              <span>{formatBytes(file.size_bytes)}</span>
              <span aria-hidden className="max-sm:hidden">·</span>
              <span className="inline-flex items-center gap-1 max-sm:hidden">
                <Clock className="size-3" aria-hidden /> {expiry.label}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {canOpenTab && (
              <ButtonLink
                href={previewUrl}
                external
                variant="ghost"
                size="md"
                icon={<ExternalLink aria-hidden />}
                className="max-md:hidden"
              >
                Tab baru
              </ButtonLink>
            )}
            <ButtonLink href={downloadUrl} variant="secondary" size="md" icon={<Download aria-hidden />} className="max-sm:hidden">
              Unduh
            </ButtonLink>
            {!isZip && (
              <Button
                variant="primary"
                size="md"
                onClick={() => void handlePrint()}
                loading={printing}
                disabled={viewState === "error" || (isDoc && viewState !== "ready")}
                icon={<Printer aria-hidden />}
                data-autofocus
                className="sm:px-5"
              >
                Cetak
              </Button>
            )}
            <IconButton label="Tutup pratinjau" onClick={onClose} className="ml-0.5">
              <X />
            </IconButton>
          </div>
        </header>

        {/* Document area */}
        <div className="relative min-h-0 flex-1 overflow-auto bg-surface-sunken">
          {isZip ? (
            <div className="mx-auto my-6 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-surface shadow-sm">
              <div className="border-b border-border px-5 py-4">
                <p className="font-semibold">Isi arsip ZIP</p>
                <p className="text-sm text-muted-foreground">Arsip tidak bisa dicetak langsung. Unduh lalu buka file di dalamnya.</p>
              </div>
              {zipEntries === null ? (
                <div className="space-y-2 p-5" aria-busy>
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-5 animate-pulse rounded bg-surface-muted" />
                  ))}
                </div>
              ) : zipEntries.length === 0 ? (
                <p className="p-5 text-sm text-muted-foreground">Arsip kosong atau tidak bisa dibaca.</p>
              ) : (
                <ul className="max-h-[60vh] divide-y divide-border overflow-auto">
                  {zipEntries.map((entry, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                      <span className="flex min-w-0 items-center gap-2.5">
                        {entry.isDirectory ? (
                          <Folder className="size-4 shrink-0 text-warning-text" aria-hidden />
                        ) : (
                          <FileIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                        )}
                        <span className="truncate">{entry.name}</span>
                      </span>
                      {!entry.isDirectory && (
                        <span className="shrink-0 text-xs text-muted-foreground tabular">{formatBytes(entry.sizeBytes)}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : viewState === "error" ? (
            <div className="flex min-h-full items-center justify-center p-6">
              <div className="max-w-sm text-center" role="alert">
                <AlertCircle className="mx-auto size-10 text-danger-text" aria-hidden />
                <p className="mt-3 font-semibold">{errorText || "Pratinjau tidak bisa ditampilkan."}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {locked ? "Kalau tahu sandinya, buka dulu kuncinya supaya bisa dilihat dan dicetak." : "Kamu tetap bisa mengunduh file aslinya lalu membukanya."}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {locked && (
                    <ButtonLink href={`/alat/buka-kunci-pdf?file=${file.id}`} icon={<LockOpen />}>
                      Buka kunci
                    </ButtonLink>
                  )}
                  <ButtonLink href={downloadUrl} variant="secondary" icon={<Download />}>
                    Unduh file
                  </ButtonLink>
                </div>
              </div>
            </div>
          ) : isImage ? (
            <div className="flex min-h-full items-center justify-center p-4 sm:p-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={file.display_name}
                className={cn(
                  "max-h-[calc(100dvh-14rem)] max-w-full select-none rounded-md bg-white shadow-md transition-[transform,opacity] duration-200",
                  viewState === "loading" && "opacity-0"
                )}
                style={{ transform: `scale(${zoom / 100}) rotate(${rotation}deg)` }}
                onLoad={() => setViewState("ready")}
                onError={() => fail(new Error("image"))}
              />
            </div>
          ) : kind === "pdf" ? (
            <PdfViewer
              url={previewUrl}
              zoom={zoom}
              onStatus={(status, err) => (status === "ready" ? setViewState("ready") : fail(err))}
              onDocument={(doc) => {
                pdfDocRef.current = doc;
              }}
            />
          ) : isDoc ? (
            docHtml !== null && (
              <iframe
                ref={displayFrameRef}
                srcDoc={docHtml}
                // No allow-scripts: the document is file content. Same origin so it can be printed.
                sandbox="allow-same-origin allow-modals"
                title={`Isi ${file.display_name}`}
                className={cn("absolute inset-0 size-full border-0 bg-surface-sunken", viewState === "loading" && "opacity-0")}
                onLoad={() => setViewState("ready")}
              />
            )
          ) : (
            <div className="flex min-h-full items-center justify-center p-6">
              <div className="max-w-sm text-center">
                <FileIcon className="mx-auto size-10 text-muted-foreground" aria-hidden />
                <p className="mt-3 font-semibold">Belum ada pratinjau untuk jenis file ini</p>
                <ButtonLink href={downloadUrl} variant="secondary" className="mt-4" icon={<Download />}>
                  Unduh file
                </ButtonLink>
              </div>
            </div>
          )}

          {/* Loading placeholder for every kind except ZIP and the unsupported fallback */}
          {viewState === "loading" && !isZip && (isImage || isDoc || kind === "pdf") && (
            <div className="pointer-events-none absolute inset-0 flex items-start justify-center p-4 sm:p-8" aria-hidden>
              <div
                className={cn(
                  "w-full animate-pulse rounded-md bg-surface shadow-sm",
                  kind === "slide" ? "aspect-video max-w-[960px]" : "aspect-[1/1.414] max-w-[640px]"
                )}
              />
            </div>
          )}

          {showZoom && (
            <div className="sticky bottom-4 z-10 mx-auto mb-4 flex w-fit items-center gap-0.5 rounded-full border border-border bg-surface p-1 shadow-md">
              <IconButton label="Perkecil" size="sm" onClick={() => setZoom((z) => Math.max(50, z - 25))}>
                <ZoomOut />
              </IconButton>
              <span className="w-12 text-center text-xs font-semibold tabular">{zoom}%</span>
              <IconButton label="Perbesar" size="sm" onClick={() => setZoom((z) => Math.min(250, z + 25))}>
                <ZoomIn />
              </IconButton>
              {isImage && (
                <>
                  <span className="mx-1 h-5 w-px bg-border" aria-hidden />
                  <IconButton label="Putar 90 derajat" size="sm" onClick={() => setRotation((r) => (r + 90) % 360)}>
                    <RotateCw />
                  </IconButton>
                </>
              )}
            </div>
          )}

          {/* Print frame: kept rendered (not display:none) so a PDF viewer can load inside it */}
          <iframe
            ref={printFrameRef}
            className="pointer-events-none fixed bottom-0 right-0 size-px border-0 opacity-0"
            title="Bingkai cetak"
            aria-hidden
            tabIndex={-1}
          />
        </div>

        {/* Mobile download bar */}
        <div className="flex gap-2 border-t border-border p-3 sm:hidden">
          <ButtonLink href={downloadUrl} variant="secondary" size="lg" className="flex-1" icon={<Download />}>
            Unduh
          </ButtonLink>
          {canOpenTab && (
            <ButtonLink href={previewUrl} external variant="secondary" size="lg" className="flex-1" icon={<ExternalLink />}>
              Tab baru
            </ButtonLink>
          )}
        </div>

        {/* After-print: ask, don't assume (the print dialog may have been cancelled) */}
        {afterPrint && (
          <div
            role="status"
            className="flex shrink-0 flex-col gap-3 border-t border-border bg-brand-subtle px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 animate-rise-in"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand-text" aria-hidden />
              <div className="text-sm">
                <p className="font-semibold text-brand-subtle-foreground">Sudah selesai mencetak?</p>
                <p className="text-brand-subtle-foreground/80">
                  Keluar supaya halamanmu tidak terbuka untuk orang berikutnya. Keluar otomatis dalam{" "}
                  <span className="font-semibold tabular">{secondsLeft} detik</span>.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="ghost" onClick={() => setAfterPrint(false)} className="flex-1 sm:flex-none">
                Belum, tetap di sini
              </Button>
              <Button variant="strong" onClick={() => void logoutAndLeave()} icon={<LogOut />} className="flex-1 sm:flex-none">
                Keluar sekarang
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
