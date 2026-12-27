"use client";

import { Suspense, lazy, useEffect, useRef, useState, type ComponentType } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Loader2, ShieldCheck } from "lucide-react";
import { InlineAlert } from "@/components/ui/field";
import { useToolJob } from "@/hooks/useToolJob";
import type { FileKindKey } from "@/lib/file-types";
import { ToolError } from "@/lib/tools/ops/errors";
import { getTool } from "@/lib/tools/registry";
import { fetchMyFile, handOver, peekHandedOver, type PickedFile } from "@/lib/tools/source";
import { ResultPanel } from "./ResultPanel";
import { ToolDrop } from "./ToolDrop";
import type { ScreenProps } from "./screens/types";

interface Setup {
  Screen: ComponentType<ScreenProps>;
  accept: string;
  kinds: FileKindKey[];
  multiple?: boolean;
  what: string;
}

const Pages = lazy(() => import("./screens/Pages"));
const onePdf = { accept: ".pdf,application/pdf", kinds: ["pdf"] as FileKindKey[], what: "PDF" };

const SETUPS: Record<string, Setup> = {
  "ambil-halaman": { ...onePdf, Screen: Pages },
  "hapus-halaman": { ...onePdf, Screen: Pages },
  "putar-halaman": { ...onePdf, Screen: Pages },
  "urutkan-halaman": { ...onePdf, Screen: Pages },
  "pisah-pdf": { ...onePdf, Screen: lazy(() => import("./screens/Split")) },
  "nomor-halaman": { ...onePdf, Screen: lazy(() => import("./screens/Numbers")) },
  "kompres-pdf": { ...onePdf, Screen: lazy(() => import("./screens/Compress")) },
  "pdf-ke-jpg": { ...onePdf, Screen: lazy(() => import("./screens/ToImages")) },
  "ekstrak-gambar": { ...onePdf, Screen: lazy(() => import("./screens/Extract")) },
  "tanda-air": { ...onePdf, Screen: lazy(() => import("./screens/Watermark")) },
  "optimasi-web": { ...onePdf, Screen: lazy(() => import("./screens/Web")) },
  "kunci-pdf": { ...onePdf, Screen: lazy(() => import("./screens/Lock")) },
  "buka-kunci-pdf": { ...onePdf, Screen: lazy(() => import("./screens/Unlock")) },
  "tumpuk-pdf": { ...onePdf, Screen: lazy(() => import("./screens/Overlay")), multiple: true, what: "dua PDF" },
  "gabung-pdf": {
    Screen: lazy(() => import("./screens/Merge")),
    accept: ".pdf,.jpg,.jpeg,.png,.heic,.webp",
    kinds: ["pdf", "image"],
    multiple: true,
    what: "PDF atau foto",
  },
  "foto-ke-pdf": {
    Screen: lazy(() => import("./screens/Photos")),
    accept: ".jpg,.jpeg,.png,.webp,.heic,.gif,.bmp,image/*",
    kinds: ["image"],
    multiple: true,
    what: "foto",
  },
};

export function ToolPage({ slug }: { slug: string }) {
  const tool = getTool(slug)!;
  const setup = SETUPS[slug];
  const params = useSearchParams();
  const wanted = params.get("file");
  const continuing = params.get("lanjut") === "1";

  const [files, setFiles] = useState<PickedFile[]>(() => (continuing ? peekHandedOver() : []));
  const [round, setRound] = useState(0);
  const [fetching, setFetching] = useState(!!wanted);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const { state, start, reset } = useToolJob();
  const asked = useRef(false);

  useEffect(() => {
    // Handed-over files are only for the tool they were sent to
    if (continuing) handOver([]);
  }, [continuing]);

  // Opened from a file on the user's page: fetch that file
  useEffect(() => {
    if (!wanted || asked.current) return;
    asked.current = true;
    void (async () => {
      try {
        const res = await fetch("/api/files");
        if (res.status === 401) throw new ToolError("Sesimu sudah berakhir. Buka lagi halamanmu, atau pilih file dari perangkat ini.");
        const list = res.ok ? ((await res.json()).files as { id: string; display_name: string }[]) : [];
        const item = list.find((f) => f.id === wanted);
        if (!item) throw new ToolError("File itu sudah tidak ada di halamanmu.");
        setFiles([{ file: await fetchMyFile(item.id, item.display_name), origin: { id: item.id, name: item.display_name } }]);
      } catch (err) {
        setFetchError(err instanceof ToolError ? err.message : "File tidak bisa diambil. Periksa koneksi, atau pilih file dari perangkat ini.");
      } finally {
        setFetching(false);
      }
    })();
  }, [wanted]);

  const restart = () => {
    reset();
    setFiles([]);
    setRound((n) => n + 1);
  };
  const done = state.status === "done";
  const { Screen } = setup;

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-24 pt-6 sm:px-6 sm:pt-9">
      <nav aria-label="Jejak halaman" className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link href="/alat" className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring">
          Alat PDF
        </Link>
        <ChevronRight className="size-4" aria-hidden />
        <span aria-current="page">{tool.title}</span>
      </nav>
      <h1 className="mt-2 font-display text-[1.75rem] font-bold leading-tight tracking-[-0.02em] sm:text-[2.25rem]">{tool.title}</h1>
      <p className="mt-1 max-w-[44rem] text-muted-foreground">{tool.description}</p>
      <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-brand-text">
        <ShieldCheck className="size-4 shrink-0" aria-hidden />
        Diproses di perangkat ini. File tidak diunggah.
      </p>

      <div className="mt-7">
        {fetchError && files.length === 0 && <InlineAlert className="mb-4">{fetchError}</InlineAlert>}
        {fetching ? (
          <Waiting>Mengambil file dari halamanmu…</Waiting>
        ) : files.length === 0 ? (
          <ToolDrop accept={setup.accept} kinds={setup.kinds} multiple={!!setup.multiple} what={setup.what} onPick={setFiles} />
        ) : (
          <>
            {/* Kept in place behind the result, so changing a setting doesn't start over */}
            <div hidden={done}>
              <Suspense fallback={<Waiting>Menyiapkan alat…</Waiting>}>
                <Screen key={round} toolId={slug} files={files} job={state} start={start} cancel={reset} />
              </Suspense>
            </div>
            {state.status === "done" && (
              <ResultPanel result={state.result} toolId={slug} origin={state.result.origin === undefined && files.length === 1 ? files[0].origin : (state.result.origin ?? undefined)} onAdjust={reset} onRestart={restart} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Waiting({ children }: { children: string }) {
  return (
    <p role="status" className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden /> {children}
    </p>
  );
}
