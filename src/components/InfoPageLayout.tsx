"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface InfoPageLayoutProps {
  title: string;
  subtitle: string;
  /** Optional context line shown quietly above the title. */
  badge?: string;
  children: ReactNode;
}

const LAST_UPDATED = { label: "18 Desember 2026", iso: "2026-12-18" };

const PAGES = [
  { href: "/bantuan", label: "Bantuan", aliases: ["/help"] },
  { href: "/privacy", label: "Privasi", aliases: [] },
  { href: "/terms", label: "Syarat", aliases: [] },
];

export function InfoPageLayout({ title, subtitle, badge, children }: InfoPageLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-[760px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:pb-24">
          <Link
            href="/"
            className={cn(
              buttonClasses({ variant: "ghost", size: "md" }),
              "-ml-3 px-3 text-muted-foreground hover:text-foreground"
            )}
          >
            <ArrowLeft aria-hidden />
            Beranda
          </Link>

          <header className="mt-6 sm:mt-8">
            {badge && <p className="mb-2 text-sm font-medium text-muted-foreground">{badge}</p>}
            <h1 className="font-display text-[2rem] font-bold leading-[1.1] tracking-[-0.025em] text-balance sm:text-[2.5rem]">
              {title}
            </h1>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-muted-foreground sm:text-[17px]">{subtitle}</p>
            <p className="mt-4 text-sm text-subtle-foreground">
              Terakhir diperbarui: <time dateTime={LAST_UPDATED.iso}>{LAST_UPDATED.label}</time>
            </p>
          </header>

          <nav aria-label="Halaman informasi" className="mt-8">
            <ul className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-surface-muted p-1 sm:inline-grid">
              {PAGES.map((page) => {
                const active = pathname === page.href || page.aliases.includes(pathname ?? "");
                return (
                  <li key={page.href}>
                    <Link
                      href={page.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "pressable flex h-10 items-center justify-center rounded-lg px-5 text-sm font-medium whitespace-nowrap",
                        active
                          ? "bg-surface font-semibold text-foreground shadow-sm ring-1 ring-border"
                          : "text-muted-foreground hover:bg-surface/60 hover:text-foreground"
                      )}
                    >
                      {page.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-10 sm:mt-12">{children}</div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

/* ------------------------------------------------------------------
   Shared building blocks for the long-form pages (privacy, terms).
   Kept here so both pages read the same without a separate file.
   ------------------------------------------------------------------ */

/** Plain-language summary shown before the detailed sections. */
export function InfoSummary({ items }: { items: ReactNode[] }) {
  return (
    <section aria-labelledby="ringkasnya" className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-7">
      <h2 id="ringkasnya" className="font-display text-xl font-bold tracking-[-0.02em]">
        Ringkasnya
      </h2>
      <ul className="mt-4 space-y-3 text-[15px] leading-relaxed sm:text-base">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3">
            <Check className="mt-[0.2em] size-[18px] shrink-0 text-brand-text" aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A detailed section with a linkable heading and readable prose. */
export function InfoSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-judul`} className="scroll-mt-24 border-t border-border pt-8 sm:pt-10">
      <h2 id={`${id}-judul`} className="font-display text-xl font-bold tracking-[-0.02em] text-balance sm:text-2xl">
        {title}
      </h2>
      <div
        className={cn(
          "mt-4 max-w-prose space-y-4 text-base leading-relaxed text-muted-foreground",
          "[&_strong]:font-semibold [&_strong]:text-foreground",
          "[&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:marker:text-subtle-foreground",
          "[&_code]:rounded-md [&_code]:bg-surface-sunken [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_code]:text-foreground [&_code]:break-words"
        )}
      >
        {children}
      </div>
    </section>
  );
}

/** Term/description pairs, e.g. "what we store" or usage limits. */
export function InfoDefinitions({ items }: { items: { term: ReactNode; detail: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {items.map((item, i) => (
        <div key={i} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-6">
          <dt className="font-semibold text-foreground">{item.term}</dt>
          <dd>{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
