"use client";

import type { CSSProperties, PointerEvent } from "react";
import { Check, GraduationCap, Link2 } from "lucide-react";
import { useReducedMotion } from "@/hooks/useMotion";
import { cn } from "@/lib/utils";

/* Elevation scale for this composition (dimensional layering): sheet → cover → glass card. */
const E1 = "shadow-[0_1px_2px_rgb(var(--shadow-color)/0.06),0_6px_14px_rgb(var(--shadow-color)/0.07)]";
const E2 = "shadow-[0_2px_4px_rgb(var(--shadow-color)/0.06),0_14px_28px_rgb(var(--shadow-color)/0.10)]";
const E3 = "shadow-[0_4px_10px_rgb(var(--shadow-color)/0.07),0_30px_60px_-12px_rgb(var(--shadow-color)/0.28)]";
const E4 = "group-hover:shadow-[0_6px_14px_rgb(var(--shadow-color)/0.08),0_44px_80px_-14px_rgb(var(--shadow-color)/0.34)]";
const GLASS =
  "border border-white/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#1b241f]/85";

/* Every layer eases between states; nothing snaps. */
const MOVE =
  "transition-[translate,rotate,scale,box-shadow,opacity] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none";

/**
 * Parallax: the pointer position (--px/--py, -1..1) shifts each layer by its depth,
 * and a hover offset (--hx/--hy, set per layer with group-hover) is added on top.
 * Uses the individual `translate` property so it never fights the entry animations,
 * which run on `transform`.
 */
const depth = (n: number, extra?: CSSProperties): CSSProperties => ({
  translate: `calc(var(--px) * ${n}px + var(--hx, 0px)) calc(var(--py) * ${n}px + var(--hy, 0px))`,
  ...extra,
});

/**
 * Hero illustration: an assignment cover page on a fanned stack of sheets, with two
 * frosted cards for the page address and the 24-hour countdown. Hover fans the stack
 * out and lifts the cover; the layers follow the mouse at different depths.
 * Decorative only (hidden from assistive tech); the address card fills in as the
 * name is typed.
 */
