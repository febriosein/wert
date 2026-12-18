"use client";

import { useRef, useState, type PointerEvent } from "react";
import {
  Plus,
  MoreHorizontal,
  Printer,
  Download,
  Eye,
  RefreshCw,
  Trash2,
  Clock,
  TimerOff,
  TimerReset,
  ExternalLink,
  Copy,
  Wrench,
  Check,
  Pin,
} from "lucide-react";
import { Button, ButtonLink, IconButton } from "@/components/ui/button";
import { Menu, type MenuEntry } from "@/components/ui/menu";
import { useToast } from "@/components/ui/toast";
import { FileArt } from "@/components/FileArt";
import { useReducedMotion } from "@/hooks/useMotion";
import {
  fileTypeInfo,
  expiryInfo,
  isImageExt,
  isLinkItem,
  linkUrlOf,
  kindOf,
  type FileItem,
} from "@/lib/file-types";
import { getLinkPlatformInfo } from "@/lib/links";
import { suggestedToolsFor, toolUrl, PROVIDER_LABEL, defaultProvider } from "@/lib/pdf-tools";
import { cn, formatBytes } from "@/lib/utils";

export type { FileItem };

export interface FileActions {
  onPreview: (file: FileItem) => void;
  onPrint: (file: FileItem) => void;
  onDelete: (file: FileItem) => void;
  onReplace: (file: FileItem) => void;
  onRefresh: () => void;
  onOptimisticUpdate: (id: string, partial: Partial<FileItem>) => void;
}

interface ItemProps extends FileActions {
  file: FileItem;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  selectionMode?: boolean;
  /** Just arrived (own upload or from the phone): plays a short highlight. */
  fresh?: boolean;
}

/* ------------------------------------------------------------------ */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Share of a 24-hour window still left, 0–1. */
function remainingFraction(expiresAt: string) {
  return Math.max(0, Math.min(1, (new Date(expiresAt).getTime() - Date.now()) / DAY_MS));
}

/** A tiny ring that empties as the file's 24 hours run out. */
function ExpiryRing({ expiresAt }: { expiresAt: string }) {
  const r = 5.5;
  const c = 2 * Math.PI * r;
  const f = remainingFraction(expiresAt);
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 -rotate-90" aria-hidden>
      <circle cx="8" cy="8" r={r} fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.22" />
      <circle
        cx="8"
        cy="8"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.max(0.06, f))}
      />
    </svg>
  );
}

export function ExpiryLabel({ expiresAt, className }: { expiresAt?: string | null; className?: string }) {
  const e = expiryInfo(expiresAt);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 tabular whitespace-nowrap",
        e.tone === "none" && "text-muted-foreground",
        e.tone === "calm" && "text-muted-foreground",
        e.tone === "soon" && "text-warning-text font-medium",
        e.tone === "urgent" && "text-danger-text font-semibold",
        className
      )}
      title={e.label}
    >
      {e.tone === "none" || !expiresAt ? (
        <Pin className="size-3.5" aria-hidden />
      ) : e.tone === "urgent" ? (
        <Clock className="size-3.5" aria-hidden />
      ) : (
        <ExpiryRing expiresAt={expiresAt} />
      )}
      <span className="sr-only">{e.label}</span>
      <span aria-hidden>{e.short}</span>
    </span>
  );
}

