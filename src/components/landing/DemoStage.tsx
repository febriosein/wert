"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Check, FileText, Image as ImageIcon, Lock, LogOut, Pause, Play, Printer, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageVisible, useReducedMotion } from "@/hooks/useMotion";
import { cn } from "@/lib/utils";

const STEP_MS = 6000;

const STEPS = [
  {
    title: "Masukkan file dari HP atau laptop",
    body: "Tarik file ke halamanmu, atau scan QR di layar komputer toko lalu pilih file dari HP. HP tidak perlu login.",
    alt: "Ilustrasi: file PDF dikirim dari HP dan langsung muncul di halaman wert.web.id/budi di browser.",
  },
  {
    title: "Ketik namamu di komputer toko",
    body: "Buka wert.web.id/namamu, masukkan PIN kalau kamu memasangnya, dan semua file tugas langsung tampil.",
    alt: "Ilustrasi: di komputer fotokopian, alamat wert.web.id/budi diketik, PIN dimasukkan, lalu daftar file tampil.",
  },
  {
    title: "Cetak, lalu keluar",
    body: "Lihat pratinjau, tekan Cetak, dan kertas keluar. Setelah itu tekan Keluar supaya komputer toko bersih lagi.",
    alt: "Ilustrasi: tombol Cetak ditekan, printer mengeluarkan kertas, lalu pengguna keluar dari komputer toko.",
  },
] as const;

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

/**
 * "Cara kerjanya" as a small interactive film: three tabs, each with a scene.
 * Autoplays only when visible, never under reduced motion, and pauses on hover,
 * on keyboard focus and when the tab is hidden. Every scene ends in a complete
 * static state, so pausing never leaves anything half-drawn for long.
 */
