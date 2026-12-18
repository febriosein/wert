import Link from "next/link";
import { LogoMark } from "@/components/Logo";

const LINKS = [
  { href: "/bantuan", label: "Bantuan" },
  { href: "/alat", label: "Alat PDF" },
  { href: "/privacy", label: "Privasi" },
  { href: "/terms", label: "Syarat & ketentuan" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-5 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-5" />
          <span>
            <span className="font-semibold text-foreground">wert.web.id</span> — titip file tugas, cetak di fotokopian.
          </span>
        </div>
        <nav aria-label="Tautan kaki" className="flex flex-wrap gap-x-5 gap-y-2">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-foreground hover:underline underline-offset-4">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
