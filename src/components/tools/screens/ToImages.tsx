"use client";

import { useEffect, useState } from "react";
import { usePdfSources } from "@/hooks/usePdfSources";
import { drawPages, reachableDpi } from "@/lib/tools/engine/raster";
import type { PdfSource } from "@/lib/tools/source";
import { PickGrid, pagesOf } from "../PageGrid";
import { PageField, usePagePicker } from "../PagePicker";
import { Workbench } from "../Workbench";
import { Choice, SelectField, ToggleRow } from "../controls";
import { FileLine, Opening, QuickButton } from "./shared";
import type { ScreenProps } from "./types";

const DPI = [
  { value: "72", label: "72 dpi, paling kecil" },
  { value: "100", label: "100 dpi, untuk layar" },
  { value: "150", label: "150 dpi, untuk dikirim" },
  { value: "200", label: "200 dpi, untuk dicetak" },
  { value: "300", label: "300 dpi, cetak tajam" },
  { value: "600", label: "600 dpi, sangat besar" },
];
const QUALITY = { hemat: 0.6, sedang: 0.82, tinggi: 0.94 };

export default function ToImagesScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <ToImages {...props} source={sources[0]} />;
}

function ToImages({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const [pages] = useState(() => pagesOf(source));
  const picker = usePagePicker(source.pageCount, "semua");
  const [type, setType] = useState<"jpg" | "png">("jpg");
  const [dpi, setDpi] = useState("150");
  const [quality, setQuality] = useState<keyof typeof QUALITY>("sedang");
  const [gray, setGray] = useState(false);
  const [paper, setPaper] = useState<{ w: number; h: number } | null>(null);
  const chosen = [...picker.picked].sort((a, b) => a - b);
  const first = chosen[0];

  useEffect(() => {
    if (first === undefined) return;
    let current = true;
    void source.doc.getPage(first + 1).then((page) => {
      const { width, height } = page.getViewport({ scale: 1 });
      if (current) setPaper({ w: width, h: height });
    });
    return () => {
      current = false;
    };
  }, [source, first]);

  const real = paper ? reachableDpi(paper, Number(dpi)) : Number(dpi);
  const pixels = paper && [paper.w, paper.h].map((v) => Math.round((v / 72) * real));
  const width = String(source.pageCount).length;

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={picker.error ? "Perbaiki dulu nomor halamannya." : chosen.length === 0 ? "Pilih minimal satu halaman." : null}
      summary={`${chosen.length} gambar ${type.toUpperCase()}${pixels ? `, sekitar ${pixels[0]} × ${pixels[1]} piksel` : ""}.`}
      action="Jadikan gambar"
      onAction={() =>
        start(async ({ progress, signal }) => {
          const drawn = await drawPages(source.doc, { dpi: Number(dpi), type, quality: QUALITY[quality], gray, pages: chosen }, progress, signal);
          const limited = drawn.filter((d) => d.width < Math.floor((d.w / 72) * Number(dpi)) - 1).length;
          return {
            files: drawn.map((d) => ({
              name: source.pageCount === 1 ? source.name : `${source.name} - hal ${String(d.page + 1).padStart(width, "0")}`,
              bytes: d.bytes,
              pages: 1,
              type,
              detail: `${d.width} × ${d.height}`,
            })),
            origin: null,
            warning: limited ? `${limited} halaman terlalu lebar untuk ${dpi} dpi, jadi dibuat setajam yang bisa ditangani browser ini.` : undefined,
          };
        })
      }
      optionsFirst
      options={
        <>
          <Choice
            legend="Jenis gambar"
            columns={2}
            value={type}
            onChange={setType}
            options={[
              { value: "jpg", label: "JPG", hint: "Lebih kecil" },
              { value: "png", label: "PNG", hint: "Teks paling bersih" },
            ]}
          />
          <SelectField label="Ketajaman" value={dpi} onChange={setDpi} options={DPI} />
          {type === "jpg" && (
            <Choice<keyof typeof QUALITY>
              legend="Kualitas JPG"
              columns={3}
              value={quality}
              onChange={setQuality}
              options={[
                { value: "hemat", label: "Hemat" },
                { value: "sedang", label: "Sedang" },
                { value: "tinggi", label: "Tinggi" },
              ]}
            />
          )}
          <ToggleRow label="Hitam putih" checked={gray} onChange={setGray} />
          {source.pageCount > 1 && <PageField picker={picker} label="Halaman" hint="Contoh: 1-3, 7. Atau klik halamannya." />}
        </>
      }
    >
      <FileLine source={source}>
        {source.pageCount > 1 && (
          <>
            {chosen.length < source.pageCount && <QuickButton onClick={() => picker.every(() => true)}>Semua</QuickButton>}
            {chosen.length > 0 && <QuickButton onClick={() => picker.choose([])}>Kosongkan</QuickButton>}
          </>
        )}
      </FileLine>
      <PickGrid pages={pages} picked={picker.picked} onChange={picker.choose} />
    </Workbench>
  );
}
