/**
 * Document tools hub data. Each entry is one *task* (e.g. "Gabungkan PDF"), with a link
 * for every provider that offers it. The first provider listed is the default.
 * All tools open on the provider's own site (iLovePDF / PDF24 Tools).
 */

import type { FileKindKey } from "@/lib/file-types";

export type PdfToolProvider = "ilovepdf" | "pdf24";
export type ToolCategory = "to_pdf" | "from_pdf" | "organize" | "edit" | "security";

export interface ToolTask {
  id: string;
  title: string;
  description: string;
  category: ToolCategory;
  /** File kinds this tool accepts — used for "tools for this file" filtering. */
  input: FileKindKey[];
  popular?: boolean;
  /** Extra search words (Indonesian + English aliases). */
  keywords: string[];
  providers: Partial<Record<PdfToolProvider, string>>;
}

export const PROVIDER_LABEL: Record<PdfToolProvider, string> = {
  ilovepdf: "iLovePDF",
  pdf24: "PDF24",
};

export const PROVIDER_HOME: Record<PdfToolProvider, string> = {
  ilovepdf: "https://www.ilovepdf.com/id",
  pdf24: "https://tools.pdf24.org/id/",
};

export const CATEGORY_LABEL: Record<ToolCategory, string> = {
  to_pdf: "Ubah ke PDF",
  from_pdf: "Ubah dari PDF",
  organize: "Atur halaman",
  edit: "Rapikan & edit",
  security: "Keamanan",
};

const I = "https://www.ilovepdf.com/id/";
const P = "https://tools.pdf24.org/id/";

