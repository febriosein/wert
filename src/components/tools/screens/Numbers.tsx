"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/field";
import { usePdfSources } from "@/hooks/usePdfSources";
import { formatNumber, mm, type NumberStyle } from "@/lib/tools/ops/pages";
import type { NumberFont, NumberOptions } from "@/lib/tools/ops/numbers";
import { runJob } from "@/lib/tools/run";
import type { PdfSource } from "@/lib/tools/source";
import { cn } from "@/lib/utils";
import { PageThumb } from "../PageThumb";
import { Workbench } from "../Workbench";
import { NumberField, SelectField } from "../controls";
import { FileLine, Opening } from "./shared";
import type { ScreenProps } from "./types";

const PATTERNS = ["{n}", "- {n} -", "Halaman {n}", "{n} / {total}", "Halaman {n} dari {total}"];
const FONT_CSS: Record<NumberFont, string> = { times: '"Times New Roman", Times, serif', helvetica: "Helvetica, Arial, sans-serif", courier: '"Courier New", Courier, monospace' };

export default function NumbersScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <Numbers {...props} source={sources[0]} />;
}

function Numbers({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const total = source.pageCount;
  const [pattern, setPattern] = useState("{n}");
  const [customPattern, setCustomPattern] = useState(false);
  const [style, setStyle] = useState<NumberStyle>("1");
  const [vertical, setVertical] = useState<NumberOptions["vertical"]>("bawah");
  const [horizontal, setHorizontal] = useState<NumberOptions["horizontal"]>("tengah");
  const [font, setFont] = useState<NumberFont>("times");
  const [size, setSize] = useState(12);
  const [margin, setMargin] = useState(15);
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(total);
  const [startAt, setStartAt] = useState(1);
  const [shown, setShown] = useState(0);
  const [paper, setPaper] = useState<{ w: number; h: number } | null>(null);

  const last = formatNumber(startAt + Math.max(0, to - from), style);
  const textFor = (page: number) => pattern.replaceAll("{n}", formatNumber(startAt + page - (from - 1), style)).replaceAll("{total}", last);
  const page = Math.min(shown, total - 1);
  const numbered = page >= from - 1 && page <= to - 1;
  const side = horizontal === "luar" ? (page % 2 === 0 ? "kanan" : "kiri") : horizontal;

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={!pattern.includes("{n}") ? "Tulisan harus memuat {n}, tempat nomornya muncul." : from > to ? "Halaman awal harus sebelum halaman akhir." : null}
      summary={`Halaman ${from} sampai ${to} diberi nomor ${formatNumber(startAt, style)} sampai ${last}.`}
      action="Tambah nomor"
      onAction={() =>
        start(async ({ signal }) => {
          const options: NumberOptions = { pattern, style, vertical, horizontal, font, size, margin, from: from - 1, to: to - 1, start: startAt };
          return { files: [{ name: `${source.name} - bernomor`, bytes: await runJob("number", { bytes: source.bytes, options }, { signal }), pages: total }] };
        })
      }
      options={
        <>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Letak</legend>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-surface-muted p-2">
              {(["atas", "bawah"] as const).map((v) =>
                (["kiri", "tengah", "kanan"] as const).map((h) => {
                  const on = vertical === v && (horizontal === h || (horizontal === "luar" && h === "kanan"));
                  return (
                    <button
                      key={v + h}
                      type="button"
                      aria-pressed={on}
                      aria-label={`${v} ${h}`}
                      onClick={() => {
                        setVertical(v);
                        setHorizontal(h);
                      }}
                      className={cn(
                        "flex h-9 items-center rounded-md border px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-ring",
                        h === "kiri" ? "justify-start" : h === "kanan" ? "justify-end" : "justify-center",
                        on ? "border-ring bg-brand-subtle text-brand-subtle-foreground" : "border-border bg-surface text-muted-foreground hover:border-border-strong/50"
                      )}
                    >
                      1
                    </button>
                  );
                })
              )}
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={horizontal === "luar"} onChange={(e) => setHorizontal(e.target.checked ? "luar" : "kanan")} className="size-4 accent-[var(--primary-strong)]" />
              Tepi luar, untuk cetak bolak-balik
            </label>
          </fieldset>
          <SelectField
            label="Tulisan"
            value={customPattern ? "custom" : pattern}
            onChange={(v) => {
              setCustomPattern(v === "custom");
              if (v !== "custom") setPattern(v);
            }}
            options={[...PATTERNS.map((p) => ({ value: p, label: p.replace("{n}", formatNumber(1, style)).replace("{total}", formatNumber(10, style)) })), { value: "custom", label: "Tulis sendiri" }]}
          />
          {customPattern && (
            <Field label="Tulisan sendiri" htmlFor="pola" hint="{n} jadi nomor halaman, {total} jadi nomor terakhir.">
              <Input id="pola" value={pattern} maxLength={60} onChange={(e) => setPattern(e.target.value)} className="h-10" />
            </Field>
          )}
          <SelectField<NumberStyle>
            label="Bentuk nomor"
            value={style}
            onChange={setStyle}
            options={[
              { value: "1", label: "1, 2, 3" },
              { value: "i", label: "i, ii, iii" },
              { value: "I", label: "I, II, III" },
              { value: "a", label: "a, b, c" },
              { value: "A", label: "A, B, C" },
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Dari halaman" value={from} onChange={(v) => { setFrom(v); setShown(v - 1); }} min={1} max={total} />
            <NumberField label="Sampai" value={to} onChange={setTo} min={1} max={total} />
            <NumberField label="Mulai dari angka" value={startAt} onChange={setStartAt} min={1} max={9999} />
            <NumberField label="Jarak tepi" value={margin} onChange={setMargin} min={3} max={50} suffix="mm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SelectField<NumberFont>
              label="Huruf"
              value={font}
              onChange={setFont}
              options={[
                { value: "times", label: "Times" },
                { value: "helvetica", label: "Arial" },
                { value: "courier", label: "Courier" },
              ]}
            />
            <NumberField label="Ukuran" value={size} onChange={setSize} min={6} max={48} suffix="pt" />
          </div>
        </>
      }
    >
      <FileLine source={source} />
      <div className="mx-auto max-w-[34rem]">
        <div className="relative [container-type:inline-size]">
          <PageThumb source={source} page={page} detail={760} onSize={setPaper} />
          {paper && numbered && (
            // Same geometry as the finished PDF: the sheet is centred in a square as wide as its longest side
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ width: `${(paper.w / Math.max(paper.w, paper.h)) * 100}%`, height: `${(paper.h / Math.max(paper.w, paper.h)) * 100}%` }}
            >
              <span
                className="absolute whitespace-pre leading-none text-black"
                style={{
                  fontFamily: FONT_CSS[font],
                  fontSize: `${(size / Math.max(paper.w, paper.h)) * 100}cqw`,
                  [vertical === "bawah" ? "bottom" : "top"]: `${((mm(margin) - (vertical === "bawah" ? size * 0.2 : size * 0.12)) / Math.max(paper.w, paper.h)) * 100}cqw`,
                  ...(side === "tengah" ? { left: "50%", transform: "translateX(-50%)" } : { [side === "kiri" ? "left" : "right"]: `${(mm(margin) / Math.max(paper.w, paper.h)) * 100}cqw` }),
                }}
              >
                {textFor(page)}
              </span>
            </div>
          )}
        </div>
        {total > 1 && (
          <div className="mt-4">
            <label htmlFor="contoh" className="flex justify-between text-sm">
              <span className="font-semibold">Contoh di halaman {page + 1}</span>
              <span className="text-muted-foreground">{numbered ? `Nomor ${formatNumber(startAt + page - (from - 1), style)}` : "Tanpa nomor"}</span>
            </label>
            <input id="contoh" type="range" min={0} max={total - 1} value={page} onChange={(e) => setShown(Number(e.target.value))} className="mt-2 w-full accent-[var(--primary-strong)]" />
          </div>
        )}
      </div>
    </Workbench>
  );
}
