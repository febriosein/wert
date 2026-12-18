"use client";

import { isValidElement, useId, useRef, useState, type ReactNode } from "react";
import { Check, Plus, Printer, RotateCcw, Search, SearchX, Smartphone, X } from "lucide-react";
import { InfoPageLayout } from "@/components/InfoPageLayout";
import { Button, ButtonLink, IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type Category = "cara-pakai" | "keamanan" | "cetak" | "file";
type Filter = "all" | Category;

interface FaqItem {
  id: string;
  category: Category;
  question: string;
  /** Extra words people may type (synonyms, English terms) that are not in the answer. */
  keywords: string;
  answer: ReactNode;
}

const CATEGORIES: { id: Filter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "cara-pakai", label: "Cara pakai" },
  { id: "keamanan", label: "PIN & keamanan" },
  { id: "cetak", label: "Cetak" },
  { id: "file", label: "File & masa simpan" },
];

const FAQS: FaqItem[] = [
  {
    id: "faq-1",
    category: "cara-pakai",
    question: "Bagaimana cara mengirim file dari HP tanpa login WhatsApp di fotokopi?",
    keywords: "upload unggah handphone hp qr scan kamera whatsapp wa",
    answer: (
      <>
        <p>Kamu tidak perlu memasang aplikasi apa pun:</p>
        <ol>
          <li>
            Di komputer fotokopi, buka <code>wert.web.id/namamu</code>. Masukkan PIN kalau kamu memasangnya.
          </li>
          <li>
            Tekan <strong>Dari HP</strong>. Kode QR akan muncul di layar.
          </li>
          <li>Scan kode QR itu dengan kamera HP, lalu pilih file tugasmu. HP tidak perlu login, dan kodenya berlaku 10 menit.</li>
          <li>File langsung muncul di layar komputer, siap dicek dan dicetak.</li>
        </ol>
      </>
    ),
  },
  {
    id: "faq-2",
    category: "keamanan",
    question: "Apakah orang lain atau petugas fotokopi bisa melihat file saya?",
    keywords: "privasi aman orang lain lihat kunci pin password",
    answer: (
      <>
        <p>
          Tergantung apakah kamu memasang PIN. Tanpa PIN, siapa pun yang tahu nama halamanmu bisa membukanya.
        </p>
        <p>
          Pasang <strong>PIN 4 angka</strong> saat membuat halaman atau lewat <strong>Pengaturan</strong>. Setelah itu,
          halamanmu hanya bisa dibuka dengan PIN yang benar. Kalau PIN salah 5 kali, halaman dikunci selama 15 menit.
        </p>
        <p>
          Ingat, file yang sedang kamu buka tetap terlihat di layar komputer. Setelah mencetak, tekan{" "}
          <strong>Keluar</strong>.
        </p>
      </>
    ),
  },
  {
    id: "faq-3",
    category: "keamanan",
    question: "Apa itu kode pemulihan, dan bagaimana kalau saya lupa PIN?",
    keywords: "lupa pin recovery code reset kosongkan hilang nama lain",
    answer: (
      <>
        <p>
          Kode pemulihan berbentuk <code>WERT-XXXX-XXXX</code>. Kode ini muncul <strong>satu kali</strong> setiap kali
          kamu memasang atau mengganti PIN, baik saat membuat halaman maupun lewat Pengaturan. Simpan baik-baik, misalnya dengan
          mencatat atau memotretnya.
        </p>
        <p>
          Lupa PIN? Pilih <strong>Lupa PIN?</strong> di kotak masuk, lalu masukkan kode pemulihan untuk membuat PIN baru.
          File-filemu tidak ikut terhapus, dan kamu akan mendapat kode pemulihan yang baru.
        </p>
        <p>
          Kalau kode pemulihannya juga hilang, halaman itu tidak bisa dibuka lagi — demi keamanan, tidak ada yang bisa
          mereset PIN orang lain. Buat halaman dengan nama lain. File di halaman lama tetap hilang sesuai jadwal, dan
          namanya bebas dipakai lagi setelah 30 hari tidak dibuka dan tidak berisi file.
        </p>
      </>
    ),
  },
  {
    id: "faq-4",
    category: "cetak",
    question: "Bagaimana supaya format Word (.docx) tidak berantakan saat dicetak?",
    keywords: "word docx berantakan margin format tata letak print pdf",
    answer: (
      <>
        <p>
          Komputer fotokopi sering memakai versi Microsoft Word yang berbeda dengan laptopmu, sehingga margin, nomor
          halaman, atau tabel bisa bergeser.
        </p>
        <p>
          wert menampilkan pratinjau dokumen di browser, jadi kamu bisa mengecek isinya sebelum mencetak. Pratinjau Word
          berupa tampilan sederhana, jadi tata letaknya bisa sedikit berbeda dari aslinya.
        </p>
        <p>
          Kalau tata letaknya penting, misalnya laporan atau skripsi, <strong>simpan dulu sebagai PDF</strong> dari HP
          atau laptopmu sebelum diunggah. PDF menjaga tata letaknya tetap sama di komputer mana pun.
        </p>
      </>
    ),
  },
  {
    id: "faq-5",
    category: "file",
    question: "File apa saja yang bisa diunggah?",
    keywords: "format jenis tipe ekstensi ukuran batas kuota mb link drive canva google",
    answer: (
      <>
        <ul>
          <li>
            <strong>Dokumen:</strong> PDF, Word (.docx), Excel (.xlsx), dan PowerPoint (.pptx).
          </li>
          <li>
            <strong>Gambar:</strong> JPG/JPEG, PNG, dan HEIC (format foto iPhone).
          </li>
          <li>
            <strong>Arsip:</strong> ZIP. Isinya bisa kamu lihat tanpa perlu diekstrak di komputer.
          </li>
          <li>
            <strong>Tautan:</strong> kamu juga bisa menyimpan tautan Google Drive, Docs, Canva, dan lainnya.
          </li>
        </ul>
        <p>
          Batasnya <strong>50 MB per file</strong>, serta total <strong>100 MB dan 20 file per halaman</strong>.
        </p>
        <p>Format lama seperti .doc, .xls, dan .ppt belum didukung. Simpan ulang sebagai .docx, .xlsx, .pptx, atau PDF.</p>
      </>
    ),
  },
  {
    id: "faq-6",
    category: "file",
    question: "Berapa lama file saya disimpan?",
    keywords: "hapus otomatis 24 jam perpanjang kedaluwarsa expired lama simpan",
    answer: (
      <>
        <p>
          Secara bawaan, file <strong>terhapus otomatis 24 jam</strong> setelah diunggah. Setiap file menampilkan hitung
          mundurnya.
        </p>
        <p>
          Butuh lebih lama? Buka menu titik tiga pada file, lalu pilih <strong>Perpanjang 24 jam</strong> atau matikan
          hapus otomatis untuk file itu. Kamu juga bisa mematikannya untuk semua file di Pengaturan.
        </p>
      </>
    ),
  },
  {
    id: "faq-7",
    category: "cara-pakai",
    question: "Bagaimana mengganti file yang salah tanpa mengubah alamat halaman?",
    keywords: "ganti revisi update perbarui salah file",
    answer: (
      <p>
        Buka menu titik tiga pada file yang ingin diganti, pilih <strong>Ganti dengan versi baru</strong>, lalu unggah versi barunya.
        File lama diganti, dan alamat halamanmu tetap sama.
      </p>
    ),
  },
  {
    id: "faq-8",
    category: "cetak",
    question: "Apa gunanya hitung mundur keluar setelah mencetak?",
    keywords: "logout keluar otomatis auto timer sesi komputer umum",
    answer: (
      <>
        <p>
          Banyak orang lupa keluar saat buru-buru meninggalkan komputer fotokopi. Setelah kamu menekan{" "}
          <strong>Cetak</strong>, wert menawarkan untuk keluar dan menampilkan hitung mundur <strong>60 detik</strong>.
        </p>
        <p>
          Kalau tidak dibatalkan, kamu keluar otomatis, jadi halamanmu tidak dibiarkan terbuka di komputer itu. Sesi juga
          berakhir sendiri setelah 30 menit tidak dipakai.
        </p>
      </>
    ),
  },
];

