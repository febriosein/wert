"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  QrCode,
  Link2,
  Search,
  X,
  LayoutGrid,
  List,
  Download,
  Trash2,
  Smartphone,
  FileUp,
  Copy,
  Check,
} from "lucide-react";
import { Navbar, PrivacyNote } from "@/components/Navbar";
import { Button, IconButton } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { Dropzone, SheetFan, UploadQueue } from "@/components/Dropzone";
import { FileCard, FileRow, type FileActions } from "@/components/FileCard";
import { QrDialog, QrPanel } from "@/components/Qr";
import { PreviewDialog } from "@/components/PreviewDialog";
import { DeleteDialog, ReplaceDialog } from "@/components/FileDialogs";
import { AddLinkDialog } from "@/components/AddLinkModal";
import { useUploader } from "@/hooks/useUploader";
import { usePreference } from "@/hooks/useClientStore";
import { isLinkItem, isImageExt, UPLOAD_ACCEPT, type FileItem } from "@/lib/file-types";
import { DEFAULT_LIMITS, type PageLimits } from "@/lib/limits";
import { supabaseClient } from "@/lib/supabase/client";
import { rememberActiveUser, reopenViaHome } from "@/lib/client-session";
import { cn, formatBytes } from "@/lib/utils";

interface PageProps {
  params: Promise<{ username: string }>;
}

// In-memory cache per username so returning to this page is instant.
const filesCache: Record<string, FileItem[]> = {};
const limitsCache: Record<string, PageLimits> = {};

type Filter = "all" | "docs" | "images" | "links";