export function ProductPreview({ username, ready = false }: { username: string; ready?: boolean }) {
  const name = ready && username ? username : "namamu";
  const reduced = useReducedMotion();

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    e.currentTarget.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const onLeave = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--px", "0");
    e.currentTarget.style.setProperty("--py", "0");
  };

  return (
    <div
      aria-hidden
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="group relative aspect-[1/1.04] w-full max-w-[440px] cursor-default select-none [--px:0] [--py:0]"
    >
      {/* Soft light behind the stack. Each gradient fades out inside its own box
          (closest-side), so there is never a hard edge to clip. */}
      <div
        className={cn(
          "pointer-events-none absolute -inset-[16%] bg-[radial-gradient(closest-side_at_38%_40%,rgb(25_195_125/0.42),transparent),radial-gradient(closest-side_at_66%_68%,rgb(255_228_92/0.46),transparent)] opacity-90 blur-2xl dark:opacity-45 group-hover:scale-110 group-hover:opacity-100 dark:group-hover:opacity-60",
          MOVE
        )}
        style={depth(-10)}
      />

      {/* Back sheets: fan further apart on hover */}
      <Sheet
        className={cn(
          "left-[33%] top-[9%] rotate-[9deg] [--hx:0px] [--hy:0px] group-hover:rotate-[15deg] group-hover:[--hx:22px] group-hover:[--hy:6px]",
          E1
        )}
        style={depth(5, { animationDelay: "0ms" })}
      >
        <Lines />
      </Sheet>
      <Sheet
        className={cn(
          "left-[9%] top-[13%] -rotate-[8deg] [--hx:0px] [--hy:0px] group-hover:-rotate-[14deg] group-hover:[--hx:-22px] group-hover:[--hy:8px]",
          E2
        )}
        style={depth(7, { animationDelay: "80ms" })}
      >
        <span className="block h-[22%] rounded-md bg-[linear-gradient(135deg,#d7efe2,#f3f8d9)]" />
        <Lines className="mt-3" />
      </Sheet>

      {/* Front: the cover page, drawn only with lines. Lifts and straightens on hover. */}
      <Sheet
        className={cn(
          "left-[21%] top-[6%] -rotate-[2deg] [--hy:0px] group-hover:rotate-0 group-hover:scale-[1.03] group-hover:[--hy:-10px]",
          E3,
          E4
        )}
        style={depth(11, { animationDelay: "160ms" })}
      >
        <div className="flex h-full flex-col items-center">
          <span className="block h-1 w-[34%] rounded-full bg-paper-ink/20" />

          <span className="mt-[9%] block h-2.5 w-[72%] rounded-full bg-paper-ink/75" />
          <span className="relative mt-2 block w-[56%]">
            <span
              className={cn(
                "absolute -inset-x-1.5 -bottom-1 top-1 origin-left rounded-sm bg-[#ffe45c] group-hover:scale-x-[1.18]",
                MOVE
              )}
            />
            <span className="relative block h-2.5 rounded-full bg-paper-ink/75" />
          </span>
          <span className="mt-3 block h-1.5 w-[44%] rounded-full bg-paper-ink/25" />

          <span className="mt-[10%] grid aspect-square w-[22%] place-items-center rounded-full border-2 border-paper-ink/12 bg-[#e4faec] text-[#0d7d4e]">
            <GraduationCap
              className={cn("size-1/2 group-hover:-rotate-[14deg] group-hover:scale-110", MOVE)}
              strokeWidth={1.75}
            />
          </span>

          <span className="mt-[10%] block h-1 w-[26%] rounded-full bg-paper-ink/20" />
          <span className="mt-2.5 block h-1.5 w-[50%] rounded-full bg-paper-ink/40" />
          <span className="mt-1.5 block h-1.5 w-[56%] rounded-full bg-paper-ink/40" />
          <span className="mt-1.5 block h-1.5 w-[38%] rounded-full bg-paper-ink/40" />

          <span className="mt-auto block w-full border-t border-paper-ink/10 pt-2.5">
            <span className="mx-auto block h-1 w-[40%] rounded-full bg-paper-ink/20" />
          </span>
        </div>
      </Sheet>

      {/* Glass card: the page address — drifts out to the left on hover */}
      <div
        className={cn(
          "absolute left-0 top-[62%] flex max-w-[78%] items-center gap-2.5 rounded-2xl py-2.5 pl-2.5 pr-3.5 animate-pop-in sm:-left-3",
          "[--hx:0px] group-hover:[--hx:-12px] group-hover:scale-[1.03]",
          GLASS,
          E3,
          MOVE
        )}
        style={depth(18, { animationDelay: "420ms" })}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Link2 className="size-[18px]" />
        </span>
        <span className="min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Halamanmu</span>
          <span className="flex min-w-0 items-center gap-1 text-[13px] sm:text-sm">
            <span className="text-muted-foreground">wert.web.id/</span>
            <span className={cn("truncate font-bold", ready ? "text-foreground" : "text-subtle-foreground")}>{name}</span>
            {ready && <Check key={name} className="size-4 shrink-0 text-brand-text animate-pop-in" />}
          </span>
        </span>
      </div>

      {/* Glass card: the 24-hour countdown — drifts right, ring spins once on hover */}
      <div
        className={cn(
          "absolute right-0 top-[30%] flex items-center gap-2.5 rounded-2xl py-2.5 pl-2.5 pr-3.5 animate-pop-in sm:-right-2",
          "[--hx:0px] [--hy:0px] group-hover:[--hx:12px] group-hover:[--hy:-6px] group-hover:scale-[1.03]",
          GLASS,
          E2,
          MOVE
        )}
        style={depth(15, { animationDelay: "560ms" })}
      >
        <svg
          viewBox="0 0 36 36"
          className="size-9 shrink-0 -rotate-90 transition-[rotate] duration-700 ease-[var(--ease-out)] group-hover:rotate-[270deg] motion-reduce:transition-none"
        >
          <circle cx="18" cy="18" r="14" fill="none" strokeWidth="4" className="stroke-surface-sunken" />
          <circle
            cx="18"
            cy="18"
            r="14"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="88"
            strokeDashoffset="10"
            className="stroke-primary"
          />
        </svg>
        <span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Hilang otomatis</span>
          <span className="block font-display text-sm font-bold tabular">dalam 24 jam</span>
        </span>
      </div>
    </div>
  );
}

function Sheet({ className, style, children }: { className: string; style: CSSProperties; children?: React.ReactNode }) {
  return (
    <div
      className={cn("absolute aspect-[1/1.414] w-[58%] rounded-[10px] bg-paper p-[7%] animate-sheet-drop", MOVE, className)}
      style={style}
    >
      {children}
    </div>
  );
}

function Lines({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {["w-3/5", "w-full", "w-11/12", "w-full", "w-4/5", "w-full", "w-2/3"].map((w, i) => (
        <span key={i} className={cn("block h-1.5 rounded-full", i === 0 ? "bg-paper-ink/25" : "bg-paper-ink/10", w)} />
      ))}
    </div>
  );
}
