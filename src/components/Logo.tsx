import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  size?: "sm" | "md";
  className?: string;
  /** Hide the ".web.id" part on very narrow screens. */
  compact?: boolean;
}

export function LogoMark({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo-transparent.png" alt="" aria-hidden className={cn("object-contain", className)} />
  );
}

export function Logo({ href = "/", size = "md", className, compact }: LogoProps) {
  return (
    <Link
      href={href}
      prefetch
      aria-label="wert.web.id — beranda"
      className={cn("group inline-flex items-center gap-2 rounded-lg -m-1 p-1", className)}
    >
      <span
        className={cn(
          "grid place-items-center rounded-[10px] bg-surface border border-border shadow-xs overflow-hidden",
          size === "md" ? "size-9" : "size-8"
        )}
      >
        <LogoMark className={size === "md" ? "size-7" : "size-6"} />
      </span>
      <span
        className={cn(
          "font-display font-bold tracking-[-0.02em] leading-none text-foreground",
          size === "md" ? "text-xl" : "text-lg"
        )}
      >
        wert
        <span className={cn("text-muted-foreground font-semibold", compact && "max-[380px]:hidden")}>.web.id</span>
      </span>
    </Link>
  );
}
