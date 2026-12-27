"use client";

import { useState } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { usePdfSources } from "@/hooks/usePdfSources";
import { ToolError } from "@/lib/tools/ops/errors";
import { formatPages, parsePages } from "@/lib/tools/ops/pages";
import { runJob } from "@/lib/tools/run";
import type { PdfSource } from "@/lib/tools/source";
import { OrderGrid, PickGrid, TurnGrid, pagesOf } from "../PageGrid";
import { moveItem } from "../SortableGrid";
import { Workbench } from "../Workbench";
import { FileLine, Opening, QuickButton } from "./shared";
import type { ScreenProps } from "./types";

/** Take, delete, turn and reorder pages: four tools on one document. */
export default function PagesScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  const source = sources[0];
  if (!source) return <Opening opening={opening} errors={errors} empty />;
  if (props.toolId === "putar-halaman") return <Turn {...props} source={source} />;
  if (props.toolId === "urutkan-halaman") return <Reorder {...props} source={source} />;
  return <Pick {...props} source={source} drop={props.toolId === "hapus-halaman"} />;
}

type Props = ScreenProps & { source: PdfSource };

function Pick({ source, drop, job, start, cancel }: Props & { drop: boolean }) {
  const [pages] = useState(() => pagesOf(source));
  const [picked, setPicked] = useState<Set<number>>(() => new Set());
  const [text, setText] = useState("");
  const [textError, setTextError] = useState<string | null>(null);
  const total = pages.length;
  const kept = drop ? total - picked.size : picked.size;

  const choose = (next: Set<number>) => {
    setPicked(next);
    setText(formatPages([...next]));
    setTextError(null);
  };
  const type = (value: string) => {
    setText(value);
    if (!value.trim()) {
      setPicked(new Set());
      setTextError(null);
      return;
    }
    try {
      setPicked(new Set(parsePages(value, total)));
      setTextError(null);
    } catch (err) {
      setTextError(err instanceof ToolError ? err.message : null);
    }
  };
  const every = (test: (i: number) => boolean) => choose(new Set(pages.map((_, i) => i).filter(test)));

  const blocked = textError
    ? "Perbaiki dulu nomor halamannya."
    : picked.size === 0
      ? drop
        ? "Klik halaman yang mau dibuang."
        : "Klik halaman yang mau diambil."
      : kept === 0
        ? "Minimal satu halaman harus tersisa."
        : null;

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={blocked}
      summary={drop ? `${picked.size} halaman dibuang, ${kept} tersisa.` : `${kept} dari ${total} halaman diambil.`}
      action={drop ? "Hapus halaman" : "Ambil halaman"}
      onAction={() =>
        start(async ({ signal }) => {
          const choices = pages.map((_, i) => i).filter((i) => picked.has(i) !== drop);
          const bytes = await runJob("arrange", { bytes: source.bytes, choices: choices.map((page) => ({ page })) }, { signal });
          return { files: [{ name: drop ? source.name : `${source.name} - hal ${formatPages(choices)}`, bytes, pages: choices.length }] };
        })
      }
      optionsFirst
      options={
        <Field label={drop ? "Halaman yang dibuang" : "Halaman yang diambil"} htmlFor="halaman" hint="Contoh: 1-3, 7. Atau klik halamannya; Shift+klik untuk sekaligus banyak." error={textError}>
          <Input id="halaman" value={text} onChange={(e) => type(e.target.value)} placeholder="1-3, 7" inputMode="text" autoComplete="off" aria-invalid={!!textError} className="h-10" />
        </Field>
      }
    >
      <FileLine source={source}>
        <QuickButton onClick={() => every((i) => i % 2 === 0)}>Ganjil</QuickButton>
        <QuickButton onClick={() => every((i) => i % 2 === 1)}>Genap</QuickButton>
        {!drop && <QuickButton onClick={() => every(() => true)}>Semua</QuickButton>}
        <QuickButton onClick={() => every((i) => !picked.has(i))}>Balik pilihan</QuickButton>
        {picked.size > 0 && <QuickButton onClick={() => choose(new Set())}>Kosongkan</QuickButton>}
      </FileLine>
      <PickGrid pages={pages} picked={picked} onChange={choose} tone={drop ? "drop" : "keep"} />
    </Workbench>
  );
}

function Turn({ source, job, start, cancel }: Props) {
  const [pages, setPages] = useState(() => pagesOf(source));
  const changed = pages.filter((p) => p.rotate % 360).length;
  const turn = (test: (i: number) => boolean, by: number) => setPages((prev) => prev.map((p, i) => (test(i) ? { ...p, rotate: p.rotate + by } : p)));
  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={changed ? null : "Putar minimal satu halaman."}
      summary={`${changed} halaman diputar.`}
      action="Simpan putaran"
      onAction={() =>
        start(async ({ signal }) => {
          const choices = pages.map((p) => ({ page: p.page, rotate: p.rotate }));
          return { files: [{ name: source.name, bytes: await runJob("arrange", { bytes: source.bytes, choices }, { signal }), pages: pages.length }] };
        })
      }
      optionsFirst
      options={
        <div className="space-y-4">
          {(
            [
              ["Semua halaman", () => true],
              ["Halaman ganjil", (i: number) => i % 2 === 0],
              ["Halaman genap", (i: number) => i % 2 === 1],
            ] as [string, (i: number) => boolean][]
          ).map(([label, test]) => (
            <div key={label}>
              <p className="mb-1.5 text-sm font-semibold">{label}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" icon={<RotateCcw />} onClick={() => turn(test, -90)}>
                  Ke kiri
                </Button>
                <Button size="sm" icon={<RotateCw />} onClick={() => turn(test, 90)}>
                  Ke kanan
                </Button>
              </div>
            </div>
          ))}
        </div>
      }
    >
      <FileLine source={source}>{changed > 0 && <QuickButton onClick={() => setPages(pagesOf(source))}>Kembalikan semua</QuickButton>}</FileLine>
      <TurnGrid pages={pages} onTurn={(i, by) => turn((k) => k === i, by)} />
    </Workbench>
  );
}

function Reorder({ source, job, start, cancel }: Props) {
  const [pages, setPages] = useState(() => pagesOf(source));
  const changed = pages.some((p, i) => p.page !== i);
  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={changed ? null : "Seret halaman ke tempat yang benar. Di HP, tahan sebentar lalu geser."}
      summary="Urutan halaman sudah diubah."
      action="Simpan urutan"
      onAction={() =>
        start(async ({ signal }) => ({
          files: [
            {
              name: source.name,
              bytes: await runJob("arrange", { bytes: source.bytes, choices: pages.map(({ page }) => ({ page })) }, { signal }),
              pages: pages.length,
            },
          ],
        }))
      }
    >
      <FileLine source={source}>
        <QuickButton onClick={() => setPages((prev) => [...prev].reverse())}>Balik urutan</QuickButton>
        {changed && <QuickButton onClick={() => setPages(pagesOf(source))}>Kembalikan</QuickButton>}
      </FileLine>
      <OrderGrid pages={pages} onMove={(from, to) => setPages((prev) => moveItem(prev, from, to))} />
    </Workbench>
  );
}
