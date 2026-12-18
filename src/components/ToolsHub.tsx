"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  X,
  ArrowUpRight,
  FileText,
  Image as ImageIcon,
  Presentation,
  FileSpreadsheet,
  Globe,
  Layers,
  Scissors,
  FileMinus,
  RotateCw,
  ArrowDownUp,
  Copy,
  Minimize2,
  Hash,
  PenLine,
  ScanText,
  Stamp,
  GitCompare,
  Zap,
  Signature,
  Lock,
  Unlock,
  EyeOff,
  FilePlus,
  FileOutput,
  FileImage,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  TOOL_TASKS,
  CATEGORY_LABEL,
  PROVIDER_LABEL,
  defaultProvider,
  searchTools,
  toolUrl,
  type PdfToolProvider,
  type ToolCategory,
  type ToolTask,
} from "@/lib/pdf-tools";
import type { FileKindKey } from "@/lib/file-types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  "word-ke-pdf": FileText,
  "foto-ke-pdf": ImageIcon,
  "ppt-ke-pdf": Presentation,
  "excel-ke-pdf": FileSpreadsheet,
  "web-ke-pdf": Globe,
  "buat-pdf": FilePlus,
  "pdf-ke-word": FileOutput,
  "pdf-ke-jpg": FileImage,
  "pdf-ke-ppt": Presentation,
  "pdf-ke-excel": FileSpreadsheet,
  "pdf-ke-pdfa": FileOutput,
  "ekstrak-gambar": FileImage,
  "gabung-pdf": Layers,
  "pisah-pdf": Scissors,
  "ambil-halaman": Copy,
  "hapus-halaman": FileMinus,
  "putar-halaman": RotateCw,
  "urutkan-halaman": ArrowDownUp,
  "tumpuk-pdf": Layers,
  "kompres-pdf": Minimize2,
  "nomor-halaman": Hash,
  "sunting-pdf": PenLine,
  "ocr-pdf": ScanText,
  "tanda-air": Stamp,
  "bandingkan-pdf": GitCompare,
  "optimasi-web": Zap,
  "tanda-tangan": Signature,
  "kunci-pdf": Lock,
  "buka-kunci-pdf": Unlock,
  "sensor-pdf": EyeOff,
};

const CATEGORY_TONE: Record<ToolCategory, string> = {
  to_pdf: "bg-ft-pdf-subtle text-ft-pdf-text",
  from_pdf: "bg-ft-doc-subtle text-ft-doc-text",
  organize: "bg-ft-slide-subtle text-ft-slide-text",
  edit: "bg-ft-sheet-subtle text-ft-sheet-text",
  security: "bg-ft-image-subtle text-ft-image-text",
};

const FOR_LABEL: Partial<Record<FileKindKey, string>> = {
  pdf: "PDF",
  doc: "Word",
  image: "foto",
  slide: "PowerPoint",
  sheet: "Excel",
  link: "tautan",
};

const CATEGORIES = Object.keys(CATEGORY_LABEL) as ToolCategory[];