export function DemoStage() {
  const baseId = useId();
  const reduced = useReducedMotion();
  const pageVisible = usePageVisible();

  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const autoplay = playing && !reduced;
  const running = autoplay && inView && pageVisible && !hovered && !focused;

  const select = (i: number, byUser = true) => {
    setActive(i);
    setCycle((c) => c + 1);
    if (byUser) setPlaying(false);
  };

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowDown: 1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
    };
    let next: number | null = null;
    if (e.key in keys) next = (active + keys[e.key] + STEPS.length) % STEPS.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = STEPS.length - 1;
    if (next === null) return;
    e.preventDefault();
    select(next);
    tabRefs.current[next]?.focus();
  };

  const tabId = (i: number) => `${baseId}-tab-${i}`;
  const panelId = `${baseId}-panel`;

  return (
    <section
      ref={sectionRef}
      id="cara-kerja"
      aria-labelledby={`${baseId}-title`}
      className="mx-auto w-full max-w-[1120px] scroll-mt-20 px-4 py-16 sm:px-6 lg:py-24"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-[40rem] reveal">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand-text">Cara kerjanya</p>
          <h2
            id={`${baseId}-title`}
            className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-balance sm:text-[2.6rem] sm:leading-[1.08]"
          >
            Dari HP ke printer fotokopi dalam tiga langkah
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-[17px]">
            Cukup sekali buat halaman. Berikutnya, kamu hanya perlu mengetik namanya di komputer toko.
          </p>
        </div>
        {!reduced && (
          <Button
            variant="secondary"
            onClick={() => {
              if (!playing) setCycle((c) => c + 1);
              setPlaying((p) => !p);
            }}
            icon={playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            className="self-start sm:self-auto"
          >
            {playing ? "Jeda demo" : "Putar demo"}
          </Button>
        )}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-center lg:gap-10">
        <div
          role="tablist"
          aria-label="Langkah memakai wert"
          aria-orientation="vertical"
          onKeyDown={onTabKey}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
          }}
          className="order-2 flex flex-col gap-2 lg:order-1"
        >
          {STEPS.map((s, i) => {
            const isActive = active === i;
            return (
              <button
                key={s.title}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={tabId(i)}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={panelId}
                tabIndex={isActive ? 0 : -1}
                onClick={() => select(i)}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border p-4 text-left transition-[background-color,border-color,box-shadow] duration-200 sm:p-5",
                  isActive
                    ? "border-border bg-surface shadow-md"
                    : "border-transparent hover:border-border hover:bg-surface/70"
                )}
              >
                <span className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular transition-colors duration-200",
                      isActive ? "bg-primary text-primary-foreground" : "bg-surface-sunken text-muted-foreground"
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 pt-1">
                    <span
                      className={cn(
                        "block font-display text-lg font-bold leading-snug tracking-[-0.01em] transition-colors",
                        !isActive && "text-muted-foreground group-hover:text-foreground"
                      )}
                    >
                      {s.title}
                    </span>
                    <span
                      className={cn(
                        "grid transition-[grid-template-rows] duration-300 ease-[var(--ease-out)]",
                        isActive ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      )}
                    >
                      <span className="overflow-hidden">
                        <span className="block pt-1.5 text-[15px] leading-relaxed text-muted-foreground">{s.body}</span>
                      </span>
                    </span>
                  </span>
                </span>
                {isActive && autoplay && (
                  <span aria-hidden className="absolute inset-x-5 bottom-0 h-1 overflow-hidden rounded-full bg-surface-sunken">
                    <span
                      key={`${i}-${cycle}`}
                      className="demo-progress block h-full rounded-full bg-primary"
                      style={
                        {
                          "--demo-duration": `${STEP_MS}ms`,
                          animationPlayState: running ? "running" : "paused",
                        } as CSSProperties
                      }
                      onAnimationEnd={() => select((i + 1) % STEPS.length, false)}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={panelId}
          aria-labelledby={tabId(active)}
          // Mouse only: touch browsers send a "mouseenter" on tap but no leave, which would pause forever.
          onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          className="order-1 lg:order-2"
        >
          {/* Near-square on phones so every scene keeps its full height; wider from sm up */}
          <div className="relative aspect-[1/0.95] overflow-hidden rounded-3xl border border-border bg-surface-muted min-[420px]:aspect-[4/3.1] sm:aspect-[16/11]">
            <div aria-hidden className="absolute inset-0 bg-dots" />
            <div key={`${active}-${cycle}`} aria-hidden className="absolute inset-0 animate-fade-in">
              {active === 0 ? <SceneUpload /> : active === 1 ? <SceneOpen /> : <ScenePrint />}
            </div>
          </div>
          <p aria-hidden className="mt-3 flex items-center gap-2 px-1 text-sm text-muted-foreground">
            <span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-bold text-background tabular">
              {active + 1}/3
            </span>
            <span className="truncate">{STEPS[active].title}</span>
          </p>
          <p className="sr-only">{STEPS[active].alt}</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Scenes — decorative, sized in % so they scale with the stage.       */

function BrowserBar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 border-b border-border bg-surface-muted px-2.5 py-2", className)}>
      <span className="flex gap-1">
        <span className="size-1.5 rounded-full bg-border-strong/40" />
        <span className="size-1.5 rounded-full bg-border-strong/40" />
        <span className="size-1.5 rounded-full bg-border-strong/40" />
      </span>
      <span className="flex h-5 min-w-0 flex-1 items-center gap-1 overflow-hidden whitespace-nowrap rounded border border-border bg-surface px-1.5 text-[9px] min-[420px]:text-[10px] sm:text-[11px]">
        <Lock className="size-2.5 shrink-0 text-subtle-foreground" />
        {children}
      </span>
    </div>
  );
}

function FileLine({
  name,
  tone,
  style,
  className,
  children,
}: {
  name: string;
  tone: string;
  style?: CSSProperties;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn("flex items-center gap-2 rounded-lg border border-border bg-surface px-2 py-1.5", className)}
      style={style}
    >
      <span className={cn("grid size-6 shrink-0 place-items-center rounded-md", tone)}>
        <FileText className="size-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[10px] font-semibold sm:text-[11px]">{name}</span>
        {children}
      </span>
    </div>
  );
}

function SceneUpload() {
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-[7%] px-[6%] py-[5%]">
      {/* Phone */}
      <div className="relative h-[70%] w-[29%] min-w-[84px] max-w-[150px] rounded-[20px] border-[3px] border-device bg-surface p-2 shadow-md min-[420px]:h-[84%] min-[420px]:w-[27%]">
        <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-foreground/20" />
        <p className="px-0.5 text-[9px] font-bold text-muted-foreground sm:text-[10px]">Pilih file</p>
        <ul className="mt-1.5 space-y-1 text-[9px] sm:text-[10px]">
          <li className="flex items-center gap-1 rounded-md bg-brand-subtle px-1.5 py-1 font-semibold text-brand-subtle-foreground ring-1 ring-primary">
            <Check className="size-2.5 shrink-0" /> <span className="truncate">Makalah.pdf</span>
          </li>
          <li className="flex items-center gap-1 rounded-md px-1.5 py-1 text-muted-foreground">
            <ImageIcon className="size-2.5 shrink-0" /> <span className="truncate">Foto tugas.jpg</span>
          </li>
          <li className="flex items-center gap-1 rounded-md px-1.5 py-1 text-muted-foreground">
            <FileText className="size-2.5 shrink-0" /> <span className="truncate">Catatan.docx</span>
          </li>
        </ul>
        <span className="demo-press absolute inset-x-2 bottom-2.5 rounded-md bg-primary py-1 text-center text-[9px] font-bold text-primary-foreground sm:text-[10px]" style={delay(0.15)}>
          Kirim
        </span>
      </div>

      {/* Browser */}
      <div className="relative h-[62%] w-[60%] overflow-hidden rounded-xl border border-border bg-surface shadow-lg min-[420px]:h-[74%] min-[420px]:w-[58%]">
        <BrowserBar>
          <span className="text-muted-foreground">wert.web.id/</span>
          <span className="font-semibold">budi</span>
        </BrowserBar>
        <div className="space-y-1.5 p-2.5 sm:p-3">
          <p className="text-[11px] font-bold sm:text-xs">File tugasmu</p>
          <FileLine name="Makalah Sejarah.pdf" tone="bg-ft-pdf-subtle text-ft-pdf-text" className="animate-sheet-drop ring-1 ring-primary/50" style={delay(1.05)}>
            <span className="mt-1 flex items-center gap-1.5">
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface-sunken">
                <span
                  className="demo-progress block h-full rounded-full bg-primary"
                  style={{ "--demo-duration": "1.3s", animationDelay: "1.25s" } as CSSProperties}
                />
              </span>
              <Check className="size-3 shrink-0 text-brand-text animate-pop-in" style={delay(2.6)} />
            </span>
          </FileLine>
          <FileLine name="Laporan Praktikum.docx" tone="bg-ft-doc-subtle text-ft-doc-text" />
        </div>
        <span
          className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-lg bg-foreground px-2 py-1.5 text-[9px] font-semibold text-background shadow-md animate-slide-in-right sm:text-[10px]"
          style={delay(2.9)}
        >
          <Check className="size-3 text-primary" /> Item baru masuk
        </span>
      </div>

      {/* The sheet flying from the phone into the page */}
      <span
        className="absolute left-[47%] top-[44%] grid h-[15%] w-[9%] place-items-center rounded-md bg-paper text-[8px] font-bold text-ft-pdf-text shadow-md animate-fly-in sm:text-[9px]"
        style={{ ...delay(0.45), "--fly-from-x": "-300%", "--fly-from-y": "60%" } as CSSProperties}
      >
        PDF
      </span>
    </div>
  );
}

