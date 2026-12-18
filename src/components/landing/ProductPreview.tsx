import { FileText } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { cn } from "@/lib/utils";

// Decorative barcode (bar widths in px). Fixed so server and client render the same.
const BARS = [3, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1];

// Ink colours are fixed: everything here is printed on paper, whatever the site theme.
const INK = "text-paper-ink";
const LABEL = "text-[10px] font-bold uppercase tracking-[0.16em] text-paper-ink/45";

/**
 * Hero illustration: a "tiket cetak" (print pass). Your page name is the ticket
 * that gets your files from your phone to the print-shop printer, valid 24 hours.
 * Decorative only — nothing here is a control. When the typed name becomes valid,
 * the ticket is re-issued with that name and stamped "Siap dicetak".
 */
export function ProductPreview({ username, ready = false }: { username: string; ready?: boolean }) {
  const name = ready && username ? username : "namamu";

  return (
    <div aria-hidden className="pointer-events-none relative w-full max-w-[440px] select-none px-1 pb-6 pt-16">
      {/* Files tucked in behind the ticket */}
      <Sheet className="left-[10%] top-2 -rotate-[10deg]" band="bg-[#e5484d]" tag="PDF" />
      <Sheet className="left-[38%] top-0 rotate-[3deg]" band="bg-[#f97316]" tag="PPTX" />
      <Sheet className="right-[8%] top-5 rotate-[11deg]" band="bg-[#3b82f6]" tag="DOCX" />

      {/* The ticket */}
      <div
        key={ready ? "issued" : "blank"}
        className="relative -rotate-[3deg] drop-shadow-[0_22px_28px_rgb(20_36_27/0.2)] animate-rise-in dark:drop-shadow-[0_22px_28px_rgb(0_0_0/0.55)]"
      >
        <div className="ticket-notch flex overflow-hidden rounded-[22px] bg-paper">
          {/* Main part */}
          <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5">
                <LogoMark className="size-5" />
                <span className={cn("font-display text-[15px] font-bold tracking-[-0.02em]", INK)}>wert</span>
              </span>
              {ready ? (
                // Rubber stamp once the name is valid
                <span
                  className="-my-1 rotate-[-7deg] rounded-md border-2 border-[#0d7d4e] px-2 py-0.5 text-[11px] font-black uppercase tracking-[0.12em] text-[#0d7d4e] animate-pop-in"
                  style={{ animationDelay: "220ms" }}
                >
                  Siap dicetak
                </span>
              ) : (
                <span className={LABEL}>Tiket cetak</span>
              )}
            </div>

            {/* Route: phone → printer */}
            <div className="mt-5 flex items-end gap-3">
              <div>
                <p className={LABEL}>Dari</p>
                <p className={cn("font-display text-[1.6rem] font-bold leading-none tracking-[-0.03em] sm:text-[1.8rem]", INK)}>HP</p>
              </div>
              <div className="relative mb-[0.6rem] flex-1">
                <span className="block border-t-2 border-dashed border-paper-ink/20" />
                <span className="absolute left-1/2 top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#19c37d] text-[#072918] ring-4 ring-paper">
                  <FileText className="size-3.5" />
                </span>
              </div>
              <div className="text-right">
                <p className={LABEL}>Ke</p>
                <p className={cn("font-display text-[1.6rem] font-bold leading-none tracking-[-0.03em] sm:text-[1.8rem]", INK)}>
                  Printer
                </p>
              </div>
            </div>

            {/* The page address */}
            <div className="mt-5 rounded-xl bg-paper-ink/[0.05] px-3.5 py-3">
              <p className={LABEL}>Halamanmu</p>
              <p className="mt-1.5 font-display text-sm font-semibold text-paper-ink/45">wert.web.id/</p>
              <p
                className={cn(
                  "font-display font-bold leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]",
                  name.length > 14 ? "text-[1.05rem] sm:text-[1.15rem]" : "text-[1.3rem] sm:text-[1.45rem]"
                )}
              >
                <span
                  className={cn(
                    "[box-decoration-break:clone] [-webkit-box-decoration-break:clone]",
                    ready
                      ? "bg-[linear-gradient(transparent_55%,#ffe45c_55%,#ffe45c_92%,transparent_92%)] text-paper-ink"
                      : "text-paper-ink/30 underline decoration-dashed decoration-2 underline-offset-4"
                  )}
                >
                  {name}
                </span>
              </p>
            </div>
          </div>

          {/* Stub */}
          <div className="flex w-[30%] shrink-0 flex-col items-center justify-between border-l-2 border-dashed border-[#072918]/25 bg-[#19c37d] px-2 py-5 text-[#072918] sm:py-6">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] opacity-70">Berlaku</p>
            <div className="text-center">
              <p className="font-display text-[2.6rem] font-bold leading-[0.9] tracking-[-0.05em] sm:text-[3rem]">24</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em]">jam</p>
            </div>
            <div className="flex h-8 items-stretch gap-[2px]">
              {BARS.map((w, i) => (
                <span key={i} className="bg-[#072918]/80" style={{ width: w }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sheet({ className, band, tag }: { className: string; band: string; tag: string }) {
  return (
    <div
      className={cn(
        "absolute h-40 w-[7.5rem] overflow-hidden rounded-xl bg-paper shadow-md ring-1 ring-black/5 sm:w-32",
        className
      )}
    >
      <span className={cn("block h-2", band)} />
      <div className="p-3">
        <span className="text-[10px] font-bold tracking-[0.08em] text-paper-ink/70">{tag}</span>
        <span className="mt-2 block h-1.5 w-4/5 rounded-full bg-paper-ink/15" />
        <span className="mt-1.5 block h-1.5 w-3/5 rounded-full bg-paper-ink/10" />
        <span className="mt-1.5 block h-1.5 w-2/3 rounded-full bg-paper-ink/10" />
      </div>
    </div>
  );
}
