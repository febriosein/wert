"use client";

import { usePdfSources } from "@/hooks/usePdfSources";
import { isForWeb } from "@/lib/tools/ops/web";
import { runJob } from "@/lib/tools/run";
import type { PdfSource } from "@/lib/tools/source";
import { formatBytes } from "@/lib/utils";
import { PageThumb } from "../PageThumb";
import { Workbench } from "../Workbench";
import { FileLine, Opening } from "./shared";
import type { ScreenProps } from "./types";

export default function WebScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <Web {...props} source={sources[0]} />;
}

function Web({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const already = isForWeb(source.bytes);
  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={already ? "PDF ini sudah optimal untuk web, jadi tidak ada yang perlu diubah." : null}
      summary="Isi dan tampilannya tidak berubah sama sekali."
      action="Optimalkan"
      onAction={() =>
        start(async ({ signal }) => {
          const bytes = await runJob("web", { bytes: source.bytes }, { signal });
          return { files: [{ name: `${source.name} - web`, bytes, pages: source.pageCount }], note: `Siap dipasang di web · ${formatBytes(source.size)} → ${formatBytes(bytes.length)}` };
        })
      }
      options={
        <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">Untuk PDF yang dipasang di situs</p>
          <p>Halaman pertama langsung tampil, sementara sisanya masih diunduh. Terasa di PDF yang panjang atau internet yang lambat.</p>
          <p>Kalau tujuanmu mengecilkan file, pakai Kompres PDF.</p>
        </div>
      }
    >
      <FileLine source={source} />
      <PageThumb source={source} page={0} detail={760} className="mx-auto max-w-[30rem]" />
    </Workbench>
  );
}
