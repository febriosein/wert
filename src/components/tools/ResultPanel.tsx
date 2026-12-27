"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Download, FileText, Image as ImageIcon, Pencil, Printer, RefreshCw, RotateCcw, Save } from "lucide-react";
import { Button, ButtonLink, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InlineAlert, Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import type { JobResult } from "@/hooks/useToolJob";
import { useUploader } from "@/hooks/useUploader";
import { handOver, type Origin } from "@/lib/tools/source";
import { printPdf } from "@/lib/tools/print";
import { TOOL_TASKS, isHere } from "@/lib/tools/registry";
import type { OutFile } from "@/lib/tools/ops/split";
import { cn, formatBytes, sanitizeFilename } from "@/lib/utils";

interface ResultPanelProps {
  result: JobResult;
  toolId: string;
  /** Set when the tool worked on exactly one file from the user's wert page. */
  origin?: Origin;
  onAdjust: () => void;
  onRestart: () => void;
}

const MIME = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png" };
const typeOf = (f: OutFile) => f.type ?? "pdf";
const toFile = (f: OutFile) => new File([f.bytes as Uint8Array<ArrayBuffer>], `${sanitizeFilename(f.name)}.${typeOf(f)}`, { type: MIME[typeOf(f)] });
const detailOf = (f: OutFile) => `${f.detail ?? `${f.pages} hal`} · ${formatBytes(f.bytes.length)}`;

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function ResultPanel({ result, toolId, origin, onAdjust, onRestart }: ResultPanelProps) {
  const router = useRouter();
  const toast = useToast();
  const [names, setNames] = useState(() => result.files.map((f) => f.name));
  const [renaming, setRenaming] = useState(false);
  const [busy, setBusy] = useState<"print" | "zip" | "save" | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [saved, setSaved] = useState<{ username: string; replaced: boolean } | null>(null);
  const [account, setAccount] = useState("");

  const files = useMemo(() => result.files.map((f, i) => ({ ...f, name: names[i].trim() || f.name })), [result.files, names]);
  const single = files.length === 1 ? files[0] : null;
  const total = files.reduce((n, f) => n + f.bytes.length, 0);
  const pictures = files.every((f) => f.type);
  const what = pictures ? "gambar" : "PDF";
  const FileIcon = pictures ? ImageIcon : FileText;

  const adder = useUploader();
  const replacer = useUploader({ replaceFileId: origin?.id });
  const active = replacer.items.length ? replacer : adder;
  const failed = active.items.filter((i) => i.status === "error");
  const finished = active.items.length > 0 && active.items.every((i) => i.status === "done");

  useEffect(() => {
    if (!finished || saved) return;
    void Promise.resolve().then(() => {
      setSaved({ username: account, replaced: replacer.items.length > 0 });
      setBusy(null);
    });
  }, [finished, saved, account, replacer.items.length]);

  const save = async (replace: boolean) => {
    setBusy("save");
    try {
      const res = await fetch("/api/files");
      if (res.status === 401) {
        setSignedOut(true);
        setBusy(null);
        return;
      }
      if (!res.ok) throw new Error();
      setAccount((await res.json()).username);
      if (replace) {
        // The replaced file keeps its name, unless the user typed a new one here
        const made = toFile(single!);
        const renamed = names[0] !== result.files[0].name;
        replacer.add([renamed || !/\.pdf$/i.test(origin!.name) ? made : new File([made], origin!.name, { type: made.type })]);
      }
      else adder.add(files.map(toFile));
    } catch {
      setBusy(null);
      toast.error("Belum tersimpan", { description: "Periksa koneksi lalu coba lagi." });
    }
  };

  const print = async () => {
    setBusy("print");
    try {
      await printPdf(single!.bytes);
    } catch {
      toast.error("Tidak bisa mencetak dari sini", { description: "Unduh filenya, lalu cetak dari aplikasi PDF." });
    } finally {
      setBusy(null);
    }
  };

  const downloadAll = async () => {
    if (single) return download(toFile(single), toFile(single).name);
    setBusy("zip");
    try {
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      const used = new Set<string>();
      for (const f of files.map(toFile)) {
        let name = f.name;
        for (let n = 2; used.has(name.toLowerCase()); n++) name = f.name.replace(/\.[a-z]+$/, ` (${n})$&`);
        used.add(name.toLowerCase());
        zip.file(name, f);
      }
      download(await zip.generateAsync({ type: "blob" }), `${files[0].name.split(" - ")[0]}.zip`);
    } finally {
      setBusy(null);
    }
  };

  const next = (id: string) => {
    handOver(files.map((f) => ({ file: toFile(f) })));
    router.push(`/alat/${id}?lanjut=1`);
  };
  const suggestions = TOOL_TASKS.filter(
    (t) => isHere(t) && t.id !== toolId && !result.locked && (pictures ? t.input.includes("image") : t.input.includes("pdf") && (single || t.id === "gabung-pdf"))
  )
    .sort((a, b) => Number(!!b.popular) - Number(!!a.popular))
    .slice(0, 4);
  const saving = busy === "save" && failed.length === 0;

  return (
    <section aria-label="Hasil" className="mx-auto max-w-[42rem] animate-rise-in">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-md sm:p-7">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <Check className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold">{single ? (pictures ? "Gambarmu siap" : "PDF-mu siap") : `${files.length} ${what} siap`}</h2>
            <p role="status" className="mt-0.5 text-sm text-muted-foreground">
              {result.note ?? (single ? (pictures ? detailOf(single) : `${single.pages} halaman · ${formatBytes(total)}`) : pictures ? `${formatBytes(total)} semuanya` : `${files.reduce((n, f) => n + f.pages, 0)} halaman · ${formatBytes(total)}`)}
            </p>
          </div>
        </div>

        {result.warning && (
          <InlineAlert tone="warning" className="mt-4">
            {result.warning}
          </InlineAlert>
        )}

        {single ? (
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-surface-muted px-3.5 py-3">
            <FileIcon className={cn("size-5 shrink-0", pictures ? "text-ft-image-text" : "text-ft-pdf-text")} aria-hidden />
            {renaming ? (
              <form
                className="flex min-w-0 flex-1 items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setRenaming(false);
                }}
              >
                <Input aria-label="Nama file" autoFocus value={names[0]} maxLength={140} onChange={(e) => setNames([e.target.value])} className="h-9" />
                <Button type="submit" size="sm">
                  Selesai
                </Button>
              </form>
            ) : (
              <>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">
                  {single.name}.{typeOf(single)}
                </span>
                <IconButton label="Ganti nama file" size="sm" onClick={() => setRenaming(true)}>
                  <Pencil />
                </IconButton>
              </>
            )}
          </div>
        ) : (
          <ul className="mt-5 max-h-64 space-y-1 overflow-y-auto rounded-xl bg-surface-muted p-2">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate">
                  {f.name}.{typeOf(f)}
                </span>
                <span className="shrink-0 text-[13px] text-muted-foreground tabular">{detailOf(f)}</span>
                <IconButton label={`Unduh ${f.name}`} size="sm" onClick={() => download(toFile(f), toFile(f).name)}>
                  <Download />
                </IconButton>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Button variant="primary" size="lg" icon={<Download />} loading={busy === "zip"} onClick={downloadAll}>
            {single ? "Unduh" : "Unduh semua (ZIP)"}
          </Button>
          {single && !pictures && !result.locked && (
            <Button size="lg" icon={<Printer />} loading={busy === "print"} onClick={print}>
              Cetak
            </Button>
          )}
          {!saved && (
            <Button size="lg" icon={<Save />} loading={saving && !replacer.items.length} disabled={saving} onClick={() => save(false)}>
              Simpan ke halamanku
            </Button>
          )}
          {!saved && single && !pictures && origin && (
            <Button size="lg" icon={<RefreshCw />} loading={saving && replacer.items.length > 0} disabled={saving} onClick={() => save(true)}>
              Ganti file asli
            </Button>
          )}
        </div>

        {saved && (
          <InlineAlert tone="success" className="mt-4">
            {saved.replaced ? "File asli sudah diganti" : "Tersimpan"} di wert.web.id/{saved.username}.{" "}
            <ButtonLink href={`/${saved.username}`} variant="link">
              Buka halamanku
            </ButtonLink>
          </InlineAlert>
        )}
        {failed.length > 0 && !saved && (
          <InlineAlert className="mt-4">
            {failed[0].error}{" "}
            <button
              type="button"
              className="font-semibold underline underline-offset-2"
              onClick={() => {
                failed.forEach((i) => active.retry(i.id));
              }}
            >
              Coba lagi
            </button>
          </InlineAlert>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="ghost" icon={<Pencil />} onClick={onAdjust}>
          Ubah pengaturan
        </Button>
        <Button variant="ghost" icon={<RotateCcw />} onClick={onRestart}>
          Mulai dengan file lain
        </Button>
      </div>

      {suggestions.length > 0 && (
        <div className="mt-8">
          <h3 className="text-sm font-semibold">Lanjut dengan hasil ini</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((t) => (
              <Button key={t.id} size="sm" onClick={() => next(t.id)}>
                {t.title}
                <ArrowRight aria-hidden />
              </Button>
            ))}
          </div>
        </div>
      )}

      {signedOut && (
        <Dialog open onClose={() => setSignedOut(false)} title="Masuk ke halamanmu dulu" size="sm" icon={<Save />}>
          <div className="space-y-4 text-sm">
            <p className="text-muted-foreground">Hasilnya tetap di sini. Buka halamanmu di tab baru, lalu kembali dan tekan Simpan lagi.</p>
            <ButtonLink href="/" external variant="primary" onClick={() => setSignedOut(false)}>
              Buka halamanku
            </ButtonLink>
          </div>
        </Dialog>
      )}
    </section>
  );
}
