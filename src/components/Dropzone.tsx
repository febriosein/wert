"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { UploadCloud, Camera, CheckCircle2, AlertCircle, X, RotateCcw, FileUp } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import type { UploadItem } from "@/hooks/useUploader";
import { UPLOAD_ACCEPT } from "@/lib/file-types";
import { cn, formatBytes } from "@/lib/utils";

interface DropzoneProps {
  onFiles: (files: File[]) => void;
  variant?: "large" | "strip";
  multiple?: boolean;
  /** Show a camera button (only rendered on touch devices). */
  camera?: boolean;
  title?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/**
 * Three paper sheets (PDF, Word, photo) fanned behind an upload badge. They spread
 * further while a file is dragged over, so the drop target visibly "opens up".
 */
export function SheetFan({ open = false, className }: { open?: boolean; className?: string }) {
  const sheets = [
    { band: "bg-ft-pdf", label: "PDF", rest: "translate(-82%, 6px) rotate(-12deg)", wide: "translate(-118%, 2px) rotate(-20deg)" },
    { band: "bg-ft-image", label: "JPG", rest: "translate(-18%, 6px) rotate(12deg)", wide: "translate(18%, 2px) rotate(20deg)" },
    { band: "bg-ft-doc", label: "DOCX", rest: "translate(-50%, 0) rotate(0deg)", wide: "translate(-50%, -10px) rotate(0deg)" },
  ];
  return (
    <div aria-hidden className={cn("relative h-28 w-44", className)}>
      {sheets.map((s) => (
        <span
          key={s.label}
          className="absolute left-1/2 top-0 h-24 w-[4.5rem] origin-bottom overflow-hidden rounded-lg bg-paper shadow-md paper-lines transition-transform duration-300 ease-[var(--ease-out)]"
          style={{ transform: open ? s.wide : s.rest }}
        >
          <span className={cn("block h-1.5 w-full", s.band)} />
          <span className="block px-2 pt-1.5 text-[10px] font-bold text-paper-ink">{s.label}</span>
          <span className="mx-2 mt-1.5 block h-1 rounded-sm bg-paper-ink/20" />
          <span className="mx-2 mt-1 block h-1 w-2/3 rounded-sm bg-paper-ink/15" />
        </span>
      ))}
      <span
        className={cn(
          "absolute bottom-0 left-1/2 grid size-12 -translate-x-1/2 place-items-center rounded-2xl border-4 border-surface bg-primary text-primary-foreground transition-[transform,box-shadow] duration-300 ease-[var(--ease-out)]",
          open ? "scale-110 shadow-[0_0_0_6px_rgb(25_195_125/0.25)]" : "shadow-sm"
        )}
      >
        <UploadCloud className="size-6" />
      </span>
    </div>
  );
}

/**
 * Drop area with a real "Pilih file" button (drag-and-drop is never the only way in).
 */
export function Dropzone({
  onFiles,
  variant = "large",
  multiple = true,
  camera = true,
  title,
  hint = "PDF, Word, Excel, PowerPoint, foto, atau ZIP · maks. 50 MB per file",
  disabled,
  className,
}: DropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const depth = useRef(0);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
  };

  const dragProps = {
    onDragEnter: (e: DragEvent) => {
      e.preventDefault();
      depth.current += 1;
      setDragging(true);
    },
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDragLeave: (e: DragEvent) => {
      e.preventDefault();
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setDragging(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      depth.current = 0;
      setDragging(false);
      if (!disabled) handleFiles(e.dataTransfer.files);
    },
  };

  const inputs = (
    <>
      <input
        ref={fileRef}
        type="file"
        multiple={multiple}
        accept={UPLOAD_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </>
  );

  if (variant === "strip") {
    return (
      <div
        {...dragProps}
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-4 text-center transition-colors sm:flex-row sm:gap-4",
          dragging ? "border-ring bg-brand-subtle" : "border-border-strong/40 bg-surface/60",
          className
        )}
      >
        {inputs}
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <UploadCloud className="size-5 shrink-0 text-brand-text" aria-hidden />
          <span className="max-sm:hidden">{dragging ? "Lepaskan untuk mengunggah" : "Tarik file lain ke sini, atau"}</span>
        </p>
        <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={disabled} icon={<FileUp />}>
          Pilih file
        </Button>
      </div>
    );
  }

