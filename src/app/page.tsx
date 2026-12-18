import Link from "next/link";
import { LifeBuoy, Plus } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroEntry } from "@/components/landing/HeroEntry";
import { DemoStage } from "@/components/landing/DemoStage";
import { TraceCompare } from "@/components/landing/TraceCompare";
import { FeatureBento } from "@/components/landing/FeatureBento";
import { FocusEntryButton } from "@/components/landing/FocusEntryButton";

const FAQ = [
  {
    q: "Apakah orang lain bisa melihat file saya?",
    a: "Tanpa PIN, siapa pun yang tahu nama halamanmu bisa membukanya. Pasang PIN 4 angka saat membuat halaman atau di Pengaturan supaya hanya kamu yang bisa masuk.",
  },
  {
    q: "Berapa lama file disimpan?",
    a: "24 jam sejak diunggah, lalu hilang otomatis. Kamu bisa memperpanjang atau mematikan hapus otomatis per file.",
  },
  {
    q: "File apa saja yang bisa diunggah?",
    a: "PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), foto JPG/PNG/HEIC, dan ZIP. Maksimal 50 MB per file dan 100 MB per halaman. Kamu juga bisa menyimpan tautan Google Drive, Docs, atau Canva.",
  },
  {
    q: "Bagaimana kirim file dari HP?",
    a: "Buka halamanmu di komputer toko, tekan “Dari HP”, lalu scan QR dengan kamera HP. File yang kamu pilih langsung muncul di layar komputer. HP tidak perlu login.",
  },
  {
    q: "Saya lupa PIN. Bagaimana?",
    a: "Pakai kode pemulihan (WERT-XXXX-XXXX) yang muncul saat memasang PIN. Kalau kodenya juga hilang, halaman itu tidak bisa dibuka lagi demi keamanan — buat halaman dengan nama lain.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Hero on a dotted "graph paper" backdrop */}
        <div className="relative isolate overflow-x-clip">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-dots fade-edges" />
          <div
            aria-hidden
            className="pointer-events-none absolute right-[-10%] top-[-6rem] -z-10 size-[34rem] rounded-full bg-brand-subtle opacity-70 blur-3xl dark:opacity-40"
          />
          <HeroEntry />
        </div>

        <DemoStage />

        <TraceCompare />

        <FeatureBento />

        {/* FAQ */}
        <section aria-labelledby="faq-title" className="border-t border-border bg-surface">
          <div className="mx-auto grid max-w-[1120px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-24">
            <div className="reveal">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-brand-text">Tanya jawab</p>
              <h2
                id="faq-title"
                className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-balance sm:text-[2.6rem] sm:leading-[1.08]"
              >
                Pertanyaan yang sering muncul
              </h2>
              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-border bg-background p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-highlight-subtle text-highlight-foreground">
                  <LifeBuoy className="size-5" aria-hidden />
                </span>
                <p className="text-sm text-muted-foreground">
                  <span className="block font-semibold text-foreground">Masih bingung?</span>
                  Panduan langkah demi langkah ada di{" "}
                  <Link href="/bantuan" className="font-semibold text-brand-text underline-offset-4 hover:underline">
                    pusat bantuan
                  </Link>
                  .
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              {FAQ.map((item) => (
                <details
                  key={item.q}
                  className="smooth group reveal rounded-2xl border border-border bg-background transition-[border-color,background-color] duration-200 open:border-primary/50 open:bg-surface hover:border-border-strong/40"
                >
                  <summary className="flex min-h-14 list-none items-center justify-between gap-4 px-5 py-4 text-left text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-muted transition-[transform,background-color] duration-200 group-open:rotate-45 group-open:bg-primary group-open:text-primary-foreground">
                      <Plus className="size-4" aria-hidden />
                    </span>
                  </summary>
                  <p className="px-5 pb-5 pr-14 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section className="px-4 py-16 sm:px-6 lg:py-24">
          <div className="reveal relative mx-auto max-w-[1120px] overflow-hidden rounded-[2rem] bg-foreground px-6 py-12 text-background sm:px-12 sm:py-16">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-60 [background-image:radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.12)_1px,transparent_0)] [background-size:22px_22px] dark:[background-image:radial-gradient(circle_at_1px_1px,rgb(0_0_0/0.14)_1px,transparent_0)]"
            />
            {/* Sheets peeking in from the corner */}
            <div aria-hidden className="pointer-events-none absolute -bottom-10 right-6 hidden w-56 sm:block">
              <div className="absolute bottom-0 right-10 h-48 w-40 rotate-[10deg] rounded-xl bg-paper p-3 shadow-lg paper-lines">
                <span className="block h-2 w-2/3 rounded-sm bg-ft-doc" />
              </div>
              <div className="absolute bottom-2 right-24 h-48 w-40 -rotate-[8deg] rounded-xl bg-paper p-3 shadow-lg paper-lines">
                <span className="block h-2 w-1/2 rounded-sm bg-ft-pdf" />
                <span className="mt-2 block h-1.5 w-3/4 rounded-sm bg-paper-ink/20" />
              </div>
            </div>
            <div className="relative max-w-[34rem]">
              <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-balance sm:text-[2.6rem] sm:leading-[1.08]">
                Besok ada tugas yang harus dicetak?
              </h2>
              <p className="mt-3 text-[17px] text-background/75">
                Buat halamanmu sekarang. Gratis, tanpa daftar, dan siap dipakai dalam hitungan detik.
              </p>
              <div className="mt-7">
                <FocusEntryButton />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