export function ToolsHub() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState(params.get("q") ?? "");
  const category = (params.get("kategori") as ToolCategory | null) ?? null;
  const forKind = (params.get("untuk") as FileKindKey | null) ?? null;

  // Keep filters in the URL (shareable, survives refresh, Back works)
  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      if ((params.get("q") ?? "") !== query) setParam("q", query.trim() || null);
    }, 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (e.key === "/" && !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    let list = TOOL_TASKS;
    if (forKind) list = list.filter((t) => t.input.includes(forKind));
    if (category) list = list.filter((t) => t.category === category);
    return searchTools(list, query);
  }, [forKind, category, query]);

  const browsing = !query.trim() && !category && !forKind;
  const popular = TOOL_TASKS.filter((t) => t.popular);

  const reset = () => {
    setQuery("");
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <div className="max-w-[44rem]">
        <h1 className="font-display text-[2rem] font-bold leading-tight tracking-[-0.03em] sm:text-[2.75rem]">Alat PDF</h1>
        <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">
          Rapikan file sebelum dicetak: gabung, kompres, ubah Word ke PDF, beri nomor halaman. Alat dibuka di situs{" "}
          <strong className="font-semibold text-foreground">iLovePDF</strong> atau{" "}
          <strong className="font-semibold text-foreground">PDF24</strong> — gratis, di tab baru.
        </p>
      </div>

      {/* Search */}
      <div className="relative mt-7 max-w-[44rem]">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-subtle-foreground" aria-hidden />
        <input
          ref={searchRef}
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results[0]) window.open(toolUrl(results[0]), "_blank", "noopener,noreferrer");
            if (e.key === "Escape" && query) setQuery("");
          }}
          placeholder="Mau apa? Contoh: gabung, kompres, word ke pdf"
          aria-label="Cari alat"
          aria-describedby="tools-count"
          className="h-14 w-full rounded-2xl border border-input bg-surface pl-12 pr-12 text-[16px] shadow-sm placeholder:text-subtle-foreground focus:border-ring focus:outline-none focus:ring-4 focus:ring-ring/15 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-subtle-foreground hover:bg-surface-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {forKind && (
          <button
            type="button"
            onClick={() => setParam("untuk", null)}
            className="pressable inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground pl-3.5 pr-2.5 text-sm font-medium text-background"
          >
            Untuk file {FOR_LABEL[forKind] ?? forKind}
            <X className="size-4" aria-label="hapus saringan" />
          </button>
        )}
        <div role="group" aria-label="Kategori" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
          <button
            type="button"
            aria-pressed={!category}
            onClick={() => setParam("kategori", null)}
            className={chipClass(!category)}
          >
            Semua
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setParam("kategori", category === c ? null : c)}
              className={chipClass(category === c)}
            >
              {CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
      </div>

      <p id="tools-count" className="sr-only" aria-live="polite">
        {results.length} alat ditemukan
      </p>

      {browsing ? (
        <>
          <ToolSection title="Paling sering dipakai" tools={popular} featured />
          {CATEGORIES.map((c) => (
            <ToolSection key={c} title={CATEGORY_LABEL[c]} tools={TOOL_TASKS.filter((t) => t.category === c && !t.popular)} />
          ))}
        </>
      ) : results.length > 0 ? (
        <ToolGrid tools={results} className="mt-8" />
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-border-strong/40 px-6 py-14 text-center">
          <p className="font-semibold">Belum ada alat untuk “{query}”</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Coba kata lain seperti <em>gabung</em>, <em>kompres</em>, <em>putar</em>, atau <em>tanda tangan</em>.
          </p>
          <Button variant="secondary" className="mt-4" onClick={reset}>
            Lihat semua alat
          </Button>
        </div>
      )}

      <div className="mt-14 rounded-2xl border border-border bg-surface p-5 text-sm leading-relaxed text-muted-foreground sm:p-6">
        <p className="font-semibold text-foreground">Cara memakai bersama wert</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Unduh file dari halamanmu, lalu buka alat yang kamu butuhkan.</li>
          <li>Unggah file di situs alat tersebut, proses, lalu unduh hasilnya.</li>
          <li>Kembali ke halamanmu dan tambahkan file hasilnya untuk dicetak.</li>
        </ol>
        <p className="mt-3 text-[13px]">
          iLovePDF dan PDF24 adalah layanan pihak ketiga dengan kebijakan privasinya sendiri. Hindari mengunggah dokumen yang
          sangat pribadi.
        </p>
      </div>
    </div>
  );
}

function chipClass(active: boolean) {
  return cn(
    "pressable inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium",
    active
      ? "border-foreground bg-foreground text-background"
      : "border-border bg-surface text-muted-foreground hover:border-border-strong/50 hover:text-foreground"
  );
}

function ToolSection({ title, tools, featured }: { title: string; tools: ToolTask[]; featured?: boolean }) {
  if (tools.length === 0) return null;
  return (
    <section className="mt-12" aria-label={title}>
      <h2 className="font-display text-xl font-bold tracking-[-0.01em]">{title}</h2>
      <ToolGrid tools={tools} featured={featured} className="mt-4" />
    </section>
  );
}

function ToolGrid({ tools, featured, className }: { tools: ToolTask[]; featured?: boolean; className?: string }) {
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3", featured && "lg:grid-cols-4", className)}>
      {tools.map((t) => (
        <li key={t.id}>
          <ToolCard tool={t} />
        </li>
      ))}
    </ul>
  );
}

function ToolCard({ tool }: { tool: ToolTask }) {
  const Icon = ICONS[tool.id] ?? FileText;
  const main = defaultProvider(tool);
  const others = (Object.keys(tool.providers) as PdfToolProvider[]).filter((p) => p !== main);

  return (
    <div className="group relative flex h-full gap-3.5 rounded-xl border border-border bg-surface p-4 transition-[border-color,box-shadow] duration-150 [@media(hover:hover)]:hover:border-border-strong/40 [@media(hover:hover)]:hover:shadow-md">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", CATEGORY_TONE[tool.category])}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <a
          href={toolUrl(tool, main)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start justify-between gap-2 font-semibold leading-snug outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-ring"
        >
          <span>{tool.title}</span>
          <ArrowUpRight
            className="mt-0.5 size-4 shrink-0 text-subtle-foreground transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
            aria-hidden
          />
          <span className="sr-only">(buka di {PROVIDER_LABEL[main]}, tab baru)</span>
        </a>
        <p className="mt-1 text-sm leading-snug text-muted-foreground">{tool.description}</p>
        <p className="mt-2.5 text-xs text-subtle-foreground">
          di {PROVIDER_LABEL[main]}
          {others.map((p) => (
            <span key={p}>
              {" · "}
              <a
                href={toolUrl(tool, p)}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 font-medium text-brand-text underline-offset-2 hover:underline"
              >
                atau {PROVIDER_LABEL[p]}
              </a>
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}
