import Link from "next/link";
import { X, Check, Clock, KeyRound, UserRound, LogOut, Plus } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { HeroEntry } from "@/components/landing/HeroEntry";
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
        <HeroEntry />

        {/* Problem → solution, told through the actual old routine */}
        <section aria-labelledby="compare-title" className="border-y border-border bg-surface">
          <div className="mx-auto grid max-w-[1120px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
            <div>
              <h2 id="compare-title" className="font-display text-3xl font-bold tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">
                Komputer fotokopi bukan tempat untuk chat pribadimu
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-[17px]">
                Membuka WhatsApp Web di komputer umum berarti seluruh chat dan kontakmu ikut terbuka — dan sering lupa logout.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-background p-5">
                <p className="text-sm font-semibold text-muted-foreground">Biasanya</p>
                <ul className="mt-3 space-y-3 text-[15px]">
                  {[
                    "Scan QR WhatsApp di komputer toko",
                    "Cari file di antara puluhan chat",
                    "Unduh, buka, format Word bergeser",
                    "File & chat tertinggal di komputer",
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <X className="mt-0.5 size-[18px] shrink-0 text-danger-text" aria-hidden />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-primary/50 bg-brand-subtle p-5">
                <p className="text-sm font-semibold text-brand-subtle-foreground">Dengan wert</p>
                <ul className="mt-3 space-y-3 text-[15px]">
                  {[
                    "Ketik wert.web.id/namamu",
                    "Semua file tugas langsung tampil",
                    "Pratinjau dulu, lalu tekan Cetak",
                    "Keluar — file hilang sendiri dalam 24 jam",
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <Check className="mt-0.5 size-[18px] shrink-0 text-brand-text" aria-hidden />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <HowItWorksSection />

        {/* Privacy, stated plainly and without over-claiming */}
        <section aria-labelledby="privacy-title" className="border-t border-border bg-surface">
          <div className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6 lg:py-20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="privacy-title" className="font-display text-3xl font-bold tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">
                Dibuat untuk komputer umum
              </h2>
              <Link href="/privacy" className="text-sm font-semibold text-brand-text underline-offset-4 hover:underline">
                Baca kebijakan privasi
              </Link>
            </div>
            <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: UserRound,
                  t: "Tanpa data pribadi",
                  d: "Tidak ada email, nomor HP, atau kata sandi. Cukup nama halaman.",
                },
                {
                  icon: Clock,
                  t: "Hilang dalam 24 jam",
                  d: "Setiap file punya hitung mundur. Bisa diperpanjang atau dimatikan per file.",
                },
                {
                  icon: KeyRound,
                  t: "PIN tidak disimpan mentah",
                  d: "PIN 4 angka disimpan sebagai hash, dan dikunci sementara setelah beberapa kali salah.",
                },
                {
                  icon: LogOut,
                  t: "Keluar setelah cetak",
                  d: "Setelah mencetak, kamu diingatkan untuk keluar. Sesi juga berakhir sendiri saat tidak dipakai.",
                },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t}>
                  <dt className="flex items-center gap-2.5 font-semibold">
                    <span className="grid size-9 place-items-center rounded-lg bg-brand-subtle text-brand-subtle-foreground">
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    {t}
                  </dt>
                  <dd className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-title" className="border-t border-border">
          <div className="mx-auto grid max-w-[1120px] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
            <div>
              <h2 id="faq-title" className="font-display text-3xl font-bold tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">
                Pertanyaan yang sering muncul
              </h2>
              <p className="mt-3 text-muted-foreground">
                Masih bingung?{" "}
                <Link href="/bantuan" className="font-semibold text-brand-text underline-offset-4 hover:underline">
                  Buka pusat bantuan
                </Link>
                .
              </p>
            </div>
            <div className="divide-y divide-border border-y border-border">
              {FAQ.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex list-none items-center justify-between gap-4 py-4 text-left text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <Plus
                      className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                      aria-hidden
                    />
                  </summary>
                  <p className="-mt-1 pb-5 pr-8 text-[15px] leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section className="px-4 pb-16 sm:px-6 lg:pb-24">
          <div className="mx-auto flex max-w-[1120px] flex-col items-start gap-6 rounded-3xl bg-foreground px-6 py-10 text-background sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-12">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] sm:text-3xl">Besok ada tugas yang harus dicetak?</h2>
              <p className="mt-2 text-background/70">Buat halamanmu sekarang. Gratis, dan tidak perlu mendaftar.</p>
            </div>
            <FocusEntryButton />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
