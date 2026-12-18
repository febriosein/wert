"use client";

import { use, useEffect, useState } from "react";
import { FileUp, Link2, Monitor, AlertCircle, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Dropzone, UploadQueue } from "@/components/Dropzone";
import { LinkForm } from "@/components/AddLinkModal";
import { useToast } from "@/components/ui/toast";
import { useUploader } from "@/hooks/useUploader";
import { cn } from "@/lib/utils";

interface PageProps {
  params: Promise<{ token: string }>;
}

interface SessionInfo {
  valid: boolean;
  username: string;
  filesUploaded: number;
  maxFiles: number;
}

export default function MobileUploadPage({ params }: PageProps) {
  const { token } = use(params);
  const toast = useToast();

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(0);
  const [tab, setTab] = useState<"files" | "link">("files");

  const uploader = useUploader({ token, onUploaded: () => setSent((n) => n + 1) });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/u/${token}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.valid) setError(data.error || "Kode QR ini sudah kedaluwarsa.");
        else setSession(data);
      } catch {
        if (!cancelled) setError("Tidak bisa terhubung. Periksa koneksi internet HP-mu.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Warn before closing the tab while an upload is still running
  useEffect(() => {
    if (!uploader.busy) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploader.busy]);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 items-center justify-between border-b border-border px-4">
        <Logo size="sm" href="/" />
        {session && (
          <span className="max-w-[50%] truncate rounded-full bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand-subtle-foreground">
            ke @{session.username}
          </span>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-10 pt-6">
        {!session && !error ? (
          <div className="space-y-4" aria-busy aria-label="Menghubungkan">
            <div className="h-8 w-3/4 animate-pulse rounded bg-surface-sunken" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-surface-sunken" />
            <div className="mt-6 h-64 animate-pulse rounded-2xl bg-surface-sunken" />
          </div>
        ) : error ? (
          <div className="my-auto text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-danger-subtle text-danger-text">
              <AlertCircle className="size-6" aria-hidden />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-[-0.02em]">Kode QR tidak aktif</h1>
            <p className="mt-2 text-muted-foreground">{error}</p>
            <p className="mt-4 rounded-xl bg-surface-muted p-4 text-left text-sm leading-relaxed text-muted-foreground">
              Di komputer, buka halamanmu lalu tekan <strong className="text-foreground">Dari HP</strong> untuk membuat kode QR
              baru, kemudian scan lagi.
            </p>
          </div>
        ) : (
          <>
            <h1 className="font-display text-[1.75rem] font-bold leading-tight tracking-[-0.025em]">Kirim ke komputer</h1>
            <p className="mt-1.5 text-muted-foreground">
              File masuk ke <strong className="font-semibold text-foreground">wert.web.id/{session!.username}</strong> dan langsung
              tampil di layar komputer.
            </p>

            <div role="tablist" aria-label="Jenis kiriman" className="mt-6 grid grid-cols-2 rounded-xl bg-surface-sunken p-1">
              {(
                [
                  { id: "files", label: "File / foto", Icon: FileUp },
                  { id: "link", label: "Tautan", Icon: Link2 },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  aria-controls={`panel-${id}`}
                  onClick={() => setTab(id)}
                  className={cn(
                    "flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors",
                    tab === id ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground"
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>

            <div id={`panel-${tab}`} role="tabpanel" className="mt-4">
              {tab === "files" ? (
                <div className="flex flex-col gap-3">
                  <Dropzone onFiles={uploader.add} title="Pilih file tugas" hint="PDF, Word, Excel, PPT, foto, ZIP · maks. 50 MB" />
                  <UploadQueue items={uploader.items} onCancel={uploader.cancel} onRetry={uploader.retry} onClear={uploader.clearFinished} />
                </div>
              ) : (
                <div className="rounded-2xl border border-border bg-surface p-4">
                  <LinkForm
                    endpoint={`/api/u/${token}/link`}
                    autoFocus={false}
                    submitLabel="Kirim tautan"
                    onSaved={() => {
                      setSent((n) => n + 1);
                      toast.success("Tautan terkirim", { description: "Sudah muncul di layar komputer." });
                    }}
                  />
                </div>
              )}
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
              {sent > 0 ? (
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand-text" aria-hidden />
              ) : (
                <Monitor className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <p className="text-sm leading-snug text-muted-foreground" aria-live="polite">
                {sent > 0 ? (
                  <>
                    <strong className="font-semibold text-foreground">{sent} item terkirim.</strong> Cek layar komputer — kamu bisa
                    menutup halaman ini setelah selesai.
                  </>
                ) : (
                  "Halaman ini tidak perlu login dan hanya bisa mengirim file, bukan melihat isi halamanmu."
                )}
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