function useFileMenu(file: FileItem, actions: FileActions): MenuEntry[] {
  const toast = useToast();
  const isLink = isLinkItem(file);
  const kind = kindOf(file);
  const url = linkUrlOf(file);

  const patchExpiry = async (action: "extend" | "toggle_auto_delete", next: string | null, message: string) => {
    const previous = file.expires_at ?? null;
    actions.onOptimisticUpdate(file.id, { expires_at: next });
    try {
      const res = await fetch(`/api/files/${file.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error();
      toast.success(message);
    } catch {
      actions.onOptimisticUpdate(file.id, { expires_at: previous });
      toast.error("Perubahan tidak tersimpan", { description: "Periksa koneksi lalu coba lagi." });
    }
  };

  const in24h = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const items: MenuEntry[] = [];
  if (isLink) {
    items.push(
      { label: "Buka tautan", icon: <ExternalLink />, href: url, external: true },
      {
        label: "Salin alamat",
        icon: <Copy />,
        onSelect: async () => {
          try {
            await navigator.clipboard.writeText(url);
            toast.success("Alamat tautan tersalin");
          } catch {
            toast.error("Tidak bisa menyalin otomatis");
          }
        },
      }
    );
  } else {
    items.push(
      { label: "Lihat pratinjau", icon: <Eye />, onSelect: () => actions.onPreview(file) },
      { label: "Unduh", icon: <Download />, href: `/api/files/${file.id}/download` },
      { label: "Ganti dengan versi baru", icon: <RefreshCw />, onSelect: () => actions.onReplace(file) }
    );
  }

  const tools = suggestedToolsFor(kind);
  if (tools.length) {
    items.push({ type: "separator" }, { type: "label", label: "Alat untuk file ini" });
    tools.forEach((t) =>
      items.push({
        label: t.title,
        icon: <Wrench />,
        href: toolUrl(t),
        external: true,
        hint: PROVIDER_LABEL[defaultProvider(t)],
      })
    );
    if (kind === "pdf") items.push({ label: "Alat PDF lainnya", icon: <Wrench />, href: "/alat?untuk=pdf" });
  }

  items.push({ type: "separator" });
  if (file.expires_at) {
    items.push(
      {
        label: "Perpanjang 24 jam",
        icon: <TimerReset />,
        onSelect: () => patchExpiry("extend", in24h(), "Diperpanjang 24 jam dari sekarang"),
      },
      {
        label: "Jangan hapus otomatis",
        icon: <TimerOff />,
        onSelect: () => patchExpiry("toggle_auto_delete", null, "Hapus otomatis dimatikan untuk item ini"),
      }
    );
  } else {
    items.push({
      label: "Hapus otomatis dalam 24 jam",
      icon: <Clock />,
      onSelect: () => patchExpiry("toggle_auto_delete", in24h(), "Item ini akan terhapus dalam 24 jam"),
    });
  }
  items.push({ type: "separator" }, { label: "Hapus", icon: <Trash2 />, tone: "danger", onSelect: () => actions.onDelete(file) });
  return items;
}

function Thumb({ file, size = "md" }: { file: FileItem; size?: "md" | "lg" }) {
  const [broken, setBroken] = useState(false);
  const type = fileTypeInfo(file);
  const showImage = isImageExt(file.ext) && !broken;
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-lg",
        size === "md" ? "size-11" : "size-full rounded-none",
        type.subtle,
        type.text
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/files/${file.id}/preview`}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <type.Icon className={size === "md" ? "size-5" : "size-10"} aria-hidden />
      )}
    </span>
  );
}

function SelectBox({
  file,
  selected,
  onToggle,
  className,
}: {
  file: FileItem;
  selected?: boolean;
  onToggle?: (id: string) => void;
  className?: string;
}) {
  if (!onToggle) return null;
  return (
    <label className={cn("relative z-10 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md", className)}>
      <input
        type="checkbox"
        checked={Boolean(selected)}
        onChange={() => onToggle(file.id)}
        aria-label={`Pilih ${file.display_name}`}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "grid size-[18px] place-items-center rounded-[5px] border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
          selected ? "border-primary-strong bg-primary-strong text-white" : "border-input bg-surface"
        )}
      >
        {selected && <Check className="size-3.5 stroke-[3]" />}
      </span>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* List row (default view) */

