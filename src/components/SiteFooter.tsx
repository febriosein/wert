import Link from "next/link";
import { Clock, ShieldCheck } from "lucide-react";
import { LogoMark } from "@/components/Logo";

const GROUPS = [
  {
    title: "Pakai",
    links: [
      { href: "/", label: "Buka halaman" },
      { href: "/alat", label: "Alat PDF" },
      { href: "/bantuan", label: "Pusat bantuan" },
    ],
  },
  {
    title: "Aturan",
    links: [
      { href: "/privacy", label: "Kebijakan privasi" },
      { href: "/terms", label: "Syarat & ketentuan" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto grid max-w-[1120px] grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="col-span-2 max-w-sm md:col-span-1">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-lg" aria-label="wert.web.id — beranda">
            <span className="grid size-9 place-items-center rounded-[10px] border border-border bg-background">
              <LogoMark className="size-7" />
            </span>
            <span className="font-display text-xl font-bold tracking-[-0.02em]">
              wert<span className="font-semibold text-muted-foreground">.web.id</span>
            </span>
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Titip file tugas, buka dari komputer fotokopian dengan nama halamanmu, lalu cetak. Tanpa WhatsApp.
          </p>
          <ul className="mt-5 flex flex-col gap-2 text-[13px] text-muted-foreground">
            <li className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-brand-text" aria-hidden />
              File hilang otomatis setelah 24 jam
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-4 shrink-0 text-brand-text" aria-hidden />
              Di komputer umum? Tekan Keluar setelah mencetak
            </li>
          </ul>
        </div>

        {GROUPS.map((g) => (
          <nav key={g.title} aria-label={g.title}>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle-foreground">{g.title}</p>
            <ul className="mt-3 flex flex-col gap-1">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="-mx-2 inline-flex min-h-10 items-center rounded-md px-2 text-sm font-medium text-foreground/85 transition-colors hover:bg-surface-muted hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-[1120px] px-4 py-4 text-xs text-subtle-foreground sm:px-6">
          {/* No year: a computed one goes stale in prerendered pages and breaks hydration on Jan 1 */}
          wert.web.id · Dibuat untuk pelajar dan mahasiswa Indonesia.
        </p>
      </div>
    </footer>
  );
}
