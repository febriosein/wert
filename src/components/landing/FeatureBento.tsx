"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Lock, Pin, QrCode, Smartphone, TimerReset, UserRound } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const DAY = 24 * 60 * 60 * 1000;

/**
 * "Dibuat untuk komputer umum" — each promise comes with a small thing to touch.
 */
export function FeatureBento() {
  return (
    <section aria-labelledby="features-title" className="mx-auto w-full max-w-[1120px] px-4 py-16 sm:px-6 lg:py-24">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[40rem] reveal">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand-text">Aman di komputer umum</p>
          <h2
            id="features-title"
            className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-balance sm:text-[2.6rem] sm:leading-[1.08]"
          >
            Dibuat untuk komputer yang dipakai bergantian
          </h2>
        </div>
        <Link href="/privacy" className="text-sm font-semibold text-brand-text underline-offset-4 hover:underline">
          Baca kebijakan privasi
        </Link>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <CountdownCard className="lg:row-span-2" />
        <PinHashCard />
        <QrCard />
        <FileTypesCard className="md:col-span-2" />
      </div>
    </section>
  );
}

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("reveal flex flex-col rounded-3xl border border-border bg-surface p-5 sm:p-6", className)}>
      {children}
    </div>
  );
}

function CardTitle({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <>
      <span className="grid size-10 place-items-center rounded-xl bg-brand-subtle text-brand-subtle-foreground [&_svg]:size-5">
        {icon}
      </span>
      <h3 className="mt-4 font-display text-xl font-bold tracking-[-0.01em]">{title}</h3>
      <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
    </>
  );
}

/* ------------------------------------------------------------------ */

