"use client";

import { useState } from "react";
import { ArrowUpDown, X } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { usePdfSources } from "@/hooks/usePdfSources";
import { overlayPage, overlayScale, type OverlayOptions } from "@/lib/tools/ops/overlay";
import { runJob } from "@/lib/tools/run";
import type { PdfSource, PickedFile } from "@/lib/tools/source";
import { formatBytes } from "@/lib/utils";
import { PageScopeField, usePageScope } from "../PagePicker";
import { PageStage, type Size } from "../PageStage";
import { PageThumb } from "../PageThumb";
import { ToolDrop } from "../ToolDrop";
import { Workbench } from "../Workbench";
import { Choice, SelectField } from "../controls";
import { Opening } from "./shared";
import type { ScreenProps } from "./types";

/** Two PDFs, one laid over the other: a letterhead, a frame, a filled-in form on its original. */
export default function OverlayScreen(props: ScreenProps) {
  const { sources, opening, errors, add, remove } = usePdfSources(props.files.slice(0, 2));
  const [swapped, setSwapped] = useState(false);
  const pair = swapped ? [...sources].reverse() : sources;
  const [base, other] = [pair[0], pair[1]] as (PdfSource | undefined)[];

  const drop = (what: string) => (
    <ToolDrop compact accept=".pdf,application/pdf" kinds={["pdf"]} multiple={false} what={what} onPick={(files: PickedFile[]) => void add(files.slice(0, 1))} />
  );
  const files = (
    <>
      <Opening opening={opening} errors={errors} empty={false} />
      <div className="mb-5 space-y-2">
        {base ? <FileRow label="Dokumen" source={base} onRemove={() => remove(base.id)} /> : !opening && drop("dokumen")}
        {other ? <FileRow label="Yang ditumpuk" source={other} onRemove={() => remove(other.id)} /> : base && !opening && drop("PDF yang ditumpuk, misalnya kop surat")}
        {base && other && (
          <Button size="sm" icon={<ArrowUpDown />} onClick={() => setSwapped((v) => !v)}>
            Tukar
          </Button>
        )}
      </div>
    </>
  );
  if (!base || !other) return <div className="mx-auto max-w-[42rem]">{files}</div>;
  // A new pair starts with fresh choices: the number of pages may differ
  return (
    <Overlay key={`${base.id}:${other.id}`} {...props} base={base} other={other}>
      {files}
    </Overlay>
  );
}

function Overlay({ base, other, job, start, cancel, children }: ScreenProps & { base: PdfSource; other: PdfSource; children: React.ReactNode }) {
  const [layer, setLayer] = useState<OverlayOptions["layer"]>("atas");
  const [then, setThen] = useState<OverlayOptions["then"]>("terakhir");
  const [shown, setShown] = useState(0);
  const scope = usePageScope(base.pageCount);
  const turn = scope.pages.indexOf(shown);
  const page = turn < 0 ? null : overlayPage(turn, other.pageCount, then);
  const runsOut = scope.pages.length > other.pageCount;
  const count = then === "berhenti" ? Math.min(scope.pages.length, other.pageCount) : scope.pages.length;

  const laid = page === null ? () => null : (paper: Size) => <Laid source={other} page={page} on={paper} />;
  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={scope.blocked}
      summary={`${count} dari ${base.pageCount} halaman ditumpuk.`}
      action="Tumpuk"
      onAction={() =>
        start(async ({ signal }) => ({
          files: [
            {
              name: `${base.name} - ditumpuk`,
              bytes: await runJob("overlay", { base: base.bytes, other: other.bytes, options: { layer, pages: scope.pages, then } }, { signal }),
              pages: base.pageCount,
            },
          ],
          origin: base.origin ?? null,
        }))
      }
      options={
        <>
          <Choice<OverlayOptions["layer"]>
            legend="Letak"
            columns={2}
            value={layer}
            onChange={setLayer}
            options={[
              { value: "atas", label: "Di atas isi" },
              { value: "bawah", label: "Di belakang isi" },
            ]}
          />
          <PageScopeField legend="Halaman dokumen" scope={scope} />
          {runsOut && other.pageCount > 1 && (
            <SelectField<OverlayOptions["then"]>
              label={`Setelah ${other.pageCount} halaman tumpukan habis`}
              value={then}
              onChange={setThen}
              options={[
                { value: "terakhir", label: "Ulangi halaman terakhirnya" },
                { value: "ulang", label: "Ulangi dari awal" },
                { value: "berhenti", label: "Berhenti" },
              ]}
            />
          )}
        </>
      }
    >
      {children}
      <PageStage
        source={base}
        page={shown}
        onPage={setShown}
        note={page === null ? "Tidak ditumpuk" : other.pageCount > 1 ? `Dengan halaman ${page + 1}` : "Ditumpuk"}
        behind={layer === "bawah" ? laid : undefined}
      >
        {layer === "atas" ? laid : undefined}
      </PageStage>
    </Workbench>
  );
}

/** A page of the other PDF, placed like qpdf will place it. */
function Laid({ source, page, on }: { source: PdfSource; page: number; on: Size }) {
  const [size, setSize] = useState<Size>(on);
  // PageThumb centres the page in a square as wide as its longest side
  const width = (Math.max(size.w, size.h) * overlayScale(on, size)) / on.w;
  return (
    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: `${width * 100}%` }}>
      <PageThumb source={source} page={page} detail={760} onSize={setSize} clear />
    </div>
  );
}

function FileRow({ label, source, onRemove }: { label: string; source: PdfSource; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5">
      <PageThumb source={source} page={0} detail={96} className="w-12 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-semibold">{source.name}</p>
      </div>
      <span className="shrink-0 text-[13px] text-muted-foreground tabular">
        {source.pageCount} hal · {formatBytes(source.size)}
      </span>
      <IconButton label={`Ganti ${source.name}`} size="sm" onClick={onRemove}>
        <X />
      </IconButton>
    </div>
  );
}
