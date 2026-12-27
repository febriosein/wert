"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, X } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { usePdfSources } from "@/hooks/usePdfSources";
import type { MergeItem, MergeOptions } from "@/lib/tools/ops/document";
import { runJob } from "@/lib/tools/run";
import type { PdfSource } from "@/lib/tools/source";
import { cn, formatBytes } from "@/lib/utils";
import { OrderGrid, pagesOf, type GridPage } from "../PageGrid";
import { PageThumb } from "../PageThumb";
import { SortableGrid, moveItem } from "../SortableGrid";
import { ToolDrop } from "../ToolDrop";
import { Workbench } from "../Workbench";
import { Choice, SelectField, ToggleRow } from "../controls";
import { GROUP_COLORS, Opening } from "./shared";
import type { ScreenProps } from "./types";

const ACCEPT = ".pdf,.jpg,.jpeg,.png,.heic,.webp";
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

export default function MergeScreen({ files, job, start, cancel }: ScreenProps) {
  const { sources, opening, errors, add, remove } = usePdfSources(files);
  // Order as the user arranged it; files opened later go to the end
  const [order, setOrder] = useState<string[]>([]);
  const [mode, setMode] = useState<"file" | "halaman">("file");
  const [custom, setCustom] = useState<GridPage[] | null>(null);
  const [paper, setPaper] = useState<MergeOptions["paper"]>("asli");
  const [duplex, setDuplex] = useState(false);

  const known = order.filter((id) => sources.some((s) => s.id === id));
  const list = [...known.map((id) => sources.find((s) => s.id === id)!), ...sources.filter((s) => !known.includes(s.id))];
  const pages = custom
    ? [...custom.filter((p) => list.includes(p.source)), ...list.filter((s) => !custom.some((p) => p.source === s)).flatMap(pagesOf)]
    : list.flatMap(pagesOf);
  const colorOf = (p: GridPage) => (list.length > 1 ? GROUP_COLORS[sources.indexOf(p.source) % GROUP_COLORS.length] : "bg-surface-muted");

  const items: MergeItem[] =
    mode === "halaman"
      ? pages.map((p) => ({ source: list.indexOf(p.source), page: p.page }))
      : list.flatMap((s, i) => [
          ...Array.from({ length: s.pageCount }, (_, page): MergeItem => ({ source: i, page })),
          // The next document starts on a new sheet when printed on both sides
          ...(duplex && s.pageCount % 2 && i < list.length - 1 ? (["blank"] as const) : []),
        ]);
  const blanks = items.filter((i) => i === "blank").length;
  const move = (from: number, to: number) => setOrder(moveItem(list.map((s) => s.id), from, to));

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={opening ? "Menunggu semua file terbuka." : list.length === 0 ? "Tambahkan file dulu." : mode === "file" && list.length < 2 ? "Tambahkan minimal satu file lagi." : items.length === 0 ? "Belum ada halaman tersisa." : null}
      summary={`${list.length} file jadi satu PDF, ${items.length} halaman${blanks ? ` (${blanks} kosong)` : ""}.`}
      action="Gabungkan"
      onAction={() =>
        start(async ({ progress, signal }) => ({
          files: [
            {
              name: `${list[0].name} - gabungan`,
              bytes: await runJob("merge", { sources: list.map((s) => s.bytes), items, options: { paper } }, { onProgress: progress, signal }),
              pages: items.length,
            },
          ],
        }))
      }
      options={
        <>
          <Choice
            legend="Susun menurut"
            columns={2}
            value={mode}
            onChange={(m) => {
              setMode(m);
              setCustom(m === "halaman" ? list.flatMap(pagesOf) : null);
            }}
            options={[
              { value: "file", label: "File" },
              { value: "halaman", label: "Halaman" },
            ]}
          />
          <SelectField
            label="Ukuran kertas"
            value={paper}
            onChange={setPaper}
            options={[
              { value: "asli", label: "Biarkan seperti aslinya" },
              { value: "pertama", label: "Samakan dengan halaman pertama" },
              { value: "a4", label: "Samakan ke A4" },
              { value: "f4", label: "Samakan ke F4 / Folio" },
              { value: "letter", label: "Samakan ke Letter" },
            ]}
          />
          {mode === "file" && (
            <ToggleRow
              label="Untuk cetak bolak-balik"
              hint="Tiap file mulai di lembar baru: ditambah halaman kosong kalau jumlahnya ganjil."
              checked={duplex}
              onChange={setDuplex}
            />
          )}
        </>
      }
    >
      <Opening opening={opening} errors={errors} empty={sources.length === 0} />
      {mode === "file" ? (
        <SortableGrid items={list} idOf={(s) => s.id} nameOf={(s) => s.name} onMove={move} layout="list" className="space-y-2">
          {(s, i) => <FileRow source={s} index={i} count={list.length} onMove={move} onRemove={() => remove(s.id)} />}
        </SortableGrid>
      ) : (
        <OrderGrid
          pages={pages}
          colorOf={colorOf}
          onMove={(from, to) => setCustom(moveItem(pages, from, to))}
          onRemove={(i) => {
            const left = pages.filter((_, k) => k !== i);
            setCustom(left);
            if (!left.some((p) => p.source === pages[i].source)) remove(pages[i].source.id);
          }}
        />
      )}
      <ToolDrop compact multiple accept={ACCEPT} kinds={["pdf", "image"]} what="PDF atau foto" onPick={add} className="mt-3" />
    </Workbench>
  );
}

function FileRow({ source, index, count, onMove, onRemove }: { source: PdfSource; index: number; count: number; onMove: (from: number, to: number) => void; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5">
      <GripVertical className="size-4 shrink-0 text-subtle-foreground" aria-hidden />
      <PageThumb source={source} page={0} detail={96} className="w-14 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{source.name}</p>
        <p className="text-[13px] text-muted-foreground tabular">
          {source.pageCount} halaman · {formatBytes(source.size)}
        </p>
      </div>
      <div className={cn("flex shrink-0")} onMouseDown={stop} onTouchStart={stop} onKeyDown={stop}>
        <IconButton label={`Naikkan ${source.name}`} size="sm" disabled={index === 0} onClick={() => onMove(index, index - 1)}>
          <ArrowUp />
        </IconButton>
        <IconButton label={`Turunkan ${source.name}`} size="sm" disabled={index === count - 1} onClick={() => onMove(index, index + 1)}>
          <ArrowDown />
        </IconButton>
        <IconButton label={`Buang ${source.name}`} size="sm" variant="danger-soft" onClick={onRemove}>
          <X />
        </IconButton>
      </div>
    </div>
  );
}
