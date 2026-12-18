"use client";

import { useState } from "react";
import { Check, Clock, FolderDown, LogOut, MessagesSquare, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Mode = "lama" | "wert";

const ROWS = [
  {
    Icon: MessagesSquare,
    before: "Seluruh chat dan kontak ikut terbuka di layar toko",
    after: "Hanya file tugasmu yang tampil",
  },
  {
    Icon: LogOut,
    before: "Sering lupa logout dari WhatsApp Web",
    after: "Sesi berakhir sendiri saat tidak dipakai",
  },
  {
    Icon: FolderDown,
    before: "File terunduh ke folder komputer toko",
    after: "Pratinjau dan cetak langsung dari browser",
  },
  {
    Icon: Search,
    before: "Mencari file di antara puluhan chat",
    after: "Semua file tugas ada di satu halaman",
  },
  {
    Icon: Clock,
    before: "File menumpuk di chat dan komputer",
    after: "File hilang sendiri setelah 24 jam",
  },
];

/**
 * Before/after told on the shop computer itself: one switch flips every row,
 * so the difference is felt, not just read.
 */
export function TraceCompare() {
  const [mode, setMode] = useState<Mode>("lama");
  const isWert = mode === "wert";

  return (
    <section aria-labelledby="compare-title" className="border-y border-border bg-surface">
      <div className="mx-auto grid max-w-[1120px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-14 lg:py-24">
        <div className="reveal">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand-text">Bandingkan</p>
          <h2
            id="compare-title"
            className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-balance sm:text-[2.6rem] sm:leading-[1.08]"
          >
            Komputer fotokopi bukan tempat untuk chat pribadimu
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-[17px]">
            Pilih caranya, lalu lihat apa yang terjadi di komputer toko.
          </p>

          <div
            role="group"
            aria-label="Pilih cara mencetak"
            className="relative mt-7 grid w-full max-w-[420px] grid-cols-2 rounded-2xl border border-border bg-background p-1"
          >
            <span
              aria-hidden
              className={cn(
                "absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl transition-[transform,background-color] duration-300 ease-[var(--ease-out)]",
                isWert ? "translate-x-full bg-primary" : "translate-x-0 bg-danger-subtle ring-1 ring-danger/30"
              )}
            />
            {(
              [
                { id: "lama", label: "WhatsApp" },
                { id: "wert", label: "wert" },
              ] as { id: Mode; label: string }[]
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={mode === o.id}
                onClick={() => setMode(o.id)}
                className={cn(
                  "pressable relative z-10 min-h-11 rounded-xl px-3 text-sm font-semibold transition-colors duration-200",
                  mode === o.id
                    ? o.id === "wert"
                      ? "text-primary-foreground"
                      : "text-danger-text"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {/* "Lewat" is dropped on very narrow phones so each label stays on one line */}
                <span className="max-[359px]:sr-only">Lewat </span>
                {o.label}
              </button>
            ))}
          </div>

          <p aria-live="polite" className="mt-4 flex items-center gap-2 text-sm font-semibold">
            {isWert ? (
              <>
                <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3.5" aria-hidden />
                </span>
                Lima-limanya beres.
              </>
            ) : (
              <>
                <span className="grid size-6 place-items-center rounded-full bg-danger text-white">
                  <X className="size-3.5" aria-hidden />
                </span>
                Lima hal yang bikin was-was.
              </>
            )}
          </p>
        </div>

        {/* The shop computer */}
        <div className="reveal">
          <div
            className={cn(
              "overflow-hidden rounded-2xl border-[3px] bg-background shadow-lg transition-colors duration-300",
              isWert ? "border-primary/70" : "border-foreground/75"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-surface-muted px-4 py-2.5">
              <span className="whitespace-nowrap text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">
                Komputer fotokopian
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors duration-300",
                  isWert ? "bg-brand-subtle text-brand-subtle-foreground" : "bg-danger-subtle text-danger-text"
                )}
              >
                <span className={cn("size-1.5 rounded-full", isWert ? "bg-primary" : "bg-danger")} aria-hidden />
                {isWert ? "Setelah Keluar: tidak ada akun tertinggal" : "Akun pribadi masih login"}
              </span>
            </div>
            <ul className="divide-y divide-border">
              {ROWS.map(({ Icon, before, after }, i) => (
                <li key={before} className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
                  <span
                    className={cn(
                      "relative grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-300",
                      isWert ? "bg-brand-subtle text-brand-subtle-foreground" : "bg-danger-subtle text-danger-text"
                    )}
                    style={{ transitionDelay: `${i * 60}ms` }}
                  >
                    <Icon className="size-5" aria-hidden />
                    <span
                      className={cn(
                        "absolute -bottom-1 -right-1 grid size-4.5 place-items-center rounded-full border-2 border-background text-white transition-colors duration-300",
                        isWert ? "bg-primary-strong" : "bg-danger"
                      )}
                      style={{ transitionDelay: `${i * 60}ms` }}
                      aria-hidden
                    >
                      {isWert ? <Check className="size-2.5 stroke-[3.5]" /> : <X className="size-2.5 stroke-[3.5]" />}
                    </span>
                  </span>
                  <span className="grid min-w-0 flex-1 text-[15px] font-medium">
                    <span
                      className={cn(
                        "[grid-area:1/1] transition-[opacity,transform] duration-300 ease-[var(--ease-out)]",
                        isWert ? "-translate-y-2 opacity-0" : "opacity-100"
                      )}
                      style={{ transitionDelay: `${i * 60}ms` }}
                      aria-hidden={isWert}
                    >
                      {before}
                    </span>
                    <span
                      className={cn(
                        "[grid-area:1/1] transition-[opacity,transform] duration-300 ease-[var(--ease-out)]",
                        isWert ? "opacity-100" : "translate-y-2 opacity-0"
                      )}
                      style={{ transitionDelay: `${i * 60}ms` }}
                      aria-hidden={!isWert}
                    >
                      {after}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