export function FileRow({ file, selected, onToggleSelect, selectionMode, fresh, ...actions }: ItemProps) {
  const type = fileTypeInfo(file);
  const isLink = isLinkItem(file);
  const url = linkUrlOf(file);
  const menu = useFileMenu(file, actions);
  const domain = isLink ? getLinkPlatformInfo(url).domain : "";

  return (
    <li
      className={cn(
        "group relative flex items-center gap-2 py-2.5 pl-2 pr-2 sm:gap-3 sm:py-3 sm:pl-3 sm:pr-3 transition-colors",
        selected ? "bg-brand-subtle" : "[@media(hover:hover)]:hover:bg-surface-muted/70",
        fresh && "animate-arrive"
      )}
    >
      <SelectBox
        file={file}
        selected={selected}
        onToggle={onToggleSelect}
        className={cn("max-sm:hidden", !selectionMode && !selected && "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100")}
      />
      <Thumb file={file} />
      <div className="min-w-0 flex-1 pl-1">
        {isLink ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-[15px] font-semibold leading-snug outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
            title={file.display_name}
          >
            {file.display_name}
            <span className="sr-only"> (membuka tab baru)</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => actions.onPreview(file)}
            className="block max-w-full truncate text-left text-[15px] font-semibold leading-snug outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
            title={file.display_name}
          >
            {file.display_name}
          </button>
        )}
        <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground tabular">
          <span className={cn("shrink-0 rounded px-1.5 py-px text-xs font-semibold", type.subtle, type.text)}>{type.label}</span>
          {/* On the narrowest phones the countdown matters more than the size, so the size goes */}
          {isLink ? (
            <span className="truncate">{domain}</span>
          ) : (
            <span className="shrink-0 whitespace-nowrap max-[379px]:hidden">{formatBytes(file.size_bytes)}</span>
          )}
          <span aria-hidden className={cn("sm:hidden", !isLink && "max-[379px]:hidden")}>·</span>
          <ExpiryLabel expiresAt={file.expires_at} className="sm:hidden" />
        </p>
      </div>

      <ExpiryLabel expiresAt={file.expires_at} className="relative z-10 w-24 justify-end text-[13px] max-sm:hidden" />

      <div className="relative z-10 flex shrink-0 items-center gap-1">
        {isLink ? (
          <ButtonLink href={url} external variant="secondary" size="sm" icon={<ExternalLink aria-hidden />} className="max-sm:hidden">
            Buka
          </ButtonLink>
        ) : (
          <>
            <Button
              variant="primary"
              size="sm"
              onClick={() => actions.onPrint(file)}
              icon={<Printer aria-hidden />}
              className="max-sm:hidden"
              disabled={kindOf(file) === "archive"}
              title={kindOf(file) === "archive" ? "ZIP tidak bisa dicetak langsung" : `Cetak ${file.display_name}`}
            >
              Cetak
            </Button>
            <ButtonLink
              href={`/api/files/${file.id}/download`}
              variant="ghost"
              size="sm"
              aria-label={`Unduh ${file.display_name}`}
              title="Unduh"
              className="w-8 px-0 text-muted-foreground max-md:hidden"
              icon={<Download aria-hidden />}
            />
          </>
        )}
        <Menu
          items={menu}
          trigger={(p) => (
            <IconButton {...p} label={`Aksi lain untuk ${file.display_name}`} size="md" className="sm:size-8">
              <MoreHorizontal />
            </IconButton>
          )}
        />
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Card (default view): the file drawn in its own format, tilting toward the mouse */