/** Plain text of a JSX answer, so search also matches what the answers say. */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

const SEARCH_INDEX = new Map(
  FAQS.map((faq) => [faq.id, `${faq.question} ${faq.keywords} ${textOf(faq.answer)}`.toLowerCase()])
);

const GUIDES = [
  {
    title: "Untuk kamu",
    icon: Smartphone,
    steps: [
      <>
        Unggah file tugas ke <strong>wert.web.id/namamu</strong> dari HP atau laptop. Bisa dari rumah.
      </>,
      <>Di komputer fotokopi, buka alamat yang sama. Masukkan PIN kalau kamu memasangnya.</>,
      <>
        Lupa mengunggah? Tekan <strong>Dari HP</strong> dan scan kode QR-nya dengan kamera HP.
      </>,
      <>
        Cek pratinjaunya, tekan <strong>Cetak</strong>, lalu <strong>Keluar</strong>.
      </>,
    ],
  },
  {
    title: "Untuk petugas fotokopi",
    icon: Printer,
    steps: [
      <>Tanyakan nama halaman pelanggan, lalu ketik alamatnya di browser.</>,
      <>Kalau halamannya memakai PIN, biarkan pelanggan mengetiknya sendiri.</>,
      <>
        Buka file, cek pratinjaunya, lalu tekan <strong>Cetak</strong>.
      </>,
      <>
        Setelah selesai, pastikan pelanggan menekan <strong>Keluar</strong>. Tidak perlu WhatsApp Web atau flashdisk.
      </>,
    ],
  },
];

