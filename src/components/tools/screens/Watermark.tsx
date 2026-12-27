"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, InlineAlert, Input } from "@/components/ui/field";
import { usePdfSources } from "@/hooks/usePdfSources";
import { ToolError } from "@/lib/tools/ops/errors";
import type { PhotoInput } from "@/lib/tools/ops/images";
import { CAP_HEIGHT, placeMark, type MarkFont, type MarkLook, type MarkSpot, type WatermarkOptions } from "@/lib/tools/ops/watermark";
import { runJob } from "@/lib/tools/run";
import { baseName, type PdfSource } from "@/lib/tools/source";
import { cn } from "@/lib/utils";
import { PageScopeField, usePageScope } from "../PagePicker";
import { PageStage, type Size } from "../PageStage";
import { Workbench } from "../Workbench";
import { Choice, SelectField, SliderField, ToggleRow } from "../controls";
import { FileLine, Opening } from "./shared";
import type { ScreenProps } from "./types";

const PRESETS = ["DRAFT", "RAHASIA", "CONTOH", "SALINAN"];
const COLORS = [
  { value: "#6b7280", label: "Abu-abu" },
  { value: "#dc2626", label: "Merah" },
  { value: "#2563eb", label: "Biru" },
  { value: "#15803d", label: "Hijau" },
  { value: "#000000", label: "Hitam" },
];
const FONT_CSS: Record<MarkFont, string> = { helvetica: "Helvetica, Arial, sans-serif", times: '"Times New Roman", Times, serif', courier: '"Courier New", Courier, monospace' };
const ROWS = ["atas", "tengah", "bawah"] as const;
const COLUMNS = ["kiri", "tengah", "kanan"] as const;

interface Picture extends PhotoInput {
  url: string;
  width: number;
  height: number;
}

export default function WatermarkScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <Watermark {...props} source={sources[0]} />;
}

/** Width of a text at font size 1, for the preview. */
function textUnit(text: string, font: MarkFont): number {
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `bold 200px ${FONT_CSS[font]}`;
  return ctx.measureText(text).width / 200 || 1;
}