export const TOOL_TASKS: ToolTask[] = [
  // ---- Ubah ke PDF
  {
    id: "word-ke-pdf",
    title: "Word ke PDF",
    description: "Kunci tata letak dokumen supaya tidak bergeser saat dibuka di komputer lain.",
    category: "to_pdf",
    input: ["doc"],
    popular: true,
    keywords: ["docx", "doc", "word", "convert", "konversi", "ubah"],
    providers: { ilovepdf: `${I}word-ke-pdf`, pdf24: `${P}konverter-pdf` },
  },
  {
    id: "foto-ke-pdf",
    title: "Foto ke PDF",
    description: "Satukan foto atau hasil jepretan halaman tugas menjadi satu PDF berurutan.",
    category: "to_pdf",
    input: ["image"],
    popular: true,
    keywords: ["jpg", "jpeg", "png", "gambar", "image", "scan", "kamera", "foto"],
    providers: { ilovepdf: `${I}jpg-ke-pdf`, pdf24: `${P}gambar-ke-pdf` },
  },
  {
    id: "ppt-ke-pdf",
    title: "PowerPoint ke PDF",
    description: "Ubah slide presentasi menjadi PDF siap cetak, satu slide per halaman.",
    category: "to_pdf",
    input: ["slide"],
    keywords: ["pptx", "ppt", "powerpoint", "slide", "presentasi"],
    providers: { ilovepdf: `${I}powerpoint-ke-pdf`, pdf24: `${P}konverter-pdf` },
  },
  {
    id: "excel-ke-pdf",
    title: "Excel ke PDF",
    description: "Ubah tabel Excel menjadi PDF yang pas di kertas.",
    category: "to_pdf",
    input: ["sheet"],
    keywords: ["xlsx", "xls", "excel", "tabel", "spreadsheet"],
    providers: { ilovepdf: `${I}excel-ke-pdf`, pdf24: `${P}konverter-pdf` },
  },
  {
    id: "web-ke-pdf",
    title: "Halaman web ke PDF",
    description: "Simpan artikel atau halaman web sebagai PDF untuk dicetak.",
    category: "to_pdf",
    input: ["link"],
    keywords: ["html", "url", "website", "artikel", "link", "tautan"],
    providers: { ilovepdf: `${I}html-ke-pdf`, pdf24: `${P}webpage-to-pdf` },
  },
  {
    id: "buat-pdf",
    title: "File lain ke PDF",
    description: "Ubah hampir semua jenis file menjadi PDF.",
    category: "to_pdf",
    input: ["other", "doc", "sheet", "slide", "image"],
    keywords: ["create", "buat", "convert", "konversi", "txt", "odt"],
    providers: { pdf24: `${P}buat-pdf` },
  },

  // ---- Ubah dari PDF
  {
    id: "pdf-ke-word",
    title: "PDF ke Word",
    description: "Ubah PDF kembali ke Word untuk memperbaiki salah ketik.",
    category: "from_pdf",
    input: ["pdf"],
    popular: true,
    keywords: ["docx", "word", "edit", "convert", "ubah"],
    providers: { ilovepdf: `${I}pdf-ke-word` },
  },
  {
    id: "pdf-ke-jpg",
    title: "PDF ke gambar",
    description: "Simpan setiap halaman PDF sebagai gambar JPG atau PNG.",
    category: "from_pdf",
    input: ["pdf"],
    keywords: ["jpg", "png", "image", "gambar", "foto"],
    providers: { ilovepdf: `${I}pdf-ke-jpg`, pdf24: `${P}pdf-ke-gambar` },
  },
  {
    id: "pdf-ke-ppt",
    title: "PDF ke PowerPoint",
    description: "Ubah PDF presentasi kembali menjadi slide yang bisa diedit.",
    category: "from_pdf",
    input: ["pdf"],
    keywords: ["pptx", "ppt", "slide", "presentasi"],
    providers: { ilovepdf: `${I}pdf-ke-powerpoint` },
  },
  {
    id: "pdf-ke-excel",
    title: "PDF ke Excel",
    description: "Pindahkan tabel di PDF ke lembar kerja Excel.",
    category: "from_pdf",
    input: ["pdf"],
    keywords: ["xlsx", "excel", "tabel", "data"],
    providers: { ilovepdf: `${I}pdf-ke-excel` },
  },
  {
    id: "pdf-ke-pdfa",
    title: "PDF ke PDF/A",
    description: "Format arsip standar, sering diminta untuk unggah skripsi.",
    category: "from_pdf",
    input: ["pdf"],
    keywords: ["pdfa", "arsip", "skripsi", "repository"],
    providers: { ilovepdf: `${I}pdf-ke-pdfa` },
  },
  {
    id: "ekstrak-gambar",
    title: "Ambil gambar dari PDF",
    description: "Unduh semua foto dan ilustrasi yang ada di dalam PDF.",
    category: "from_pdf",
    input: ["pdf"],
    keywords: ["extract", "ekstrak", "foto", "gambar", "image"],
    providers: { pdf24: `${P}ekstrak-gambar-pdf` },
  },

  // ---- Atur halaman
  {
    id: "gabung-pdf",
    title: "Gabungkan PDF",
    description: "Satukan beberapa PDF menjadi satu file berurutan.",
    category: "organize",
    input: ["pdf"],
    popular: true,
    keywords: ["merge", "gabung", "satukan", "combine", "jadikan satu"],
    providers: { ilovepdf: `${I}menggabungkan-pdf`, pdf24: `${P}gabung-pdf` },
  },
  {
    id: "pisah-pdf",
    title: "Pisahkan PDF",
    description: "Pecah PDF per halaman atau per rentang halaman.",
    category: "organize",
    input: ["pdf"],
    popular: true,
    keywords: ["split", "pisah", "pecah", "potong", "bagi"],
    providers: { pdf24: `${P}pisahkan-pdf` },
  },
  {
    id: "ambil-halaman",
    title: "Ambil halaman tertentu",
    description: "Pilih halaman yang perlu dicetak saja, sisanya dibuang.",
    category: "organize",
    input: ["pdf"],
    keywords: ["extract", "ekstrak", "pilih halaman", "select"],
    providers: { pdf24: `${P}ekstrak-halaman-pdf` },
  },
  {
    id: "hapus-halaman",
    title: "Hapus halaman",
    description: "Buang halaman kosong atau yang salah sebelum dicetak.",
    category: "organize",
    input: ["pdf"],
    keywords: ["delete", "remove", "hapus", "buang"],
    providers: { pdf24: `${P}hapus-halaman-pdf` },
  },
  {
    id: "putar-halaman",
    title: "Putar halaman",
    description: "Perbaiki halaman yang miring atau terbalik.",
    category: "organize",
    input: ["pdf"],
    keywords: ["rotate", "putar", "miring", "terbalik", "landscape", "portrait"],
    providers: { pdf24: `${P}putar-halaman-pdf` },
  },
  {
    id: "urutkan-halaman",
    title: "Urutkan ulang halaman",
    description: "Geser urutan halaman dengan tarik dan lepas.",
    category: "organize",
    input: ["pdf"],
    keywords: ["reorder", "sort", "urut", "susun", "atur"],
    providers: { pdf24: `${P}atur-ulang-halaman` },
  },
  {
    id: "tumpuk-pdf",
    title: "Tumpuk dua PDF",
    description: "Letakkan satu PDF di atas yang lain, misalnya kop surat di atas isi.",
    category: "organize",
    input: ["pdf"],
    keywords: ["overlay", "superposisi", "kop surat", "letterhead"],
    providers: { pdf24: `${P}file-pdf-superposisi` },
  },

  // ---- Rapikan & edit
  {
    id: "kompres-pdf",
    title: "Kompres PDF",
    description: "Perkecil ukuran file supaya cepat diunggah dan hemat kuota.",
    category: "edit",
    input: ["pdf"],
    popular: true,
    keywords: ["compress", "kompres", "kecilkan", "perkecil", "ukuran", "size", "mb"],
    providers: { ilovepdf: `${I}kompres-pdf`, pdf24: `${P}kompres-pdf` },
  },
  {
    id: "nomor-halaman",
    title: "Tambah nomor halaman",
    description: "Sisipkan nomor halaman otomatis untuk makalah dan skripsi.",
    category: "edit",
    input: ["pdf"],
    popular: true,
    keywords: ["page number", "nomor", "halaman", "penomoran"],
    providers: { pdf24: `${P}menyisipkan-nomor-halaman` },
  },
  {
    id: "sunting-pdf",
    title: "Sunting PDF",
    description: "Tambah teks, gambar, atau coretan langsung di PDF.",
    category: "edit",
    input: ["pdf"],
    keywords: ["edit", "sunting", "tulis", "teks", "annotate"],
    providers: { pdf24: `${P}edit-pdf` },
  },
  {
    id: "ocr-pdf",
    title: "Kenali teks hasil scan (OCR)",
    description: "Jadikan PDF hasil scan bisa dicari dan disalin teksnya.",
    category: "edit",
    input: ["pdf", "image"],
    keywords: ["ocr", "scan", "teks", "text", "recognize"],
    providers: { pdf24: `${P}ocr-pdf` },
  },
  {
    id: "tanda-air",
    title: "Tambah tanda air",
    description: "Beri teks seperti DRAFT atau RAHASIA di setiap halaman.",
    category: "edit",
    input: ["pdf"],
    keywords: ["watermark", "tanda air", "stempel", "draft"],
    providers: { pdf24: `${P}tambahkan-watermark` },
  },
  {
    id: "bandingkan-pdf",
    title: "Bandingkan dua PDF",
    description: "Cek perbedaan antara dua versi dokumen setelah revisi.",
    category: "edit",
    input: ["pdf"],
    keywords: ["compare", "bandingkan", "revisi", "diff", "beda"],
    providers: { pdf24: `${P}bandingkan-file-pdf` },
  },
  {
    id: "optimasi-web",
    title: "Optimalkan untuk web",
    description: "Buat PDF bisa dibuka cepat di browser tanpa diunduh penuh.",
    category: "edit",
    input: ["pdf"],
    keywords: ["web", "optimize", "linearize", "cepat"],
    providers: { pdf24: `${P}web-optimize-pdf` },
  },

  // ---- Keamanan
  {
    id: "tanda-tangan",
    title: "Tanda tangani PDF",
    description: "Bubuhkan tanda tangan atau paraf pada lembar pengesahan.",
    category: "security",
    input: ["pdf"],
    keywords: ["sign", "tanda tangan", "ttd", "paraf", "signature"],
    providers: { pdf24: `${P}tanda-tangani-pdf` },
  },
  {
    id: "kunci-pdf",
    title: "Kunci PDF dengan sandi",
    description: "Lindungi PDF dengan kata sandi sebelum dibagikan.",
    category: "security",
    input: ["pdf"],
    keywords: ["protect", "password", "sandi", "kunci", "lock"],
    providers: { pdf24: `${P}amankan-pdf` },
  },
  {
    id: "buka-kunci-pdf",
    title: "Buka kunci PDF",
    description: "Lepas sandi PDF milikmu supaya bisa dicetak di fotokopian.",
    category: "security",
    input: ["pdf"],
    keywords: ["unlock", "buka", "password", "sandi", "tidak bisa print"],
    providers: { pdf24: `${P}buka-kunci-pdf` },
  },
  {
    id: "sensor-pdf",
    title: "Sensor data pribadi",
    description: "Tutup permanen NIK, nomor rekening, atau data sensitif lain.",
    category: "security",
    input: ["pdf"],
    keywords: ["redact", "sensor", "hitamkan", "nik", "privasi", "blur"],
    providers: { pdf24: `${P}hitamkan-pdf` },
  },
];