  return (
    <div
      {...dragProps}
      className={cn(
        "group/drop relative flex flex-col items-center justify-center gap-5 overflow-hidden rounded-3xl border-2 border-dashed px-5 py-10 text-center transition-[border-color,background-color] duration-150 sm:px-8 sm:py-14",
        dragging ? "border-ring bg-brand-subtle" : "border-border-strong/35 bg-surface",
        className
      )}
    >
      {inputs}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-dots fade-edges opacity-70" />
      <SheetFan open={dragging} className="relative" />
      <div className="relative">
        <p className="font-display text-xl font-bold tracking-[-0.01em]">
          {title ?? (
            <>
              <span className="[@media(pointer:coarse)]:hidden">{dragging ? "Lepaskan untuk mengunggah" : "Tarik file tugas ke sini"}</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Pilih file tugas dari HP</span>
            </>
          )}
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">{hint}</p>
      </div>
      <div className="relative flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        <Button variant="primary" size="lg" onClick={() => fileRef.current?.click()} disabled={disabled} icon={<FileUp />}>
          Pilih file
        </Button>
        {camera && (
          <Button
            variant="secondary"
            size="lg"
            onClick={() => cameraRef.current?.click()}
            disabled={disabled}
            icon={<Camera />}
            className="hidden [@media(pointer:coarse)]:inline-flex"
          >
            Foto dokumen
          </Button>
        )}
      </div>
    </div>
  );
}

export function UploadQueue({
  items,
  onCancel,
  onRetry,
  onClear,
  className,
}: {
  items: UploadItem[];
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onClear?: () => void;
  className?: string;
}) {
  if (items.length === 0) return null;
  const active = items.filter((i) => i.status === "uploading" || i.status === "validating").length;
  const failed = items.filter((i) => i.status === "error").length;
  const done = items.filter((i) => i.status === "done").length;

  return (
    <section aria-label="Antrean unggahan" className={cn("rounded-xl border border-border bg-surface shadow-xs", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <p className="text-sm font-semibold" aria-live="polite">
          {active > 0
            ? `Mengunggah ${active} file…`
            : failed > 0
              ? `${failed} file gagal diunggah`
              : `${done} file selesai diunggah`}
        </p>
        {active === 0 && onClear && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Tutup
          </Button>
        )}
      </div>
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.id} className="px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="shrink-0">
                {item.status === "done" ? (
                  <CheckCircle2 className="size-5 text-brand-text" aria-hidden />
                ) : item.status === "error" ? (
                  <AlertCircle className="size-5 text-danger-text" aria-hidden />
                ) : (
                  <span className="block size-5 rounded-full border-2 border-border border-t-ring animate-spin" aria-hidden />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="text-xs text-muted-foreground tabular">
                  {item.status === "error" ? (
                    <span className="text-danger-text">{item.error}</span>
                  ) : item.status === "done" ? (
                    `${formatBytes(item.size)} · selesai`
                  ) : item.status === "validating" ? (
                    "Memeriksa file…"
                  ) : (
                    `${formatBytes((item.size * item.progress) / 100)} dari ${formatBytes(item.size)}`
                  )}
                </p>
              </div>
              {item.status === "error" ? (
                <div className="flex shrink-0 items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => onRetry(item.id)} icon={<RotateCcw />}>
                    Coba lagi
                  </Button>
                  <IconButton label={`Hapus ${item.name} dari antrean`} size="sm" onClick={() => onCancel(item.id)}>
                    <X />
                  </IconButton>
                </div>
              ) : item.status !== "done" ? (
                <IconButton label={`Batalkan unggahan ${item.name}`} size="sm" onClick={() => onCancel(item.id)}>
                  <X />
                </IconButton>
              ) : null}
            </div>
            {(item.status === "uploading" || item.status === "validating") && (
              <div
                role="progressbar"
                aria-label={`Progres ${item.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={item.progress}
                className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-sunken"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                  style={{ width: `${Math.max(4, item.progress)}%` }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
