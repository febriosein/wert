"use client";

import { useState } from "react";
import {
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
/* Grid card */

export function FileCard({ file, selected, onToggleSelect, selectionMode, fresh, ...actions }: ItemProps) {
  const type = fileTypeInfo(file);
  const isLink = isLinkItem(file);
  const url = linkUrlOf(file);
  const menu = useFileMenu(file, actions);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-surface transition-[border-color,box-shadow,transform] duration-200 ease-[var(--ease-out)]",
        selected
          ? "border-primary-strong ring-2 ring-primary/30"
          : "border-border [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-md",
        fresh && "animate-rise-in ring-2 ring-primary/40"
      )}
    >
      <div className={cn("relative aspect-[16/10] w-full", type.subtle)}>
        {isImageExt(file.ext) ? (
          <Thumb file={file} size="lg" />
        ) : isLink ? (
          <div className={cn("flex size-full flex-col items-center justify-center gap-2", type.text)}>
            <type.Icon className="size-10" aria-hidden />
            <span className="text-xs font-bold tracking-wide">{type.label}</span>
          </div>
        ) : (
          // A printed sheet peeking up; it straightens when the card is hovered.
          <div aria-hidden className="flex size-full items-end justify-center overflow-hidden pt-5">
            <div className="relative h-[88%] w-[46%] translate-y-3 -rotate-3 overflow-hidden rounded-t-lg bg-paper shadow-md paper-lines transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)]:group-hover:translate-y-1 [@media(hover:hover)]:group-hover:rotate-0">
              <span className={cn("block h-1.5 w-full", type.solid)} />
              <div className="p-2.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-paper-ink">
                  <type.Icon className="size-3.5" />
                  {type.label}
                </span>
                <span className="mt-2 block h-1.5 w-4/5 rounded-sm bg-paper-ink/25" />
                <span className="mt-1.5 block h-1.5 w-3/5 rounded-sm bg-paper-ink/15" />
              </div>
            </div>
          </div>
        )}
        <div className="absolute inset-x-2 top-2 flex items-start justify-between">
          <SelectBox
            file={file}
            selected={selected}
            onToggle={onToggleSelect}
            className={cn(
              "rounded-md bg-surface/90 backdrop-blur max-sm:hidden",
              !selectionMode && !selected && "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100"
            )}
          />
          <Menu
            items={menu}
            trigger={(p) => (
              <IconButton {...p} label={`Aksi lain untuk ${file.display_name}`} size="sm" variant="secondary" className="relative z-10 ml-auto">
                <MoreHorizontal />
              </IconButton>
            )}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        {isLink ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="line-clamp-2 text-[15px] font-semibold leading-snug outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
            title={file.display_name}
          >
            {file.display_name}
          </a>
        ) : (
          <button
            type="button"
            onClick={() => actions.onPreview(file)}
            className="line-clamp-2 text-left text-[15px] font-semibold leading-snug outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
            title={file.display_name}
          >
            {file.display_name}
          </button>
        )}
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[13px] text-muted-foreground">
          <span className="truncate tabular">{isLink ? getLinkPlatformInfo(url).domain : formatBytes(file.size_bytes)}</span>
          <ExpiryLabel expiresAt={file.expires_at} />
        </div>
        <div className="relative z-10 mt-3.5 flex gap-2">
          {isLink ? (
            <ButtonLink href={url} external variant="secondary" size="md" className="flex-1" icon={<ExternalLink aria-hidden />}>
              Buka tautan
            </ButtonLink>
          ) : (
            <>
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                onClick={() => actions.onPrint(file)}
                icon={<Printer aria-hidden />}
                disabled={kindOf(file) === "archive"}
              >
                Cetak
              </Button>
              <ButtonLink
                href={`/api/files/${file.id}/download`}
                variant="secondary"
                size="md"
                aria-label={`Unduh ${file.display_name}`}
                title="Unduh"
                className="w-10 px-0"
                icon={<Download aria-hidden />}
              />
            </>
          )}
        </div>
      </div>
    </article>
  );
}