export function defaultProvider(task: ToolTask): PdfToolProvider {
  return (task.providers.ilovepdf ? "ilovepdf" : "pdf24") as PdfToolProvider;
}

export function toolUrl(task: ToolTask, provider = defaultProvider(task)): string {
  return task.providers[provider] ?? task.providers[defaultProvider(task)]!;
}

export function getTool(id: string) {
  return TOOL_TASKS.find((t) => t.id === id);
}

/** Up to two next steps shown on a file's menu, picked by file type. */
export function suggestedToolsFor(kind: FileKindKey): ToolTask[] {
  const ids: Partial<Record<FileKindKey, string[]>> = {
    pdf: ["kompres-pdf", "pdf-ke-word"],
    doc: ["word-ke-pdf"],
    image: ["foto-ke-pdf"],
    slide: ["ppt-ke-pdf"],
    sheet: ["excel-ke-pdf"],
    link: ["web-ke-pdf"],
  };
  return (ids[kind] ?? []).map(getTool).filter(Boolean) as ToolTask[];
}

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9/ ]/g, " ");
}

/** Lightweight scored search over titles, descriptions and aliases. */
export function searchTools(tasks: ToolTask[], query: string): ToolTask[] {
  const q = normalize(query).trim();
  if (!q) return tasks;
  const terms = q.split(/\s+/).filter(Boolean);
  return tasks
    .map((task) => {
      const title = normalize(task.title);
      const hay = `${title} ${normalize(task.description)} ${task.keywords.map(normalize).join(" ")}`;
      let score = 0;
      for (const term of terms) {
        if (title.startsWith(term)) score += 6;
        else if (title.includes(term)) score += 4;
        else if (hay.includes(term)) score += 2;
        else return { task, score: -1 };
      }
      if (task.popular) score += 0.5;
      return { task, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.task);
}