export default function UserDashboardPage({ params }: PageProps) {
  const { username: rawUsername } = use(params);
  const username = rawUsername.toLowerCase();
  const toast = useToast();

  const [files, setFiles] = useState<FileItem[]>(() => filesCache[username] ?? []);
  const [loading, setLoading] = useState(() => !filesCache[username]);
  // This page's limits, from the server (a few pages have more room than the default)
  const [limits, setLimits] = useState<PageLimits>(() => limitsCache[username] ?? DEFAULT_LIMITS);
  const [preview, setPreview] = useState<{ file: FileItem; autoPrint: boolean } | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<FileItem[]>([]);
  const [replaceTarget, setReplaceTarget] = useState<FileItem | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [pastedUrl, setPastedUrl] = useState("");

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  // Cards are the default; a new key so everyone starts on the card view once.
  const [view, changeView] = usePreference<"list" | "grid">("wert-view-v2", "grid");
  const [selected, setSelected] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  // Items that just appeared (own upload or from the phone) get a short highlight.
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set());
  const [addressCopied, setAddressCopied] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const knownIds = useRef<Set<string> | null>(filesCache[username] ? new Set(filesCache[username].map((f) => f.id)) : null);
  const lastOwnUpload = useRef(0);

  const commit = useCallback(
    (next: FileItem[] | ((prev: FileItem[]) => FileItem[])) => {
      setFiles((prev) => {
        const value = typeof next === "function" ? next(prev) : next;
        filesCache[username] = value;
        return value;
      });
    },
    [username]
  );

  const loadFiles = useCallback(async () => {
    // Set when navigating away, so the page keeps its loading state instead of showing an empty list.
    let leaving = false;
    try {
      const res = await fetch("/api/files");
      if (res.status === 401) {
        // No session (typed URL or idle timeout): reopen via the homepage, which asks for the PIN if needed.
        leaving = true;
        reopenViaHome(username);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      // /api/files lists the files of the session's page, not of the name in the URL. If this browser
      // is signed in to another page, never show its files under this name: open this name properly.
      if (String(data.username ?? "").toLowerCase() !== username) {
        leaving = true;
        reopenViaHome(username);
        return;
      }
      rememberActiveUser(username);
      if (data.limits && typeof data.limits.maxBytes === "number") {
        limitsCache[username] = data.limits;
        setLimits(data.limits);
      }
      const fresh: FileItem[] = data.files || [];

      if (knownIds.current) {
        const arrived = fresh.filter((f) => !knownIds.current!.has(f.id));
        if (arrived.length > 0) {
          const ids = arrived.map((f) => f.id);
          setFreshIds((prev) => new Set([...prev, ...ids]));
          window.setTimeout(() => {
            setFreshIds((prev) => {
              const next = new Set(prev);
              ids.forEach((id) => next.delete(id));
              return next;
            });
          }, 1700);
        }
        // Announce files that arrived from elsewhere (e.g. the phone via QR)
        if (Date.now() - lastOwnUpload.current > 8000) {
          if (arrived.length === 1) toast.success("Item baru masuk", { description: arrived[0].display_name });
          else if (arrived.length > 1) toast.success(`${arrived.length} item baru masuk`);
        }
      }
      knownIds.current = new Set(fresh.map((f) => f.id));
      commit(fresh);
    } catch {
      // Keep showing cached data while offline.
    } finally {
      if (!leaving) setLoading(false);
    }
  }, [commit, toast, username]);

  const uploader = useUploader({
    onUploaded: () => {
      lastOwnUpload.current = Date.now();
      void loadFiles();
    },
  });
  const addFiles = uploader.add;

  // Initial load, realtime sync, and refresh when the tab becomes visible again
  useEffect(() => {
    // Deferred so state updates happen after the fetch, not during the effect.
    void Promise.resolve().then(loadFiles);
    const channel = supabaseClient
      .channel(`files-${username}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "files" }, () => void loadFiles())
      .subscribe();
    const onVisible = () => document.visibilityState === "visible" && void loadFiles();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      supabaseClient.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [loadFiles, username]);

  // Keyboard shortcuts, paste-to-upload, and page-wide drag & drop
  useEffect(() => {
    const isTyping = () => {
      const el = document.activeElement;
      return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement | null)?.isContentEditable;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !isTyping() && !document.querySelector('[aria-modal="true"]')) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape" && !document.querySelector('[aria-modal="true"]')) setSelected([]);
    };
    const onPaste = (e: ClipboardEvent) => {
      if (document.querySelector('[aria-modal="true"]')) return;
      const pastedFiles = e.clipboardData?.files;
      if (pastedFiles && pastedFiles.length > 0) {
        e.preventDefault();
        addFiles(pastedFiles);
        return;
      }
      if (isTyping()) return;
      const text = e.clipboardData?.getData("text")?.trim();
      if (text && /^https?:\/\/\S+$/i.test(text)) {
        e.preventDefault();
        setPastedUrl(text);
        setLinkOpen(true);
      }
    };
    const onDragEnter = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes("Files") && !document.querySelector('[aria-modal="true"]')) setDragging(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    window.addEventListener("dragenter", onDragEnter);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragenter", onDragEnter);
    };
  }, [addFiles]);

  /* ---------------- derived ---------------- */
  const counts = useMemo(() => {
    let links = 0;
    let images = 0;
    for (const f of files) {
      if (isLinkItem(f)) links++;
      else if (isImageExt(f.ext)) images++;
    }
    return { all: files.length, links, images, docs: files.length - links - images };
  }, [files]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter((f) => {
      if (q && !f.display_name.toLowerCase().includes(q) && !(f.ext || "").toLowerCase().includes(q)) return false;
      if (filter === "links") return isLinkItem(f);
      if (filter === "images") return !isLinkItem(f) && isImageExt(f.ext);
      if (filter === "docs") return !isLinkItem(f) && !isImageExt(f.ext);
      return true;
    });
  }, [files, query, filter]);

  const totalSize = files.reduce((sum, f) => sum + (isLinkItem(f) ? 0 : f.size_bytes || 0), 0);
  const storagePct = Math.min(100, (totalSize / limits.maxBytes) * 100);
  // Links count toward the limit too, as on the server
  const nearItemLimit = limits.maxItems != null && files.length >= limits.maxItems - 5;

  /* ---------------- actions ---------------- */
  const actions: FileActions = {
    onPreview: (file) => setPreview({ file, autoPrint: false }),
    onPrint: (file) => setPreview({ file, autoPrint: true }),
    onDelete: (file) => setDeleteTargets([file]),
    onReplace: (file) => setReplaceTarget(file),
    onRefresh: () => void loadFiles(),
    onOptimisticUpdate: (id, partial) => commit((prev) => prev.map((f) => (f.id === id ? { ...f, ...partial } : f))),
  };

  const confirmDelete = async () => {
    const ids = new Set(deleteTargets.map((f) => f.id));
    const previous = files;
    commit((prev) => prev.filter((f) => !ids.has(f.id)));
    setSelected((prev) => prev.filter((id) => !ids.has(id)));
    setDeleteTargets([]);
    const results = await Promise.allSettled(
      Array.from(ids).map((id) => fetch(`/api/files/${id}`, { method: "DELETE" }).then((r) => (r.ok ? r : Promise.reject())))
    );
    const failed = results.filter((r) => r.status === "rejected").length;
    if (failed > 0) {
      commit(previous);
      toast.error(failed === ids.size ? "Gagal menghapus" : `${failed} item gagal dihapus`, {
        description: "Periksa koneksi lalu coba lagi.",
      });
      void loadFiles();
    } else {
      toast.success(ids.size === 1 ? "Item dihapus" : `${ids.size} item dihapus`);
    }
  };

  const downloadSelected = () => {
    const targets = files.filter((f) => selected.includes(f.id) && !isLinkItem(f));
    targets.forEach((f, i) => {
      window.setTimeout(() => {
        const a = document.createElement("a");
        a.href = `/api/files/${f.id}/download`;
        a.setAttribute("download", "");
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, i * 400);
    });
  };

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${username}`);
      setAddressCopied(true);
      window.setTimeout(() => setAddressCopied(false), 2000);
    } catch {
      toast.error("Tidak bisa menyalin otomatis", { description: `Alamatnya: wert.web.id/${username}` });
    }
  };

  const toggleSelect = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const isEmpty = !loading && files.length === 0;
  const showToolbar = files.length > 3 || counts.links > 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar username={username} />

      <input
        ref={pickerRef}
        type="file"
        multiple
        accept={UPLOAD_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          if (e.target.files) uploader.add(e.target.files);
          e.target.value = "";
        }}
      />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-10">
        {/* Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <button
              type="button"
              onClick={copyAddress}
              className="pressable group inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-surface py-1 pl-3.5 pr-1 text-sm shadow-xs hover:border-border-strong/40"
              aria-label={`Salin alamat wert.web.id/${username}`}
            >
              <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
              <span className="truncate">
                <span className="text-muted-foreground">wert.web.id/</span>
                <span className="font-semibold">{username}</span>
              </span>
              <span
                className={cn(
                  "inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold transition-colors [&_svg]:size-3.5",
                  addressCopied
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface-muted text-muted-foreground group-hover:bg-brand-subtle group-hover:text-brand-subtle-foreground"
                )}
                aria-hidden
              >
                {addressCopied ? <Check /> : <Copy />}
                {addressCopied ? "Tersalin" : "Salin"}
              </span>
            </button>
            <span aria-live="polite" className="sr-only">
              {addressCopied ? "Alamat halaman tersalin" : ""}
            </span>
            <h1 className="mt-3 font-display text-[2rem] font-bold leading-tight tracking-[-0.03em] sm:text-[2.5rem]">File tugasmu</h1>
            {loading ? (
              <div className="mt-2 h-4 w-52 animate-pulse rounded bg-surface-sunken" />
            ) : isEmpty ? (
              <p className="mt-1.5 text-muted-foreground">Belum ada file. Tambahkan file pertamamu di bawah.</p>
            ) : (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
                <span className="tabular">
                  {nearItemLimit ? `${files.length} dari ${limits.maxItems} item` : `${files.length} item`} ·{" "}
                  {formatBytes(totalSize)} dari {formatBytes(limits.maxBytes)}
                </span>
                <div
                  role="meter"
                  aria-label="Ruang penyimpanan terpakai"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(storagePct)}
                  className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-sunken"
                >
                  <div
                    className={cn(
                      "h-full rounded-full",
                      storagePct >= 95 ? "bg-danger" : storagePct >= 80 ? "bg-warning-solid" : "bg-primary"
                    )}
                    style={{ width: `${Math.max(2, storagePct)}%` }}
                  />
                </div>
                {storagePct >= 80 && (
                  <span className="font-medium text-warning-text">Hampir penuh — hapus file yang sudah dicetak.</span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setQrOpen(true)}
              icon={<QrCode />}
              className={cn("max-lg:hidden", isEmpty && "hidden")}
            >
              Dari HP
            </Button>
            <Button variant="secondary" onClick={() => setLinkOpen(true)} icon={<Link2 />} className="max-sm:flex-1">
              Simpan tautan
            </Button>
            {!isEmpty && (
              <Button
                variant="primary"
                onClick={() => pickerRef.current?.click()}
                icon={<Plus />}
                className="max-sm:hidden"
              >
                Tambah file
              </Button>
            )}
          </div>
        </div>

        <UploadQueue
          items={uploader.items}
          onCancel={uploader.cancel}
          onRetry={uploader.retry}
          onClear={uploader.clearFinished}
          className="mt-6"
        />

        {/* Body */}
        {loading ? (
          <ul className="mt-8 divide-y divide-border rounded-xl border border-border bg-surface" aria-busy aria-label="Memuat file">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 p-3 sm:p-4">
                <span className="size-11 animate-pulse rounded-lg bg-surface-sunken" />
                <span className="flex-1 space-y-2">
                  <span className="block h-4 w-2/3 animate-pulse rounded bg-surface-sunken" />
                  <span className="block h-3 w-1/3 animate-pulse rounded bg-surface-sunken" />
                </span>
              </li>
            ))}
          </ul>
        ) : isEmpty ? (
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
            <Dropzone onFiles={uploader.add} className="lg:min-h-[420px]" />
            <section
              aria-labelledby="qr-heading"
              className="flex flex-col items-center rounded-2xl border border-border bg-surface p-6 text-center max-lg:hidden"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-brand-subtle text-brand-subtle-foreground">
                <Smartphone className="size-5" aria-hidden />
              </span>
              <h2 id="qr-heading" className="mt-3 font-display text-xl font-bold tracking-[-0.01em]">
                Atau kirim dari HP
              </h2>
              <p className="mt-1 max-w-[18rem] text-sm text-muted-foreground">
                Scan dengan kamera HP, pilih file, dan file langsung muncul di layar ini.
              </p>
              <QrPanel compact className="mt-5" />
            </section>
          </div>
        ) : (
          <>
            {showToolbar && (
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div role="group" aria-label="Saring item" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
                  {(
                    [
                      { id: "all", label: "Semua", n: counts.all },
                      { id: "docs", label: "Dokumen", n: counts.docs },
                      { id: "images", label: "Foto", n: counts.images },
                      { id: "links", label: "Tautan", n: counts.links },
                    ] as { id: Filter; label: string; n: number }[]
                  )
                    .filter((c) => c.id === "all" || c.n > 0)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={filter === c.id}
                        onClick={() => setFilter(c.id)}
                        className={cn(
                          "pressable inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium",
                          filter === c.id
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-surface text-muted-foreground hover:text-foreground hover:border-border-strong/50"
                        )}
                      >
                        {c.label}
                        <span className={cn("text-xs tabular", filter === c.id ? "text-background/70" : "text-subtle-foreground")}>
                          {c.n}
                        </span>
                      </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64 sm:flex-none">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground" aria-hidden />
                    <input
                      ref={searchRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Cari nama file"
                      aria-label="Cari file"
                      className="h-9 w-full rounded-lg border border-input bg-surface pl-9 pr-8 text-[16px] sm:text-sm placeholder:text-subtle-foreground focus:border-ring focus:outline-none focus:ring-[3px] focus:ring-ring/20 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {query ? (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Hapus pencarian"
                        className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-subtle-foreground hover:text-foreground"
                      >
                        <X className="size-4" />
                      </button>
                    ) : (
                      <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-border px-1.5 text-xs text-subtle-foreground max-sm:hidden">
                        /
                      </kbd>
                    )}
                  </div>
                  <div role="group" aria-label="Tampilan" className="flex rounded-lg border border-border bg-surface p-0.5 max-sm:hidden">
                    <IconButton
                      label="Tampilan daftar"
                      size="sm"
                      aria-pressed={view === "list"}
                      onClick={() => changeView("list")}
                      className={cn("size-8 rounded-md", view === "list" && "bg-surface-muted text-foreground")}
                    >
                      <List />
                    </IconButton>
                    <IconButton
                      label="Tampilan kartu"
                      size="sm"
                      aria-pressed={view === "grid"}
                      onClick={() => changeView("grid")}
                      className={cn("size-8 rounded-md", view === "grid" && "bg-surface-muted text-foreground")}
                    >
                      <LayoutGrid />
                    </IconButton>
                  </div>
                </div>
              </div>
            )}

            {visible.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-border-strong/40 px-6 py-12 text-center">
                <p className="font-semibold">Tidak ada yang cocok{query && ` dengan “${query}”`}</p>
                <p className="mt-1 text-sm text-muted-foreground">Coba kata lain atau tampilkan semua item.</p>
                <Button
                  variant="secondary"
                  className="mt-4"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  Tampilkan semua
                </Button>
              </div>
            ) : view === "list" ? (
              <ul
                aria-label="Daftar file"
                className={cn(
                  "divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-xs",
                  showToolbar ? "mt-4" : "mt-8"
                )}
              >
                {visible.map((file) => (
                  <FileRow
                    key={file.id}
                    file={file}
                    fresh={freshIds.has(file.id)}
                    selected={selected.includes(file.id)}
                    selectionMode={selected.length > 0}
                    onToggleSelect={toggleSelect}
                    {...actions}
                  />
                ))}
              </ul>
            ) : (
              // One card per row on phones, two on tablets, three on desktop.
              <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3", showToolbar ? "mt-4" : "mt-8")}>
                {visible.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    fresh={freshIds.has(file.id)}
                    selected={selected.includes(file.id)}
                    selectionMode={selected.length > 0}
                    onToggleSelect={toggleSelect}
                    {...actions}
                  />
                ))}
              </div>
            )}

            {view === "list" && <Dropzone variant="strip" onFiles={uploader.add} className="mt-4" />}
          </>
        )}

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <PrivacyNote />
          <Link href="/alat" className="font-semibold text-brand-text underline-offset-4 hover:underline">
            Perlu menggabung atau mengompres PDF? Buka Alat PDF
          </Link>
        </div>
      </main>

      {/* Mobile primary action */}
      {!isEmpty && !loading && selected.length === 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <Button variant="primary" size="lg" className="w-full" icon={<FileUp />} onClick={() => pickerRef.current?.click()}>
            Tambah file
          </Button>
        </div>
      )}

      {/* Bulk actions */}
      {selected.length > 0 && (
        <div
          role="region"
          aria-label="Aksi untuk item terpilih"
          className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-[480px] -translate-x-1/2 items-center gap-2 rounded-2xl border border-border bg-surface p-2 pl-4 shadow-lg animate-toast-in"
        >
          <span className="flex-1 text-sm font-semibold tabular">{selected.length} dipilih</span>
          <Button variant="secondary" size="sm" onClick={downloadSelected} icon={<Download />}>
            Unduh
          </Button>
          <Button
            variant="danger-soft"
            size="sm"
            icon={<Trash2 />}
            onClick={() => setDeleteTargets(files.filter((f) => selected.includes(f.id)))}
          >
            Hapus
          </Button>
          <IconButton label="Batal pilih" size="sm" onClick={() => setSelected([])}>
            <X />
          </IconButton>
        </div>
      )}

      {/* Page-wide drop target */}
      {dragging && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={(e) => {
            if (e.relatedTarget === null) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files.length) uploader.add(e.dataTransfer.files);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-6 backdrop-blur-sm animate-fade-in"
        >
          <div className="pointer-events-none flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-ring bg-surface px-12 py-10 text-center shadow-lg animate-pop-in">
            <SheetFan open />
            <p className="font-display text-2xl font-bold">Lepaskan untuk mengunggah</p>
            <p className="text-sm text-muted-foreground">File langsung masuk ke halaman @{username}.</p>
          </div>
        </div>
      )}

      {/* Dialogs */}
      <QrDialog open={qrOpen} onClose={() => setQrOpen(false)} username={username} />
      <AddLinkDialog
        open={linkOpen}
        initialUrl={pastedUrl}
        onClose={() => {
          setLinkOpen(false);
          setPastedUrl("");
        }}
        onSaved={() => {
          toast.success("Tautan disimpan");
          void loadFiles();
        }}
      />
      <PreviewDialog file={preview?.file ?? null} autoPrint={preview?.autoPrint} onClose={() => setPreview(null)} />
      <DeleteDialog
        files={deleteTargets}
        open={deleteTargets.length > 0}
        onClose={() => setDeleteTargets([])}
        onConfirm={confirmDelete}
      />
      <ReplaceDialog
        file={replaceTarget}
        onClose={() => setReplaceTarget(null)}
        onDone={() => {
          setReplaceTarget(null);
          toast.success("File diganti dengan versi baru");
          void loadFiles();
        }}
      />
    </div>
  );
}