const proseClasses = cn(
  "space-y-3 text-[15px] leading-relaxed text-muted-foreground",
  "[&_strong]:font-semibold [&_strong]:text-foreground",
  "[&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5",
  "[&_li]:marker:text-subtle-foreground",
  "[&_code]:rounded-md [&_code]:bg-surface-sunken [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_code]:text-foreground"
);

export default function BantuanPage() {
  const [category, setCategory] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const isFiltering = category !== "all" || terms.length > 0;

  // Every typed word must appear in the question, answer or keywords.
  const results = FAQS.filter((faq) => {
    if (category !== "all" && faq.category !== category) return false;
    const haystack = SEARCH_INDEX.get(faq.id) ?? "";
    return terms.every((term) => haystack.includes(term));
  });

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    searchRef.current?.focus();
  };

  return (
    <InfoPageLayout
      title="Pusat bantuan"
      subtitle="Jawaban singkat soal mengirim file dari HP, PIN, pratinjau, dan mencetak di komputer fotokopi."
    >
      <div className="flex flex-col gap-14">
        {/* FAQ: search + category filter + accordions */}
        <section aria-labelledby="faq-judul">
          <h2 id="faq-judul" className="font-display text-2xl font-bold tracking-[-0.02em]">
            Pertanyaan yang sering muncul
          </h2>

          <div className="mt-5 flex flex-col gap-4">
            <div className="relative">
              <label htmlFor={searchId} className="sr-only">
                Cari pertanyaan
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-subtle-foreground"
                aria-hidden
              />
              <Input
                ref={searchRef}
                id={searchId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && query) {
                    e.preventDefault();
                    setQuery("");
                  }
                }}
                placeholder="Cari, misalnya: lupa PIN, dari HP, format file"
                autoComplete="off"
                enterKeyHint="search"
                className="pl-11 pr-12 [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query && (
                <IconButton
                  label="Hapus pencarian"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2"
                >
                  <X aria-hidden />
                </IconButton>
              )}
            </div>

            <div role="group" aria-label="Kategori pertanyaan" className="flex flex-wrap gap-2">
              {CATEGORIES.map((chip) => {
                const active = category === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(chip.id)}
                    className={cn(
                      "pressable inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap",
                      active
                        ? "border-primary/60 bg-brand-subtle font-semibold text-brand-subtle-foreground"
                        : "border-border bg-surface font-medium text-muted-foreground hover:border-border-strong/40 hover:text-foreground"
                    )}
                  >
                    {active && <Check className="-ml-1 size-4" aria-hidden />}
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Persistent live region so result changes are announced to screen readers */}
          <div aria-live="polite" aria-atomic="true">
            {isFiltering &&
              (results.length > 0 ? (
                <p className="mt-5 text-sm text-subtle-foreground">
                  Menampilkan <span className="tabular">{results.length}</span> dari{" "}
                  <span className="tabular">{FAQS.length}</span> pertanyaan
                </p>
              ) : (
                <p className="sr-only">Tidak ada pertanyaan yang cocok.</p>
              ))}
          </div>

          {results.length > 0 ? (
            <div className={cn("divide-y divide-border border-y border-border", isFiltering ? "mt-3" : "mt-6")}>
              {results.map((faq) => (
                <details key={faq.id} id={faq.id} className="group">
                  <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-4 text-left text-base font-semibold hover:text-brand-text [&::-webkit-details-marker]:hidden">
                    {faq.question}
                    <Plus
                      className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                      aria-hidden
                    />
                  </summary>
                  <div className={cn(proseClasses, "-mt-1 pb-5 pr-2 sm:pr-8")}>{faq.answer}</div>
                </details>
              ))}
            </div>
          ) : (
            <div
              className="mt-5 flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border-strong/40 bg-surface px-5 py-7 sm:px-7"
            >
              <SearchX className="size-6 text-subtle-foreground" aria-hidden />
              <div>
                <p className="font-semibold text-foreground">
                  {query.trim() ? `Belum ada jawaban untuk “${query.trim()}”` : "Belum ada pertanyaan di kategori ini"}
                </p>
                <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">
                  Coba kata yang lebih umum, misalnya &ldquo;PIN&rdquo; atau &ldquo;HP&rdquo;, atau lihat semua
                  pertanyaan.
                </p>
              </div>
              <Button variant="secondary" icon={<RotateCcw aria-hidden />} onClick={resetFilters}>
                Tampilkan semua pertanyaan
              </Button>
            </div>
          )}
        </section>

        {/* Short how-to for both sides of the counter */}
        <section aria-labelledby="panduan-judul" className="border-t border-border pt-10">
          <h2 id="panduan-judul" className="font-display text-2xl font-bold tracking-[-0.02em]">
            Cara pakai di tempat fotokopi
          </h2>
          <div className="mt-6 grid gap-10 sm:grid-cols-2 sm:gap-8">
            {GUIDES.map(({ title, icon: Icon, steps }) => (
              <div key={title}>
                <h3 className="flex items-center gap-2.5 font-semibold">
                  <span className="grid size-9 place-items-center rounded-lg bg-surface-muted text-muted-foreground">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  {title}
                </h3>
                <ol className="mt-4 space-y-3.5">
                  {steps.map((step, i) => (
                    <li key={i} className="flex gap-3">
                      <span
                        className="tabular grid size-6 shrink-0 place-items-center rounded-full border border-border bg-surface text-xs font-semibold text-foreground"
                        aria-hidden
                      >
                        {i + 1}
                      </span>
                      <span className="text-[15px] leading-relaxed text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        {/* Still stuck */}
        <section
          aria-labelledby="bantuan-lain-judul"
          className="flex flex-col items-start gap-5 rounded-2xl border border-border bg-surface p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div>
            <h2 id="bantuan-lain-judul" className="font-display text-xl font-bold tracking-[-0.02em]">
              Masih butuh bantuan?
            </h2>
            <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Cara tercepat adalah mencobanya langsung. Ketik nama halamanmu di beranda. Kalau belum ada, kamu bisa
              membuatnya saat itu juga.
            </p>
          </div>
          <ButtonLink href="/" variant="primary" className="shrink-0">
            Buka halamanku
          </ButtonLink>
        </section>
      </div>
    </InfoPageLayout>
  );
}
