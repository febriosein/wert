import { Printer, Clock, Link2, FileText, Lock, Check, Presentation } from "lucide-react";
import { cn } from "@/lib/utils";

const ROWS = [
  {
    name: "Makalah Sejarah Bab 2.pdf",
    meta: "1,4 MB",
    badge: "PDF",
    tone: "bg-ft-pdf-subtle text-ft-pdf-text",
    time: "23 jam lagi",
    timeClass: "text-muted-foreground",
    Icon: FileText,
  },
  {
    name: "Laporan Praktikum Kimia.docx",
    meta: "820 KB",
    badge: "Word",
    tone: "bg-ft-doc-subtle text-ft-doc-text",
    time: "5 jam lagi",
    timeClass: "text-warning-text",
    Icon: FileText,
  },
  {
    name: "Presentasi Kelompok 4.pptx",
    meta: "3,1 MB",
    badge: "PPT",
    tone: "bg-ft-slide-subtle text-ft-slide-text",
    time: "20 jam lagi",
    timeClass: "text-muted-foreground",
    Icon: Presentation,
  },
  {
    name: "Poster kelompok",
    meta: "canva.com",
    badge: "Canva",
    tone: "bg-ft-link-subtle text-ft-link-text",
    Icon: Link2,
    link: true,
  },
];

/**
 * A decorative, real-looking crop of the file page sitting on a stack of printed
 * sheets. It mirrors the name being typed in the hero; once the name is valid the
 * rows drop in again so the visitor sees "their" page come alive.
 */
export function ProductPreview({ username, ready = false }: { username: string; ready?: boolean }) {
  const name = username || "namamu";

  return (
    <div aria-hidden className="relative w-full max-w-[480px] select-none pb-10 pt-6 sm:px-4">
      {/* Paper stack behind the window */}
      <div className="absolute inset-x-10 bottom-4 top-2 rotate-[5deg] rounded-2xl border border-border bg-paper paper-lines shadow-sm">
        <span className="absolute right-6 top-0 h-6 w-12 -translate-y-1/2 rounded-md bg-ft-doc/80" />
      </div>
      <div className="absolute inset-x-6 bottom-6 top-4 -rotate-[4deg] rounded-2xl border border-border bg-paper paper-lines shadow-sm">
        <span className="absolute left-8 top-0 h-6 w-12 -translate-y-1/2 rounded-md bg-ft-pdf/80" />
      </div>

      {/* Browser window */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-lg">
        <div className="flex items-center gap-3 border-b border-border bg-surface-muted px-4 py-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-[#ff5f57]/80" />
            <span className="size-2.5 rounded-full bg-[#febc2e]/80" />
            <span className="size-2.5 rounded-full bg-[#28c840]/80" />
          </div>
          <div
            className={cn(
              "flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md border bg-surface px-2.5 text-[13px] transition-colors duration-300",
              ready ? "border-primary/60" : "border-border"
            )}
          >
            <Lock className="size-3 shrink-0 text-subtle-foreground" />
            <span className="text-muted-foreground">wert.web.id/</span>
            <span className={cn("truncate font-semibold", username ? "text-foreground" : "text-subtle-foreground")}>
              {name}
            </span>
            {ready && <Check key={name} className="ml-auto size-3.5 shrink-0 text-brand-text animate-pop-in" />}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold tracking-[-0.01em]">
                {ready ? `Halo, @${name}` : "File tugasmu"}
              </p>
              <p className="text-xs text-muted-foreground tabular">4 item · 5,3 MB dari 100 MB</p>
            </div>
            <span className="shrink-0 rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-[0_2px_0_0_var(--primary-edge)]">
              + Tambah
            </span>
          </div>

          {/* Re-keyed when the name becomes valid so the rows drop in again */}
          <ul key={ready ? `ready-${name}` : "idle"} className="mt-4 divide-y divide-border rounded-xl border border-border">
            {ROWS.map((r, i) => (
              <li
                key={r.name}
                className="flex items-center gap-3 px-3 py-2.5 animate-sheet-drop"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", r.tone)}>
                  <r.Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">{r.name}</p>
                  <p className="flex items-center gap-1 text-[11px] text-muted-foreground tabular">
                    <span className={cn("rounded px-1 font-semibold", r.tone)}>{r.badge}</span>
                    <span>{r.meta}</span>
                    {!r.link && (
                      <span className={cn("inline-flex items-center gap-0.5", r.timeClass)}>
                        · <Clock className="size-3" /> {r.time}
                      </span>
                    )}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-semibold",
                    r.link
                      ? "border border-border text-foreground"
                      : "bg-primary text-primary-foreground shadow-[0_2px_0_0_var(--primary-edge)]"
                  )}
                >
                  {!r.link && <Printer className="size-3.5" />}
                  {r.link ? "Buka" : "Cetak"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Stickers */}
      <div className="absolute -left-1 bottom-0 flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold shadow-md sm:-left-2">
        <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Printer className="size-4" />
        </span>
        <span>
          Siap dicetak
          <span className="block text-[11px] font-medium text-muted-foreground">tanpa login WhatsApp</span>
        </span>
      </div>
      <div className="absolute -right-1 top-0 rotate-[4deg] rounded-lg bg-highlight px-2.5 py-1 text-xs font-bold text-highlight-foreground shadow-sm dark:text-[#3d3200]">
        Hilang dalam 24 jam
      </div>
    </div>
  );
}