function SceneOpen() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-[6%] py-[4%]">
      <div className="relative w-[86%] max-w-[480px]">
        <span className="absolute -top-2.5 right-4 z-10 rounded-md bg-highlight px-2 py-0.5 text-[10px] font-bold text-[#3d3200]">
          Komputer fotokopian
        </span>
        <div className="overflow-hidden rounded-xl border-[3px] border-device bg-surface shadow-lg">
          <BrowserBar>
            <span className="text-muted-foreground">wert.web.id/</span>
            <span className="demo-type font-semibold" style={{ "--type-steps": 4 } as CSSProperties}>
              budi
            </span>
            <span className="demo-caret h-3 w-px bg-foreground" />
          </BrowserBar>
          <div className="space-y-2 p-3">
            <div className="flex items-center justify-between rounded-lg bg-surface-muted px-2.5 py-2 animate-rise-in" style={delay(1.35)}>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold sm:text-[11px]">
                <Lock className="size-3 text-brand-text" /> PIN
              </span>
              <span className="flex gap-1.5">
                {[0, 1, 2, 3].map((n) => (
                  <span key={n} className="size-2.5 rounded-full bg-foreground animate-pop-in" style={delay(1.6 + n * 0.14)} />
                ))}
                <Check className="ml-1 size-3 text-brand-text animate-pop-in" style={delay(2.25)} />
              </span>
            </div>
            {[
              { n: "Makalah Sejarah.pdf", t: "bg-ft-pdf-subtle text-ft-pdf-text" },
              { n: "Laporan Praktikum.docx", t: "bg-ft-doc-subtle text-ft-doc-text" },
              { n: "Presentasi Kelompok.pptx", t: "bg-ft-slide-subtle text-ft-slide-text" },
            ].map((f, i) => (
              <FileLine key={f.n} name={f.n} tone={f.t} className="animate-sheet-drop" style={delay(2.55 + i * 0.12)} />
            ))}
          </div>
        </div>
        <div className="mx-auto h-[14px] w-[16%] bg-device" />
        <div className="mx-auto h-1.5 w-[32%] rounded-full bg-device" />
      </div>
    </div>
  );
}

