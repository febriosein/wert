"use client";

import { useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import type { PdfSource } from "@/lib/tools/source";
import { cn } from "@/lib/utils";
import { PageThumb } from "./PageThumb";
import { SortableGrid } from "./SortableGrid";

export interface GridPage {
  key: string;
  source: PdfSource;
  /** 0-based. */
  page: number;
  rotate: number;
}

export const pagesOf = (source: PdfSource): GridPage[] =>
  Array.from({ length: source.pageCount }, (_, page) => ({ key: `${source.id}:${page}`, source, page, rotate: 0 }));

const GRID = "grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4";

const nameOf = (p: GridPage) => `Halaman ${p.page + 1}`;

/** Pages to choose from. Shift+click selects everything in between. */
export function PickGrid({
  pages,
  picked,
  onChange,
  tone = "keep",
}: {
  pages: GridPage[];
  picked: Set<number>;
  onChange: (picked: Set<number>) => void;
  /** "drop" marks chosen pages as going away. */
  tone?: "keep" | "drop";
}) {
  const last = useRef<number | null>(null);
  const toggle = (i: number, range: boolean) => {
    const next = new Set(picked);
    const on = !picked.has(i);
    const from = range && last.current !== null ? last.current : i;
    for (let k = Math.min(from, i); k <= Math.max(from, i); k++) {
      if (on) next.add(k);
      else next.delete(k);
    }
    last.current = i;
    onChange(next);
  };
  return (
    <ul className={GRID}>
      {pages.map((p, i) => {
        const on = picked.has(i);
        return (
          <li key={p.key}>
            <button
              type="button"
              aria-pressed={on}
              aria-label={nameOf(p)}
              onClick={(e) => toggle(i, e.shiftKey)}
              className={cn(
                "relative block w-full select-none rounded-xl border-2 p-2 pb-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                !on && "border-transparent bg-surface-muted hover:border-border-strong/40",
                on && tone === "keep" && "border-ring bg-brand-subtle",
                on && tone === "drop" && "border-danger bg-danger-subtle"
              )}
            >
              <PageThumb source={p.source} page={p.page} rotate={p.rotate} className={cn(on && tone === "drop" && "opacity-40")} />
              <PageNumber>{p.page + 1}</PageNumber>
              {on && (
                <span className={cn("absolute right-2 top-2 grid size-7 place-items-center rounded-full text-white shadow-sm", tone === "drop" ? "bg-danger" : "bg-primary-strong dark:text-primary-foreground")}>
                  {tone === "drop" ? <Trash2 className="size-4" aria-hidden /> : <Check className="size-4" aria-hidden />}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const PageNumber = ({ children }: { children: ReactNode }) => (
  <span className="mt-1 block text-center text-[13px] font-medium text-muted-foreground tabular">{children}</span>
);

/** Pages that can be turned one by one. */
export function TurnGrid({ pages, onTurn }: { pages: GridPage[]; onTurn: (index: number, by: number) => void }) {
  return (
    <ul className={GRID}>
      {pages.map((p, i) => (
        <li key={p.key} className="rounded-xl bg-surface-muted p-2 pb-1">
          <PageThumb source={p.source} page={p.page} rotate={p.rotate} />
          <div className="mt-1 flex items-center justify-between">
            <IconButton label={`Putar halaman ${p.page + 1} ke kiri`} size="sm" onClick={() => onTurn(i, -90)}>
              <RotateCcw />
            </IconButton>
            <span className={cn("text-[13px] font-medium tabular", p.rotate % 360 ? "text-brand-text" : "text-muted-foreground")}>{p.page + 1}</span>
            <IconButton label={`Putar halaman ${p.page + 1} ke kanan`} size="sm" onClick={() => onTurn(i, 90)}>
              <RotateCw />
            </IconButton>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Pages that can be dragged, or moved with the arrow buttons. */
export function OrderGrid({
  pages,
  onMove,
  onRemove,
  colorOf,
}: {
  pages: GridPage[];
  onMove: (from: number, to: number) => void;
  onRemove?: (index: number) => void;
  /** Background class per page, e.g. to tell files apart. */
  colorOf?: (page: GridPage) => string;
}) {
  // Buttons inside a draggable card must not start a drag
  const still = { onMouseDown: stop, onTouchStart: stop, onKeyDown: stop };
  return (
    <SortableGrid items={pages} idOf={(p) => p.key} nameOf={(p) => `${nameOf(p)} dari ${p.source.name}`} onMove={onMove} className={GRID}>
      {(p, i) => (
        <div className={cn("relative rounded-xl p-2 pb-1", colorOf?.(p) ?? "bg-surface-muted")}>
          <PageThumb source={p.source} page={p.page} rotate={p.rotate} />
          <div className="mt-1 flex items-center justify-between" {...still}>
            <IconButton label={`Geser halaman ${p.page + 1} ke depan`} size="sm" disabled={i === 0} onClick={() => onMove(i, i - 1)}>
              <ArrowLeft />
            </IconButton>
            <span className="text-[13px] font-medium text-muted-foreground tabular">{p.page + 1}</span>
            <IconButton label={`Geser halaman ${p.page + 1} ke belakang`} size="sm" disabled={i === pages.length - 1} onClick={() => onMove(i, i + 1)}>
              <ArrowRight />
            </IconButton>
          </div>
          {onRemove && (
            <span className="absolute right-1.5 top-1.5" {...still}>
              <IconButton label={`Buang halaman ${p.page + 1} dari ${p.source.name}`} variant="secondary" size="sm" onClick={() => onRemove(i)}>
                <Trash2 />
              </IconButton>
            </span>
          )}
        </div>
      )}
    </SortableGrid>
  );
}

const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

/** Pages just to look at, each with a label. */
export function ViewGrid({ pages, labelOf, colorOf }: { pages: GridPage[]; /** null: the page is left out. */ labelOf: (index: number) => string | null; colorOf: (index: number) => string }) {
  return (
    <ul className={GRID}>
      {pages.map((p, i) => {
        const label = labelOf(i);
        return (
          <li key={p.key} className={cn("relative rounded-xl p-2 pb-1 transition-colors", colorOf(i), label === null && "opacity-45")}>
            <PageThumb source={p.source} page={p.page} />
            <PageNumber>{p.page + 1}</PageNumber>
            {label && <span className="absolute left-2 top-2 rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background shadow-sm">{label}</span>}
          </li>
        );
      })}
    </ul>
  );
}
