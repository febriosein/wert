"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { usePreference, useThemeValue } from "@/hooks/useClientStore";
import {
  LogOut,
  Moon,
  Sun,
  Settings,
  HelpCircle,
  Wrench,
  ChevronDown,
  ShieldCheck,
  ArrowRight,
  PlayCircle,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button, IconButton, buttonClasses } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { logoutAndLeave, setTheme, type ThemeChoice } from "@/lib/client-session";
import { cn } from "@/lib/utils";

interface NavbarProps {
  /** Logged-in page owner. When set, account controls and "Keluar" are shown. */
  username?: string;
  /** Kept for backwards compatibility; account controls are always shown for a username. */
  showActions?: boolean;
  /** On shared pages (e.g. /alat), show the account of this tab's active session if any. */
  rememberUser?: boolean;
}

function useTheme(): [ThemeChoice, () => void] {
  const theme = useThemeValue();
  return [theme, () => setTheme(theme === "dark" ? "light" : "dark")];
}

export function Navbar({ username: usernameProp, rememberUser }: NavbarProps) {
  const pathname = usePathname();
  const [remembered] = usePreference("wert-active-user", "", "session");
  const username = usernameProp ?? (rememberUser && remembered ? remembered : undefined);
  const [theme, toggleTheme] = useTheme();
  const [leaving, setLeaving] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showCta, setShowCta] = useState(false);
  const isHome = pathname === "/" && !username;

  // Border appears only once the page scrolls under the header.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    const raf = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // On the homepage, offer a shortcut back to the name field once it scrolls out of view.
  useEffect(() => {
    if (!isHome) return;
    const input = document.getElementById("room-input");
    if (!input || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setShowCta(!entry.isIntersecting), {
      rootMargin: "-64px 0px 0px 0px",
    });
    io.observe(input);
    return () => io.disconnect();
  }, [isHome]);

  const focusEntry = () => {
    const input = document.getElementById("room-input") as HTMLInputElement | null;
    if (!input) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    input.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    window.setTimeout(() => input.focus({ preventScroll: true }), reduce ? 0 : 350);
  };

  const handleLogout = async () => {
    setLeaving(true);
    await logoutAndLeave();
  };

  const navLink = (href: string, label: string, Icon: typeof Wrench) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        prefetch
        aria-current={active ? "page" : undefined}
        className={cn(
          buttonClasses({ variant: "ghost", size: "sm" }),
          "text-muted-foreground hover:text-foreground",
          active && "text-foreground bg-surface-muted"
        )}
      >
        <Icon aria-hidden />
        <span className="max-sm:sr-only">{label}</span>
      </Link>
    );
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur-md transition-[border-color,background-color] duration-200 supports-[backdrop-filter]:bg-background/75",
        scrolled ? "border-border" : "border-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-3 px-4 sm:px-6">
        <Logo href={username ? `/${username}` : "/"} compact />

        <nav aria-label="Navigasi utama" className="flex items-center gap-1 sm:gap-1.5">
          {isHome && (
            <a
              href="#cara-kerja"
              className={cn(
                buttonClasses({ variant: "ghost", size: "sm" }),
                "text-muted-foreground hover:text-foreground max-md:hidden"
              )}
            >
              <PlayCircle aria-hidden />
              Cara kerja
            </a>
          )}
          {navLink("/alat", "Alat PDF", Wrench)}

          {username ? (
            <>
              <Menu
                width={240}
                items={[
                  { type: "label", label: `Masuk sebagai @${username}` },
                  {
                    label: "Pengaturan & PIN",
                    icon: <Settings />,
                    href: `/${username}/settings`,
                  },
                  {
                    label: theme === "dark" ? "Mode terang" : "Mode gelap",
                    icon: theme === "dark" ? <Sun /> : <Moon />,
                    onSelect: toggleTheme,
                  },
                  { label: "Bantuan", icon: <HelpCircle />, href: "/bantuan" },
                  { type: "separator" },
                  { label: "Keluar dari komputer ini", icon: <LogOut />, tone: "danger", onSelect: handleLogout },
                ]}
                trigger={(props) => (
                  <button
                    {...props}
                    type="button"
                    className={cn(
                      buttonClasses({ variant: "ghost", size: "sm" }),
                      "max-w-[180px] gap-1.5 text-foreground"
                    )}
                  >
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-subtle text-brand-subtle-foreground text-xs font-bold uppercase">
                      {username.charAt(0)}
                    </span>
                    <span className="truncate max-sm:sr-only">@{username}</span>
                    <ChevronDown className="size-3.5! text-subtle-foreground" aria-hidden />
                  </button>
                )}
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={handleLogout}
                loading={leaving}
                icon={<LogOut aria-hidden />}
                className="ml-0.5"
              >
                Keluar
              </Button>
            </>
          ) : (
            <>
              {navLink("/bantuan", "Bantuan", HelpCircle)}
              <IconButton
                label={theme === "dark" ? "Gunakan mode terang" : "Gunakan mode gelap"}
                size="sm"
                onClick={toggleTheme}
              >
                {theme === "dark" ? <Sun /> : <Moon />}
              </IconButton>
              {isHome && showCta && (
                <Button variant="primary" size="sm" onClick={focusEntry} className="ml-1 animate-pop-in">
                  <span className="max-[400px]:hidden">Buka halamanku</span>
                  <span className="min-[401px]:hidden">Mulai</span>
                  <ArrowRight aria-hidden />
                </Button>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function PrivacyNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-center gap-1.5 text-[13px] text-muted-foreground", className)}>
      <ShieldCheck className="size-4 text-brand-text shrink-0" aria-hidden />
      Di komputer umum? Tekan <strong className="font-semibold text-foreground">Keluar</strong> setelah selesai.
    </p>
  );
}
