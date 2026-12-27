"use client";

import { useState } from "react";
import { usePdfSources } from "@/hooks/usePdfSources";
import { pageImages } from "@/lib/tools/engine/raster";
import type { LevelName } from "@/lib/tools/ops/compress";
import { runJob } from "@/lib/tools/run";
import type { PdfSource } from "@/lib/tools/source";
import { formatBytes } from "@/lib/utils";
import { PageThumb } from "../PageThumb";
import { Workbench } from "../Workbench";
import { Choice, NumberField, ToggleRow } from "../controls";
import { FileLine, Opening } from "./shared";
import type { ScreenProps } from "./types";

const MB = 1024 * 1024;

/** Sharpness of the "as images" mode, mildest first. */
const PICTURE_STEPS = [
  { dpi: 170, quality: 0.75 },
  { dpi: 140, quality: 0.62 },
  { dpi: 110, quality: 0.5 },
  { dpi: 85, quality: 0.4 },
];
const PICTURE_LEVEL: Record<LevelName, number> = { ringan: 0, seimbang: 1, kuat: 2 };

export default function CompressScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <Compress {...props} source={sources[0]} />;
}

function Compress({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const [goal, setGoal] = useState<"level" | "target">("level");
  const [level, setLevel] = useState<LevelName>("seimbang");
  const [target, setTarget] = useState(() => (source.size > 4 * MB ? 2 : 1));
  const [asPictures, setAsPictures] = useState(false);
  const [gray, setGray] = useState(false);
  const targetBytes = goal === "target" ? Math.round(target * MB) : undefined;
  const smaller = (n: number) => `${formatBytes(source.size)} → ${formatBytes(n)}, ${Math.round((1 - n / source.size) * 100)}% lebih kecil`;

  const compress = () =>
    start(async ({ progress, signal }) => {
      const file = (bytes: Uint8Array) => ({ name: `${source.name} - kecil`, bytes, pages: source.pageCount });
      if (!asPictures) {
        const r = await runJob("compress", { bytes: source.bytes, options: { level, targetBytes } }, { onProgress: progress, signal });
        return {
          files: [file(r.bytes)],
          note: r.unchanged ? `Ukurannya tetap ${formatBytes(source.size)}` : smaller(r.bytes.length),
          warning: r.unchanged && r.reached && !targetBytes
            ? "PDF ini sudah ringkas. Isinya kebanyakan teks, jadi tidak ada gambar yang bisa dikecilkan."
            : !r.reached
              ? `Belum mencapai ${String(target).replace(".", ",")} MB. Nyalakan "Jadikan gambar" untuk mengecilkannya lagi.`
              : undefined,
        };
      }
      const steps = targetBytes ? PICTURE_STEPS : [PICTURE_STEPS[PICTURE_LEVEL[level]]];
      let bytes: Uint8Array | null = null;
      for (const [i, step] of steps.entries()) {
        const pages = await pageImages(source.doc, { ...step, gray }, (f) => progress((i + f * 0.9) / steps.length), signal);
        bytes = await runJob("fromImages", { pages }, { signal });
        if (targetBytes && bytes.length <= targetBytes) break;
      }
      const grew = bytes!.length >= source.size;
      return {
        files: [file(bytes!)],
        note: grew ? `${formatBytes(source.size)} → ${formatBytes(bytes!.length)}` : smaller(bytes!.length),
        warning: grew
          ? 'Hasilnya malah lebih besar, karena isinya teks. Matikan "Jadikan gambar" untuk PDF seperti ini.'
          : targetBytes && bytes!.length > targetBytes
            ? `Belum mencapai ${String(target).replace(".", ",")} MB. Coba pisahkan PDF-nya jadi beberapa bagian.`
            : undefined,
      };
    });

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={targetBytes && targetBytes >= source.size ? `PDF ini ${formatBytes(source.size)}, sudah di bawah target.` : null}
      summary={asPictures ? "Teks tidak bisa lagi dicari atau disalin." : "Teks tetap tajam dan bisa dicari."}
      action="Kompres"
      onAction={compress}
      optionsFirst
      options={
        <>
          <Choice
            legend="Mau sekecil apa?"
            columns={2}
            value={goal}
            onChange={setGoal}
            options={[
              { value: "level", label: "Pilih tingkat" },
              { value: "target", label: "Tentukan ukuran" },
            ]}
          />
          {goal === "level" ? (
            <Choice<LevelName>
              legend="Tingkat"
              value={level}
              onChange={setLevel}
              options={[
                { value: "ringan", label: "Ringan", hint: "Foto nyaris tidak berubah" },
                { value: "seimbang", label: "Seimbang", hint: "Cocok untuk dicetak" },
                { value: "kuat", label: "Paling kecil", hint: "Untuk diunggah atau dibaca di layar" },
              ]}
            />
          ) : (
            <NumberField label="Ukuran maksimum" value={target} onChange={setTarget} min={0.05} max={50} step={0.05} suffix="MB" hint="Dipakai tingkat paling ringan yang masih muat." />
          )}
          <ToggleRow label="Jadikan gambar" hint="Tiap halaman jadi satu foto. Berguna untuk hasil scan yang tetap besar." checked={asPictures} onChange={setAsPictures} />
          {asPictures && <ToggleRow label="Hitam putih" checked={gray} onChange={setGray} />}
        </>
      }
    >
      <FileLine source={source} />
      <PageThumb source={source} page={0} detail={760} className="mx-auto max-w-[30rem]" />
    </Workbench>
  );
}
