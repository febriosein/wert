"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/field";
import { usePdfSources } from "@/hooks/usePdfSources";
import { ToolError } from "@/lib/tools/ops/errors";
import { parseRanges } from "@/lib/tools/ops/pages";
import type { SplitRule } from "@/lib/tools/ops/split";
import { runJob } from "@/lib/tools/run";
import type { PdfSource } from "@/lib/tools/source";
import { ViewGrid, pagesOf } from "../PageGrid";
import { Workbench } from "../Workbench";
import { Choice, NumberField, ToggleRow } from "../controls";
import { FileLine, GROUP_COLORS, Opening } from "./shared";
import type { ScreenProps } from "./types";

type By = SplitRule["by"];
const MB = 1024 * 1024;

export default function SplitScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <Split {...props} source={sources[0]} />;
}

function Split({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const total = source.pageCount;
  const [pages] = useState(() => pagesOf(source));
  const [by, setBy] = useState<By>("every");
  const [n, setN] = useState(1);
  const [text, setText] = useState("");
  const [mb, setMb] = useState(2);
  const [onlyWide, setOnlyWide] = useState(true);
  const [rightFirst, setRightFirst] = useState(false);

  let ranges: number[][] = [];
  let rangeError: string | null = null;
  if (by === "ranges" && text.trim()) {
    try {
      ranges = parseRanges(text, total);
    } catch (err) {
      rangeError = err instanceof ToolError ? err.message : null;
    }
  }

  const fileOf = (page: number): number | null => {
    if (by === "every") return Math.floor(page / n);
    if (by === "parity") return page % 2;
    if (by === "ranges") {
      const i = ranges.findIndex((r) => r.includes(page));
      return i < 0 ? null : i;
    }
    return 0;
  };
  const grouped = by === "every" || by === "parity" || by === "ranges";
  const count = by === "every" ? Math.ceil(total / n) : by === "parity" ? 2 : ranges.length;

  const rule = (): SplitRule => {
    if (by === "every") return { by, n };
    if (by === "ranges") return { by, ranges };
    if (by === "size") return { by, maxBytes: Math.round(mb * MB) };
    if (by === "halves") return { by, onlyWide, rightFirst };
    return { by: "parity" };
  };

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={
        by === "ranges" && (rangeError || ranges.length === 0)
          ? "Tulis halaman untuk tiap file, dipisah koma."
          : total < 2 && by !== "halves"
            ? "PDF ini hanya punya satu halaman."
            : by === "every" && n >= total
              ? `Isi kurang dari ${total} supaya PDF-nya terbagi.`
              : null
      }
      summary={
        by === "halves" ? "Hasilnya satu PDF dengan halaman yang sudah dibelah." : by === "size" ? `Dibagi supaya tiap file paling besar ${String(mb).replace(".", ",")} MB.` : `Hasilnya ${count} file.`
      }
      action={by === "halves" ? "Belah halaman" : "Pisahkan"}
      onAction={() =>
        start(async ({ progress, signal }) => {
          const files = await runJob("split", { bytes: source.bytes, rule: rule(), baseName: source.name }, { onProgress: progress, signal });
          const over = by === "size" ? files.filter((f) => f.bytes.length > mb * MB).length : 0;
          return { files, warning: over ? `${over} halaman lebih besar dari batas itu sendirian, jadi filenya tetap lebih besar. Coba Kompres PDF dulu.` : undefined };
        })
      }
      optionsFirst
      options={
        <>
          <Choice<By>
            legend="Cara memisahkan"
            value={by}
            onChange={setBy}
            options={[
              { value: "every", label: "Setiap beberapa halaman" },
              { value: "ranges", label: "Rentang yang kutentukan" },
              { value: "parity", label: "Halaman ganjil dan genap" },
              { value: "size", label: "Ukuran file maksimum" },
              { value: "halves", label: "Belah halaman jadi dua", hint: "Untuk hasil scan buku terbuka" },
            ]}
          />
          {by === "every" && <NumberField label="Halaman per file" value={n} onChange={setN} min={1} max={Math.max(1, total - 1)} />}
          {by === "ranges" && (
            <Field label="Halaman tiap file" htmlFor="rentang" hint="Tiap bagian setelah koma jadi satu file. Contoh: 1-3, 4-8, 9" error={rangeError}>
              <Input id="rentang" value={text} onChange={(e) => setText(e.target.value)} placeholder="1-3, 4-8" autoComplete="off" aria-invalid={!!rangeError} className="h-10" />
            </Field>
          )}
          {by === "size" && <NumberField label="Ukuran maksimum per file" value={mb} onChange={setMb} min={0.1} max={50} step={0.1} suffix="MB" />}
          {by === "halves" && (
            <>
              <ToggleRow label="Hanya halaman mendatar" hint="Sampul dan halaman tegak dibiarkan utuh." checked={onlyWide} onChange={setOnlyWide} />
              <ToggleRow label="Bagian kanan lebih dulu" checked={rightFirst} onChange={setRightFirst} />
            </>
          )}
        </>
      }
    >
      <FileLine source={source} />
      <ViewGrid
        pages={pages}
        labelOf={(i) => {
          if (!grouped) return "";
          const f = fileOf(i);
          return f === null ? null : by === "parity" ? (f ? "Genap" : "Ganjil") : `File ${f + 1}`;
        }}
        colorOf={(i) => {
          const f = grouped ? fileOf(i) : null;
          return f === null ? "bg-surface-muted" : GROUP_COLORS[f % GROUP_COLORS.length];
        }}
      />
    </Workbench>
  );
}