function Watermark({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const [kind, setKind] = useState<"teks" | "gambar">("teks");
  const [text, setText] = useState("DRAFT");
  const [font, setFont] = useState<MarkFont>("helvetica");
  const [color, setColor] = useState(COLORS[0].value);
  const [picture, setPicture] = useState<Picture | null>(null);
  const [pictureError, setPictureError] = useState<string | null>(null);
  const [width, setWidth] = useState(70);
  const [angle, setAngle] = useState(45);
  const [opacity, setOpacity] = useState(25);
  const [place, setPlace] = useState<MarkSpot>("tengah-tengah");
  const [tiled, setTiled] = useState(false);
  const [layer, setLayer] = useState<WatermarkOptions["layer"]>("atas");
  const [shown, setShown] = useState(0);
  const scope = usePageScope(source.pageCount);
  const input = useRef<HTMLInputElement>(null);

  const url = picture?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setPictureError(null);
    try {
      const mark = await runJob("readMark", { bytes: new Uint8Array(await file.arrayBuffer()), name: baseName(file.name) });
      setPicture({ ...mark, url: URL.createObjectURL(new Blob([mark.bytes as Uint8Array<ArrayBuffer>], { type: `image/${mark.kind}` })) });
    } catch (err) {
      setPictureError(err instanceof ToolError ? err.message : `"${file.name}" tidak bisa dibuka.`);
    }
  };

  const look: MarkLook = { width: width / 100, angle, place: tiled ? "penuh" : place };
  const words = text.trim();
  const ready = kind === "teks" ? !!words : !!picture;
  const marked = scope.pages.includes(shown);

  const draw = (paper: Size) => {
    if (!marked || !ready) return null;
    const ratio = kind === "teks" ? CAP_HEIGHT / textUnit(words, font) : picture!.height / picture!.width;
    const { w, h, at } = placeMark(paper, ratio, look);
    return (
      <svg viewBox={`0 0 ${paper.w} ${paper.h}`} className="absolute inset-0 size-full" opacity={opacity / 100} aria-hidden>
        {at.map((c, i) => (
          <g key={i} transform={`translate(${c.x} ${paper.h - c.y}) rotate(${-angle})`}>
            {kind === "teks" ? (
              <text textAnchor="middle" y={h / 2} fontSize={h / CAP_HEIGHT} fontWeight={700} fontFamily={FONT_CSS[font]} fill={color} textLength={w} lengthAdjust="spacingAndGlyphs">
                {words}
              </text>
            ) : (
              <image href={picture!.url} x={-w / 2} y={-h / 2} width={w} height={h} />
            )}
          </g>
        ))}
      </svg>
    );
  };

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={kind === "teks" && !words ? "Tulis dulu teksnya." : kind === "gambar" && !picture ? "Pilih dulu gambarnya." : scope.blocked}
      summary={`${scope.pages.length} dari ${source.pageCount} halaman diberi tanda air.`}
      action="Tambah tanda air"
      onAction={() =>
        start(async ({ progress, signal }) => {
          const options: WatermarkOptions = {
            ...look,
            mark: kind === "teks" ? { text: words, font, color } : { image: { name: picture!.name, kind: picture!.kind, bytes: picture!.bytes } },
            opacity: opacity / 100,
            layer,
            pages: scope.pages,
          };
          const bytes = await runJob("watermark", { bytes: source.bytes, options }, { onProgress: progress, signal });
          return { files: [{ name: `${source.name} - tanda air`, bytes, pages: source.pageCount }] };
        })
      }
      options={
        <>
          <Choice
            legend="Tanda air"
            columns={2}
            value={kind}
            onChange={setKind}
            options={[
              { value: "teks", label: "Teks" },
              { value: "gambar", label: "Gambar" },
            ]}
          />
          {kind === "teks" ? (
            <>
              <Field label="Teks" htmlFor="teks">
                <Input id="teks" value={text} maxLength={80} onChange={(e) => setText(e.target.value)} className="h-10" autoComplete="off" />
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <Button key={p} size="sm" aria-pressed={words === p} onClick={() => setText(p)}>
                      {p}
                    </Button>
                  ))}
                </div>
              </Field>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">Warna</legend>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      aria-label={c.label}
                      aria-pressed={color === c.value}
                      title={c.label}
                      onClick={() => setColor(c.value)}
                      className={cn("size-9 rounded-full border-2 border-surface ring-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring", color === c.value ? "ring-foreground" : "ring-border hover:ring-border-strong/60")}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              </fieldset>
              <SelectField<MarkFont>
                label="Huruf"
                value={font}
                onChange={setFont}
                options={[
                  { value: "helvetica", label: "Arial" },
                  { value: "times", label: "Times" },
                  { value: "courier", label: "Courier" },
                ]}
              />
            </>
          ) : (
            <div>
              <input
                ref={input}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.heic,.gif,.bmp,image/*"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  void pick(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {picture && (
                // eslint-disable-next-line @next/next/no-img-element -- a file from this device, not a site image
                <img src={picture.url} alt="" className="mb-2 max-h-24 max-w-full rounded-lg bg-white object-contain p-2 ring-1 ring-border" />
              )}
              <Button size="sm" icon={<ImagePlus />} onClick={() => input.current?.click()}>
                {picture ? "Ganti gambar" : "Pilih gambar"}
              </Button>
              {pictureError && <InlineAlert className="mt-2">{pictureError}</InlineAlert>}
            </div>
          )}
          <SliderField label="Lebar" value={width} onChange={setWidth} min={10} max={100} suffix="%" />
          <SliderField label="Kemiringan" value={angle} onChange={setAngle} min={-90} max={90} step={5} suffix="°" />
          <SliderField label="Kepekatan" value={opacity} onChange={setOpacity} min={5} max={100} step={5} suffix="%" />
          <ToggleRow
            label="Ulangi sampai penuh"
            checked={tiled}
            onChange={(on) => {
              setTiled(on);
              // A size that suits one mark leaves no room for repeats, and the other way round
              setWidth(on ? 25 : 70);
            }}
          />
          {!tiled && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Letak</legend>
              <div className="grid w-36 grid-cols-3 gap-1.5 rounded-xl bg-surface-muted p-2">
                {ROWS.flatMap((r) =>
                  COLUMNS.map((c) => {
                    const spot: MarkSpot = `${r}-${c}`;
                    return (
                      <button
                        key={spot}
                        type="button"
                        aria-label={r === c ? "Tengah" : `${r} ${c}`}
                        aria-pressed={place === spot}
                        onClick={() => setPlace(spot)}
                        className={cn(
                          "grid h-9 place-items-center rounded-md border focus-visible:outline-2 focus-visible:outline-ring",
                          place === spot ? "border-ring bg-brand-subtle text-brand-text" : "border-border bg-surface text-subtle-foreground hover:border-border-strong/50"
                        )}
                      >
                        <span className="size-2 rounded-full bg-current" />
                      </button>
                    );
                  })
                )}
              </div>
            </fieldset>
          )}
          <Choice<WatermarkOptions["layer"]>
            legend="Lapisan"
            columns={2}
            value={layer}
            onChange={setLayer}
            options={[
              { value: "atas", label: "Di atas isi" },
              { value: "bawah", label: "Di belakang isi" },
            ]}
          />
          {layer === "bawah" && <p className="!mt-2 text-[13px] leading-snug text-muted-foreground">Di hasil scan, tanda air di belakang isi tertutup fotonya.</p>}
          <PageScopeField legend="Halaman" scope={scope} />
        </>
      }
    >
      <FileLine source={source} />
      <PageStage source={source} page={shown} onPage={setShown} note={marked ? "Diberi tanda air" : "Tanpa tanda air"} behind={layer === "bawah" ? draw : undefined}>
        {layer === "atas" ? draw : undefined}
      </PageStage>
    </Workbench>
  );
}
