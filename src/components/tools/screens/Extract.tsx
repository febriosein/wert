"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/field";
import { usePdfSources } from "@/hooks/usePdfSources";
import { openPdfjs } from "@/lib/pdfjs";
import { drawPages } from "@/lib/tools/engine/raster";
import { ToolError } from "@/lib/tools/ops/errors";
import { runJob } from "@/lib/tools/run";
import { handOver, type PdfSource } from "@/lib/tools/source";
import { cn, formatBytes } from "@/lib/utils";
import { Workbench } from "../Workbench";
import { ToggleRow } from "../controls";
import { FileLine, Opening, QuickButton } from "./shared";
import type { ScreenProps } from "./types";

interface Item {
  /** 0-based. */
  page: number;
  w: number;
  h: number;
  type: "jpg" | "png";
  bytes: Uint8Array;
  url: string;
}

/** Icons, lines and bullets rather than pictures. */
const isSmall = (i: Item) => Math.min(i.w, i.h) < 48 || i.w * i.h < 6400;

export default function ExtractScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <Extract {...props} source={sources[0]} />;
}

async function readImages(source: PdfSource, onProgress: (f: number) => void, signal: AbortSignal): Promise<Item[]> {
  const { images, sheets } = await runJob("findImages", { bytes: source.bytes }, { onProgress: (f) => onProgress(f / 2), signal });
  const drawn: Uint8Array[] = [];
  if (sheets) {
    const doc = await openPdfjs(sheets);
    try {
      // One point per pixel, so 72 dots per inch gives each image at its own size
      for (const p of await drawPages(doc, { dpi: 72, type: "png", clear: true }, (f) => onProgress(0.5 + f / 2), signal)) drawn.push(p.bytes);
    } finally {
      void doc.loadingTask.destroy();
    }
  }
  let next = 0;
  return images.map(({ page, w, h, jpeg }) => {
    const bytes = jpeg ?? drawn[next++];
    const type = jpeg ? "jpg" : "png";
    return { page, w, h, type, bytes, url: URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: jpeg ? "image/jpeg" : "image/png" })) };
  });
}

function Extract({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[] | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState<Set<Item>>(() => new Set());
  const [hideSmall, setHideSmall] = useState(true);
  const made = useRef<Item[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    readImages(source, (f) => !controller.signal.aborted && setProgress(f), controller.signal)
      .then((found) => {
        if (controller.signal.aborted) return found.forEach((i) => URL.revokeObjectURL(i.url));
        made.current = found;
        setItems(found);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (!(err instanceof ToolError)) console.error(err);
        setError(err instanceof ToolError ? err.message : "Gambar di PDF ini tidak bisa dibaca.");
      });
    return () => {
      controller.abort();
      made.current.forEach((i) => URL.revokeObjectURL(i.url));
      made.current = [];
    };
  }, [source]);

  if (error) return <InlineAlert>{error}</InlineAlert>;
  if (!items) {
    return (
      <p role="status" className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> Mencari gambar… {Math.round(progress * 100)}%
      </p>
    );
  }
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[34rem] rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="font-semibold">Tidak ada gambar di PDF ini</p>
        <p className="mt-1 text-sm text-muted-foreground">Isinya hanya teks dan garis. Kalau yang kamu perlukan foto halamannya, jadikan tiap halaman gambar.</p>
        <Button
          className="mt-4"
          onClick={() => {
            handOver([{ file: new File([source.bytes as Uint8Array<ArrayBuffer>], `${source.name}.pdf`, { type: "application/pdf" }), origin: source.origin }]);
            router.push("/alat/pdf-ke-jpg?lanjut=1");
          }}
        >
          Buka PDF ke gambar
        </Button>
      </div>
    );
  }

  const small = items.filter(isSmall).length;
  const mixed = small > 0 && small < items.length;
  const shown = mixed && hideSmall ? items.filter((i) => !isSmall(i)) : items;
  const chosen = shown.filter((i) => !left.has(i));
  const width = String(shown.length).length;

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={chosen.length === 0 ? "Pilih minimal satu gambar." : null}
      summary={`${chosen.length} gambar, ${formatBytes(chosen.reduce((n, i) => n + i.bytes.length, 0))}.`}
      action={chosen.length === 1 ? "Ambil gambar" : `Ambil ${chosen.length} gambar`}
      onAction={() =>
        start(async () => ({
          files: chosen.map((item, i) => ({
            name: `${source.name} - gambar ${String(i + 1).padStart(width, "0")}`,
            bytes: item.bytes,
            pages: 1,
            type: item.type,
            detail: `${item.w} × ${item.h}`,
          })),
          origin: null,
        }))
      }
      options={mixed ? <ToggleRow label="Sembunyikan yang kecil" hint={`${small} ikon atau garis hias.`} checked={hideSmall} onChange={setHideSmall} /> : undefined}
    >
      <FileLine source={source}>
        {chosen.length < shown.length && <QuickButton onClick={() => setLeft(new Set())}>Semua</QuickButton>}
        {chosen.length > 0 && <QuickButton onClick={() => setLeft(new Set(items))}>Kosongkan</QuickButton>}
      </FileLine>
      <ul className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((item, i) => {
          const on = !left.has(item);
          return (
            <li key={item.url}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`Gambar ${i + 1}, halaman ${item.page + 1}, ${item.w} kali ${item.h} piksel`}
                onClick={() =>
                  setLeft((prev) => {
                    const next = new Set(prev);
                    if (on) next.add(item);
                    else next.delete(item);
                    return next;
                  })
                }
                className={cn(
                  "relative block w-full select-none rounded-xl border-2 p-2 pb-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  on ? "border-ring bg-brand-subtle" : "border-transparent bg-surface-muted hover:border-border-strong/40"
                )}
              >
                {/* The squares show where a picture is transparent */}
                <span className="grid aspect-square place-items-center overflow-hidden rounded-lg bg-white bg-[conic-gradient(#e5e7eb_25%,transparent_0_50%,#e5e7eb_0_75%,transparent_0)] bg-[length:16px_16px]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- made on this device, not a site image */}
                  <img src={item.url} alt="" loading="lazy" decoding="async" draggable={false} className={cn("max-h-full max-w-full object-contain", !on && "opacity-50")} />
                </span>
                <span className="mt-1.5 block text-center text-[13px] font-medium text-muted-foreground tabular">
                  {item.w} × {item.h}
                </span>
                <span className="block text-center text-xs text-subtle-foreground">
                  Hal {item.page + 1} · {item.type.toUpperCase()}
                </span>
                {on && (
                  <span className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-primary-strong text-white shadow-sm dark:text-primary-foreground">
                    <Check className="size-4" aria-hidden />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Workbench>
  );
}