export function FileCard({ file, selected, onToggleSelect, selectionMode, fresh, ...actions }: ItemProps) {
  const type = fileTypeInfo(file);
  const isLink = isLinkItem(file);
  const url = linkUrlOf(file);
  const kind = kindOf(file);
  const menu = useFileMenu(file, actions);
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  // Mouse-only 3D tilt of the art toward the cursor (the name's overlay covers the
  // card, so the handlers sit on the card and measure against the art stage).
  const onMove = (e: PointerEvent<HTMLElement>) => {
    const stage = stageRef.current;
    if (reduced || e.pointerType !== "mouse" || !stage) return;
    const r = stage.getBoundingClientRect();
    const x = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5));
    const y = Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5));
    stage.style.setProperty("--ry", `${(x * 16).toFixed(2)}deg`);
    stage.style.setProperty("--rx", `${(-y * 12).toFixed(2)}deg`);
  };
  const onLeave = () => {
    stageRef.current?.style.setProperty("--ry", "0deg");
    stageRef.current?.style.setProperty("--rx", "0deg");
  };

  return (
    <article
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-surface transition-[border-color,box-shadow,translate] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none",
        selected
          ? "border-primary-strong ring-2 ring-primary/30"
          : "border-border hover:-translate-y-1 hover:border-border-strong/30 hover:shadow-lg",
        fresh && "animate-rise-in ring-2 ring-primary/40"
      )}
    >
      {/* Stage: tinted by file type, with the format-shaped art */}
      <div ref={stageRef} className={cn("relative aspect-[5/4] w-full overflow-hidden [perspective:800px]", type.subtle)}>
        <div aria-hidden className="absolute inset-0 bg-dots opacity-70" />
        <div className="absolute inset-0 transition-transform duration-300 ease-[var(--ease-out)] [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] motion-reduce:transition-none">
          <FileArt file={file} />
        </div>

        <div className="absolute bottom-2 left-2 rounded-full border border-border/60 bg-surface/90 px-2 py-1 text-xs shadow-xs backdrop-blur">
          <ExpiryLabel expiresAt={file.expires_at} />
        </div>

        <SelectBox
          file={file}
          selected={selected}
          onToggle={onToggleSelect}
          className={cn(
            "absolute left-2 top-2 rounded-md bg-surface/90 backdrop-blur max-sm:hidden",
            !selectionMode && !selected && "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100"
          )}
        />
      </div>

      {/* Name, meta and actions */}
      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        {isLink ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="line-clamp-2 text-sm font-semibold leading-snug [overflow-wrap:anywhere] outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline sm:text-[15px]"
            title={file.display_name}
          >
            {file.display_name}
            <span className="sr-only"> (membuka tab baru)</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => actions.onPreview(file)}
            className="line-clamp-2 text-left text-sm font-semibold leading-snug [overflow-wrap:anywhere] outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline sm:text-[15px]"
            title={file.display_name}
          >
            {file.display_name}
          </button>
        )}
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground tabular">
          <span className={cn("shrink-0 rounded px-1.5 py-px font-semibold", type.subtle, type.text)}>{type.label}</span>
          <span className="truncate">{isLink ? getLinkPlatformInfo(url).domain : formatBytes(file.size_bytes)}</span>
        </p>

        <div className="relative z-10 mt-auto flex gap-2 pt-3">
          {isLink ? (
            <ButtonLink href={url} external variant="secondary" size="sm" className="min-w-0 flex-1" icon={<ExternalLink aria-hidden />}>
              <span className="max-[359px]:sr-only">Buka</span>
            </ButtonLink>
          ) : kind === "archive" ? (
            <ButtonLink
              href={`/api/files/${file.id}/download`}
              variant="secondary"
              size="sm"
              className="min-w-0 flex-1"
              icon={<Download aria-hidden />}
            >
              <span className="max-[359px]:sr-only">Unduh</span>
            </ButtonLink>
          ) : (
            <>
              <Button
                variant="primary"
                size="sm"
                className="min-w-0 flex-1"
                onClick={() => actions.onPrint(file)}
                icon={<Printer aria-hidden />}
                title={`Cetak ${file.display_name}`}
              >
                <span className="max-[359px]:sr-only">Cetak</span>
              </Button>
              <ButtonLink
                href={`/api/files/${file.id}/download`}
                variant="secondary"
                size="sm"
                aria-label={`Unduh ${file.display_name}`}
                title="Unduh"
                className="w-8 px-0 max-md:hidden"
                icon={<Download aria-hidden />}
              />
            </>
          )}
          <Menu
            items={menu}
            trigger={(p) => (
              <IconButton {...p} label={`Aksi lain untuk ${file.display_name}`} size="sm" variant="secondary">
                <MoreHorizontal />
              </IconButton>
            )}
          />
        </div>
      </div>
    </article>
  );
}

/** First tile of the card grid: a big, friendly way to add more files. */
export function AddFileCard({ onPick }: { onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className="group relative flex w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed border-border-strong/35 bg-surface/60 p-4 text-center transition-[border-color,background-color,translate] duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:border-ring hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
    >
      <span aria-hidden className="absolute inset-0 bg-dots opacity-50" />
      <span className="relative grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-[0_3px_0_0_var(--primary-edge)] transition-[rotate,scale] duration-300 ease-[var(--ease-out)] group-hover:rotate-90 group-hover:scale-110 motion-reduce:transition-none">
        <Plus className="size-6" aria-hidden />
      </span>
      <span className="relative">
        <span className="block font-display text-base font-bold">Tambah file</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">atau tarik file ke mana saja di halaman ini</span>
      </span>
    </button>
  );
}