function CountdownCard({ className }: { className?: string }) {
  // A sample file that started with ~8 hours left; ticks live, can be extended or kept.
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [autoDelete, setAutoDelete] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  // Announced only on the visitor's own actions, never on every tick.
  const [announce, setAnnounce] = useState("");

  useEffect(() => {
    const start = Date.now();
    void Promise.resolve().then(() => {
      setNow(start);
      setExpiresAt(start + 8 * 60 * 60 * 1000 - 17 * 60 * 1000);
    });
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const left = expiresAt && now ? Math.max(0, expiresAt - now) : 8 * 60 * 60 * 1000 - 17 * 60 * 1000;
  const fraction = autoDelete ? left / DAY : 1;
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");

  const R = 52;
  const C = 2 * Math.PI * R;
  const tone = !autoDelete ? "text-subtle-foreground" : fraction < 0.25 ? "text-danger" : fraction < 0.5 ? "text-warning-solid" : "text-primary";

  return (
    <Card className={className}>
      <CardTitle
        icon={<TimerReset />}
        title="Hilang sendiri dalam 24 jam"
        body="Setiap file punya hitung mundur. Mau lebih lama? Perpanjang, atau matikan hapus otomatis untuk file itu."
      />

      <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-2xl bg-surface-muted p-5">
        <div className="relative size-40">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r={R} fill="none" strokeWidth="10" className="stroke-surface-sunken" />
            <circle
              cx="60"
              cy="60"
              r={R}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              stroke="currentColor"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - Math.min(1, Math.max(0.02, fraction)))}
              className={cn("transition-[stroke-dashoffset,color] duration-700 ease-[var(--ease-out)]", tone)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {autoDelete ? (
              <>
                <span aria-hidden className="font-display text-2xl font-bold tabular tracking-[-0.02em]">
                  {pad(h)}:{pad(m)}:{pad(s)}
                </span>
                <span className="text-xs font-medium text-muted-foreground">lagi</span>
              </>
            ) : (
              <>
                <Pin className="size-6 text-muted-foreground" aria-hidden />
                <span className="mt-1 text-xs font-semibold text-muted-foreground">Tanpa batas</span>
              </>
            )}
          </div>
        </div>
        <p className="mt-3 text-sm font-semibold">Laporan Praktikum.docx</p>
        <p className="sr-only">Contoh: file ini terhapus otomatis sekitar {h} jam lagi.</p>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>

        <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <label className="flex items-center gap-2.5 text-sm font-medium">
            <Switch
              checked={autoDelete}
              onCheckedChange={(v) => {
                setAutoDelete(v);
                setAnnounce(v ? "Hapus otomatis dinyalakan lagi." : "Hapus otomatis dimatikan. File disimpan sampai kamu hapus.");
              }}
              aria-label="Hapus otomatis"
            />
            Hapus otomatis
          </label>
          <button
            type="button"
            disabled={!autoDelete}
            onClick={() => {
              setExpiresAt(Date.now() + DAY);
              setAnnounce("Diperpanjang menjadi 24 jam dari sekarang.");
            }}
            className="pressable inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-sunken disabled:opacity-50"
          >
            <TimerReset className="size-4" aria-hidden />
            +24 jam
          </button>
        </div>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

function PinHashCard() {
  const [showStored, setShowStored] = useState(false);
  return (
    <Card>
      <CardTitle
        icon={<Lock />}
        title="PIN tidak disimpan mentah"
        body="PIN 4 angkamu diubah jadi kode acak (hash) sebelum disimpan, dan halaman dikunci sementara setelah beberapa kali salah."
      />
      <div className="mt-5 rounded-2xl bg-surface-muted p-4">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle-foreground">
          {showStored ? "Yang kami simpan" : "Yang kamu ketik"}
        </p>
        <div className="mt-2 grid min-h-12 items-center" aria-live="polite">
          {showStored ? (
            <span key="hash" className="animate-fade-in">
              <code aria-hidden className="break-all font-mono text-[12px] leading-relaxed text-foreground">
                $argon2id$v=19$m=19456,t=2,p=1$Xk9v…q2Lw$8fJc…tA0
              </code>
              <span className="sr-only">Kode acak panjang (hash), bukan angka PIN-mu.</span>
            </span>
          ) : (
            <span key="pin" className="flex gap-2 animate-fade-in" aria-label="PIN contoh 4 8 2 7">
              {["4", "8", "2", "7"].map((d, i) => (
                <span
                  key={i}
                  className="grid size-11 place-items-center rounded-xl border-2 border-border bg-surface font-display text-xl font-bold"
                >
                  {d}
                </span>
              ))}
            </span>
          )}
        </div>
        <button
          type="button"
          aria-pressed={showStored}
          onClick={() => setShowStored((v) => !v)}
          className="pressable mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand-text hover:bg-brand-subtle -ml-2"
        >
          {showStored ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          {showStored ? "Kembali ke PIN" : "Lihat yang disimpan"}
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

function QrCard() {
  return (
    <Card className="group">
      <CardTitle
        icon={<Smartphone />}
        title="Kirim dari HP tanpa login"
        body="Di komputer toko, tekan “Dari HP”, lalu scan QR-nya. File yang kamu pilih langsung muncul di layar."
      />
      <div className="mt-5 flex items-center gap-4 rounded-2xl bg-surface-muted p-4">
        <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface">
          <QrCode className="size-14 text-foreground" aria-hidden />
          <span
            aria-hidden
            className="absolute inset-x-1 top-1 h-0.5 rounded-full bg-primary opacity-0 shadow-[0_0_8px_var(--primary)] [--scan-distance:72px] group-hover:opacity-100 group-hover:animate-scan"
          />
        </span>
        <ul className="space-y-1.5 text-[13px] text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden /> HP tidak perlu login atau PIN
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden /> Kode QR kedaluwarsa sendiri
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden /> Bisa juga langsung memotret
          </li>
        </ul>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */

const TYPES = [
  { label: "PDF", cls: "bg-ft-pdf-subtle text-ft-pdf-text" },
  { label: "Word", cls: "bg-ft-doc-subtle text-ft-doc-text" },
  { label: "Excel", cls: "bg-ft-sheet-subtle text-ft-sheet-text" },
  { label: "PowerPoint", cls: "bg-ft-slide-subtle text-ft-slide-text" },
  { label: "JPG · PNG · HEIC", cls: "bg-ft-image-subtle text-ft-image-text" },
  { label: "ZIP", cls: "bg-ft-other-subtle text-ft-other-text" },
  { label: "Google Drive", cls: "bg-ft-link-subtle text-ft-link-text" },
  { label: "Canva", cls: "bg-ft-link-subtle text-ft-link-text" },
];

function FileTypesCard({ className }: { className?: string }) {
  return (
    <Card className={cn("gap-5 lg:flex-row lg:items-center", className)}>
      <div className="lg:max-w-[18rem]">
        <CardTitle
          icon={<UserRound />}
          title="Tanpa email, nomor HP, atau kata sandi"
          body="Cukup nama halaman. Simpan semua jenis file tugas, sampai 50 MB per file."
        />
      </div>
      <div className="flex flex-1 flex-col gap-4">
        <ul className="flex flex-wrap gap-2" aria-label="Jenis file yang didukung">
          {TYPES.map((t) => (
            <li
              key={t.label}
              className={cn(
                "rounded-xl px-3 py-2 text-sm font-semibold transition-transform duration-200 ease-[var(--ease-out)] [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:-rotate-2",
                t.cls
              )}
            >
              {t.label}
            </li>
          ))}
        </ul>
        <Link
          href="/alat"
          className="group/link inline-flex w-fit items-center gap-1.5 rounded-lg text-sm font-semibold text-brand-text underline-offset-4 hover:underline"
        >
          Perlu menggabung atau mengompres PDF dulu? Buka Alat PDF
          <ArrowRight className="size-4 transition-transform duration-200 group-hover/link:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}
