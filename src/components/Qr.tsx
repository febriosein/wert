"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Copy, Check, Smartphone, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface QrSession {
  qrDataUrl: string;
  targetUrl: string;
  expiresAt: Date;
}

// Shared across the empty-state panel and the dialog so the code isn't regenerated.
let cachedSession: QrSession | null = null;

function validCache(): QrSession | null {
  if (cachedSession && cachedSession.expiresAt.getTime() > Date.now() + 30_000) return cachedSession;
  return null;
}

export function clearQrCache() {
  cachedSession = null;
}

export function useQrSession(enabled = true) {
  const [session, setSession] = useState<QrSession | null>(() => validCache());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const refresh = useCallback(async (force = false) => {
    const cached = validCache();
    if (!force && cached) {
      setSession(cached);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/upload-sessions", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      cachedSession = { qrDataUrl: data.qrDataUrl, targetUrl: data.url, expiresAt: new Date(data.expiresAt) };
      setSession(cachedSession);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) void Promise.resolve().then(() => refresh(false));
  }, [enabled, refresh]);

  useEffect(() => {
    if (!enabled) return;
    const t = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(t);
  }, [enabled]);

  const msLeft = session ? session.expiresAt.getTime() - now : 0;
  const minutesLeft = Math.max(0, Math.ceil(msLeft / 60_000));
  const expired = Boolean(session) && msLeft <= 0;

  return { session, loading, error, refresh, minutesLeft, expired };
}

export function QrPanel({ enabled = true, className, compact }: { enabled?: boolean; className?: string; compact?: boolean }) {
  const { session, loading, error, refresh, minutesLeft, expired } = useQrSession(enabled);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(session.targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <div
        className={cn(
          "relative grid place-items-center rounded-2xl border border-border bg-white p-3 shadow-sm",
          compact ? "size-48" : "size-56"
        )}
      >
        {session && !expired ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={session.qrDataUrl} alt="Kode QR untuk mengunggah dari HP" className={cn("size-full object-contain", loading && "opacity-30")} />
        ) : loading ? (
          <div className="flex flex-col items-center gap-2 text-sm text-neutral-500">
            <RefreshCw className="size-6 animate-spin" aria-hidden />
            Membuat kode QR…
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 px-4 text-sm text-neutral-600">
            {expired ? "Kode QR sudah kedaluwarsa." : error ? "Kode QR gagal dibuat." : null}
            <Button size="sm" variant="secondary" onClick={() => refresh(true)} icon={<RefreshCw />}>
              Buat kode baru
            </Button>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3 text-[13px] text-muted-foreground">
        {session && !expired && (
          <span className={cn("inline-flex items-center gap-1 tabular", minutesLeft <= 2 && "text-warning-text")}>
            <Clock className="size-3.5" aria-hidden />
            Berlaku {minutesLeft} menit
          </span>
        )}
        {session && !expired && (
          <button
            type="button"
            onClick={() => refresh(true)}
            disabled={loading}
            className="inline-flex items-center gap-1 font-semibold text-brand-text hover:underline underline-offset-4"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden />
            Perbarui
          </button>
        )}
      </div>

      {session && !expired && !compact && (
        <button
          type="button"
          onClick={copy}
          className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-muted-foreground hover:bg-surface-muted hover:text-foreground"
        >
          {copied ? <Check className="size-3.5 text-brand-text" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          <span className="truncate">{copied ? "Tautan tersalin" : "Salin tautan upload"}</span>
        </button>
      )}
    </div>
  );
}

const STEPS = [
  "Buka kamera HP, arahkan ke kode QR.",
  "Ketuk tautan yang muncul — tidak perlu login.",
  "Pilih file atau foto dokumen. File muncul di layar ini.",
];

export function QrSteps({ className }: { className?: string }) {
  return (
    <ol className={cn("space-y-3 text-left text-[15px]", className)}>
      {STEPS.map((s, i) => (
        <li key={s} className="flex gap-3">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-sunken text-xs font-bold tabular">
            {i + 1}
          </span>
          <span className="pt-px leading-snug">{s}</span>
        </li>
      ))}
    </ol>
  );
}

export function QrDialog({ open, onClose, username }: { open: boolean; onClose: () => void; username: string }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      icon={
        <span className="grid size-10 place-items-center rounded-xl bg-brand-subtle text-brand-subtle-foreground">
          <Smartphone className="size-5" />
        </span>
      }
      title="Kirim file dari HP"
      description={
        <>
          File akan masuk ke <strong className="font-semibold text-foreground">wert.web.id/{username}</strong> tanpa login di HP.
        </>
      }
    >
      <div className="grid items-center gap-8 py-2 sm:grid-cols-[auto_1fr]">
        <QrPanel enabled={open} />
        <div>
          <QrSteps />
          <p className="mt-5 rounded-lg bg-surface-muted px-3.5 py-3 text-[13px] leading-snug text-muted-foreground">
            Kode berlaku 10 menit dan hanya bisa dipakai untuk mengirim file ke halaman ini, bukan untuk membukanya.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
