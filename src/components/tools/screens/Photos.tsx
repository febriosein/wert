"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import type { OpenError } from "@/hooks/usePdfSources";
import { ToolError } from "@/lib/tools/ops/errors";
import type { PhotoInput, PhotoOptions } from "@/lib/tools/ops/images";
import { runJob } from "@/lib/tools/run";
import { baseName, type PickedFile } from "@/lib/tools/source";
import { cn } from "@/lib/utils";
import { SortableGrid, moveItem } from "../SortableGrid";
import { ToolDrop } from "../ToolDrop";
import { Workbench } from "../Workbench";
import { Choice, SelectField, ToggleRow } from "../controls";
import { Opening } from "./shared";
import type { ScreenProps } from "./types";

interface Photo extends PhotoInput {
  id: string;
  url: string;
}

export const PHOTO_ACCEPT = ".jpg,.jpeg,.png,.webp,.heic,.gif,.bmp,image/*";
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

export default function PhotosScreen({ files, job, start, cancel }: ScreenProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [opening, setOpening] = useState(0);
  const [errors, setErrors] = useState<OpenError[]>([]);
  const [paper, setPaper] = useState<PhotoOptions["paper"]>("a4");
  const [orientation, setOrientation] = useState<PhotoOptions["orientation"]>("otomatis");
  const [margin, setMargin] = useState<"0" | "10" | "20">("10");
  const [combine, setCombine] = useState(true);
  const [original, setOriginal] = useState(false);
  const started = useRef(false);

  const add = useCallback(async (picked: PickedFile[]) => {
    setErrors([]);
    setOpening((n) => n + picked.length);
    for (const { file } of picked) {
      try {
        const photo = await runJob("readPhoto", { bytes: new Uint8Array(await file.arrayBuffer()), name: baseName(file.name) });
        const url = URL.createObjectURL(new Blob([photo.bytes as Uint8Array<ArrayBuffer>], { type: `image/${photo.kind}` }));
        setPhotos((prev) => [...prev, { ...photo, id: crypto.randomUUID(), url }]);
      } catch (err) {
        const message = err instanceof ToolError ? err.message : `"${file.name}" tidak bisa dibuka.`;
        setErrors((prev) => [...prev, { message }]);
      } finally {
        setOpening((n) => n - 1);
      }
    }
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void Promise.resolve().then(() => add(files));
  }, [add, files]);

  const move = (from: number, to: number) => setPhotos((prev) => moveItem(prev, from, to));
  const remove = (photo: Photo) => {
    URL.revokeObjectURL(photo.url);
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
  };

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={opening ? "Menunggu semua foto terbuka." : photos.length === 0 ? "Tambahkan foto dulu." : null}
      summary={combine || photos.length === 1 ? `${photos.length} foto jadi satu PDF.` : `${photos.length} foto jadi ${photos.length} PDF.`}
      action="Buat PDF"
      onAction={() =>
        start(async ({ progress, signal }) => ({
          files: await runJob(
            "photos",
            {
              photos: photos.map(({ name, kind, bytes }) => ({ name, kind, bytes })),
              options: { paper, orientation, margin: Number(margin), combine },
              compact: !original,
              baseName: photos.length === 1 ? photos[0].name : `${photos[0].name} dan ${photos.length - 1} foto lain`,
            },
            { onProgress: progress, signal }
          ),
        }))
      }
      options={
        <>
          <SelectField
            label="Ukuran kertas"
            value={paper}
            onChange={setPaper}
            options={[
              { value: "a4", label: "A4" },
              { value: "f4", label: "F4 / Folio" },
              { value: "a5", label: "A5" },
              { value: "letter", label: "Letter" },
              { value: "foto", label: "Ikuti ukuran foto" },
            ]}
          />
          {paper !== "foto" && (
            <Choice
              legend="Arah kertas"
              columns={3}
              value={orientation}
              onChange={setOrientation}
              options={[
                { value: "otomatis", label: "Otomatis" },
                { value: "tegak", label: "Tegak" },
                { value: "mendatar", label: "Mendatar" },
              ]}
            />
          )}
          <Choice
            legend="Jarak tepi"
            columns={3}
            value={margin}
            onChange={setMargin}
            options={[
              { value: "0", label: "Tanpa" },
              { value: "10", label: "1 cm" },
              { value: "20", label: "2 cm" },
            ]}
          />
          {photos.length > 1 && <ToggleRow label="Gabung jadi satu PDF" checked={combine} onChange={setCombine} />}
          <ToggleRow label="Pertahankan foto asli" hint="Tanpa ini foto dirapikan ke ukuran cetak yang tetap tajam, jadi PDF-nya jauh lebih kecil." checked={original} onChange={setOriginal} />
        </>
      }
    >
      <Opening opening={opening > 0} errors={errors} empty={photos.length === 0} />
      <SortableGrid items={photos} idOf={(p) => p.id} nameOf={(p) => p.name} onMove={move} className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
        {(p, i) => {
          const wide = orientation === "mendatar";
          return (
            <div className="relative rounded-xl bg-surface-muted p-2 pb-1">
              <div className="grid aspect-square place-items-center">
                <div
                  className={cn(
                    "grid place-items-center overflow-hidden bg-white shadow-sm ring-1 ring-black/10",
                    paper === "foto" || orientation === "otomatis" ? "max-h-full max-w-full" : wide ? "aspect-[1.414] w-full" : "aspect-[0.707] h-full",
                    margin === "0" ? "p-0" : margin === "10" ? "p-1.5" : "p-3"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a file from this device, not a site image */}
                  <img src={p.url} alt="" draggable={false} className="max-h-36 max-w-full object-contain" />
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between" onMouseDown={stop} onTouchStart={stop} onKeyDown={stop}>
                <IconButton label={`Geser ${p.name} ke depan`} size="sm" disabled={i === 0} onClick={() => move(i, i - 1)}>
                  <ArrowLeft />
                </IconButton>
                <span className="text-[13px] font-medium text-muted-foreground tabular">{i + 1}</span>
                <IconButton label={`Geser ${p.name} ke belakang`} size="sm" disabled={i === photos.length - 1} onClick={() => move(i, i + 1)}>
                  <ArrowRight />
                </IconButton>
              </div>
              <span className="absolute right-1.5 top-1.5" onMouseDown={stop} onTouchStart={stop} onKeyDown={stop}>
                <IconButton label={`Buang ${p.name}`} variant="secondary" size="sm" onClick={() => remove(p)}>
                  <X />
                </IconButton>
              </span>
            </div>
          );
        }}
      </SortableGrid>
      <ToolDrop compact multiple accept={PHOTO_ACCEPT} kinds={["image"]} what="foto" onPick={add} className="mt-3" />
    </Workbench>
  );
}
