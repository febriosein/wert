"use client";

import { useState, type ReactNode } from "react";
import type { PdfSource } from "@/lib/tools/source";
import { PageThumb } from "./PageThumb";

export interface Size {
  /** Points. */
  w: number;
  h: number;
}

interface PageStageProps {
  source: PdfSource;
  /** 0-based page shown. */
  page: number;
  onPage: (page: number) => void;
  /** Said next to the page slider, about this page. */
  note?: ReactNode;
  /** Drawn on top of the page, in a box exactly as large as its paper. 1% of the box's container is `cqw`. */
  children?: (paper: Size) => ReactNode;
  /** The same, but behind the page's own content. */
  behind?: (paper: Size) => ReactNode;
}

/** One page, large, with what a tool is about to add to it. */
export function PageStage({ source, page, onPage, note, children, behind }: PageStageProps) {
  const [paper, setPaper] = useState<Size | null>(null);
  const under = paper && behind?.(paper);
  const over = paper && children?.(paper);
  // The sheet is centred in a square as wide as its longest side, like PageThumb draws it
  const box = paper && {
    width: `${(paper.w / Math.max(paper.w, paper.h)) * 100}%`,
    height: `${(paper.h / Math.max(paper.w, paper.h)) * 100}%`,
  };
  const frame = "pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden";
  return (
    <div className="mx-auto max-w-[34rem]">
      <div className="relative [container-type:inline-size]">
        {under && (
          <div className={`${frame} bg-white shadow-sm ring-1 ring-black/10`} style={box!}>
            {under}
          </div>
        )}
        <PageThumb source={source} page={page} detail={760} onSize={setPaper} clear={!!behind} />
        {over && (
          <div className={frame} style={box!}>
            {over}
          </div>
        )}
      </div>
      {source.pageCount > 1 && (
        <div className="mt-4">
          <label htmlFor="contoh" className="flex justify-between gap-3 text-sm">
            <span className="font-semibold">Contoh di halaman {page + 1}</span>
            <span className="text-right text-muted-foreground">{note}</span>
          </label>
          <input
            id="contoh"
            type="range"
            min={0}
            max={source.pageCount - 1}
            value={page}
            onChange={(e) => onPage(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--primary-strong)]"
          />
        </div>
      )}
    </div>
  );
}
