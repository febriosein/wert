import { Printer, Clock, Link2, FileText, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A static, real-looking crop of the file page. It mirrors the name being typed in
 * the hero so visitors see exactly what they are about to open.
 */
export function ProductPreview({ username }: { username: string }) {
  const name = username || "namamu";
  const rows = [
    {
      name: "Makalah Sejarah Bab 2.pdf",
      meta: "1,4 MB",
      badge: "PDF",
      badgeClass: "bg-ft-pdf-subtle text-ft-pdf-text",
      time: "23 jam lagi",
      timeClass: "text-muted-foreground",
      action: "Cetak",
    },
    {
      name: "Laporan Praktikum Kimia.docx",
      meta: "820 KB",
      badge: "Word",
      badgeClass: "bg-ft-doc-subtle text-ft-doc-text",
      time: "5 jam lagi",
      timeClass: "text-warning-text",
      action: "Cetak",
    },
    {
      name: "Poster kelompok",
      meta: "canva.com",
      badge: "Canva",
      badgeClass: "bg-ft-link-subtle text-ft-link-text",
      time: "Tautan",
      timeClass: "text-muted-foreground",
      action: "Buka",
      link: true,
    },
  ];

  return (
    <div
      aria-hidden
      className="relative w-full max-w-[480px] select-none rounded-2xl border border-border bg-surface shadow-lg overflow-hidden"
    >
      {/* Browser chrome */}
      <div className="flex items-center gap-3 border-b border-border bg-surface-muted px-4 py-3">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-border-strong/35" />
          <span className="size-2.5 rounded-full bg-border-strong/35" />
          <span className="size-2.5 rounded-full bg-border-strong/35" />
        </div>
        <div className="flex h-7 flex-1 items-center gap-1.5 rounded-md bg-surface px-2.5 text-[13px] border border-border min-w-0">
          <Lock className="size-3 text-subtle-foreground shrink-0" />
          <span className="text-muted-foreground">wert.web.id/</span>
          <span className={cn("font-semibold truncate", username ? "text-foreground" : "text-subtle-foreground")}>
            {name}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold tracking-[-0.01em]">File tugasmu</p>
            <p className="text-xs text-muted-foreground tabular">3 item · 2,2 MB dari 100 MB</p>
          </div>
          <span className="rounded-md bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground">+ Tambah</span>
        </div>

        <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center gap-3 px-3 py-2.5">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", r.badgeClass)}>
                {r.link ? <Link2 className="size-4" /> : <FileText className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold">{r.name}</p>
                <p className="flex items-center gap-1 text-[11px] text-muted-foreground tabular">
                  <span className={cn("rounded px-1 font-semibold", r.badgeClass)}>{r.badge}</span>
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
                  r.link ? "border border-border text-foreground" : "bg-primary text-primary-foreground"
                )}
              >
                {!r.link && <Printer className="size-3.5" />}
                {r.action}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