function ScenePrint() {
  return (
    <div className="absolute inset-0 grid grid-cols-[1.15fr_0.85fr] items-center gap-[5%] px-[6%] pb-[4%] pt-[14%]">
      {/* Preview + Cetak */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
        <BrowserBar>
          <span className="truncate text-muted-foreground">Makalah Sejarah.pdf</span>
        </BrowserBar>
        <div className="p-2.5 sm:p-3">
          <div className="mx-auto aspect-[3/3.2] w-[62%] rounded border border-border bg-paper p-1.5 paper-lines">
            <span className="block h-1.5 w-2/3 rounded-sm bg-paper-ink/70" />
          </div>
          <span
            className="demo-press mt-2.5 flex items-center justify-center gap-1 rounded-md bg-primary py-1.5 text-[10px] font-bold text-primary-foreground sm:text-[11px]"
            style={delay(0.5)}
          >
            <Printer className="size-3" /> Cetak
          </span>
        </div>
        <div className="absolute inset-x-2 bottom-2 rounded-lg border border-border bg-surface p-2 shadow-lg animate-rise-in" style={delay(2.7)}>
          <p className="text-[10px] font-bold sm:text-[11px]">Sudah selesai mencetak?</p>
          <span
            className="mt-1.5 flex items-center justify-center gap-1 rounded-md border border-border py-1 text-[10px] font-semibold animate-pop-in"
            style={delay(2.9)}
          >
            <LogOut className="size-3" /> Keluar dari komputer ini
          </span>
        </div>
      </div>

      {/* Printer */}
      <div className="flex flex-col items-center">
        <div className="relative z-10 h-12 w-full rounded-b-md rounded-t-2xl bg-device sm:h-14">
          <span className="absolute right-3 top-3 size-1.5 rounded-full bg-primary" />
          <span className="absolute left-3 top-3 h-1 w-1/3 rounded-full bg-white/20" />
        </div>
        <div className="h-1.5 w-[84%] rounded-b bg-device/75" />
        <div className="h-[clamp(84px,22vw,140px)] w-[72%] overflow-hidden">
          <div className="h-full rounded-b-md bg-paper p-2 paper-lines shadow-sm animate-print-out" style={delay(0.95)}>
            <span className="block h-1.5 w-3/4 rounded-sm bg-paper-ink/70" />
            <span className="mt-1.5 block h-1 w-1/2 rounded-sm bg-paper-ink/30" />
          </div>
        </div>
      </div>

      <span
        className="absolute left-1/2 top-[4%] flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-subtle px-3 py-1.5 text-[11px] font-bold text-brand-subtle-foreground shadow-sm ring-1 ring-primary/40 animate-pop-in sm:text-xs"
        style={delay(3.6)}
      >
        <ShieldCheck className="size-3.5" /> Sudah keluar — aman ditinggal
      </span>
    </div>
  );
}
