# Rencana: semua alat dokumen berjalan di wert sendiri

Disusun 27 Desember 2026. Status: **disetujui. Fase 0 dan 1 selesai 27 Desember 2026, Fase 2 selesai 28 Desember 2026** (16 dari 30 alat sudah di wert), kecuali uji coba server konversi dan wilayah server (lihat bagian 3).

## 1. Tujuan

Ke-30 alat di halaman `/alat` sekarang hanya tautan ke iLovePDF dan PDF24. Setelah rencana ini selesai:

- semua 30 alat dikerjakan di wert.web.id, dengan nama dan fungsi yang sama;
- tidak ada file pengguna yang dikirim ke iLovePDF, PDF24, atau layanan sejenis;
- hasilnya bisa langsung disimpan ke halaman wert dan dicetak, tanpa unduh lalu unggah ulang.

Di luar lingkup: alat baru yang belum ada di daftar sekarang, fitur AI, dan penyuntingan dokumen bersama.

## 2. Pendekatan

Alat dibagi menurut tempat kerjanya.

| Tempat | Jumlah | Alasan |
|---|---|---|
| **Browser pengguna** | 24 alat | File tidak pernah meninggalkan komputer. Tidak ada biaya server dan tidak terkena batas ukuran kiriman Vercel (4,5 MB). |
| **Server konversi wert** | 6 alat | Word, PowerPoint, Excel, halaman web, file lain, dan PDF/A butuh mesin yang terlalu besar untuk browser. |

Server konversi adalah Gotenberg (LibreOffice + Chromium, lisensi MIT) dalam container milik wert. Ini melanjutkan keputusan PRD bagian 17 nomor 1, bukan keputusan baru. Container itu disewa di penyedia cloud, sama seperti Vercel dan Supabase sekarang, tetapi yang berjalan di dalamnya layanan kita sendiri.

### Pilihan tempat untuk server konversi

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **Google Cloud Run (rekomendasi)** | Mati saat tidak dipakai, ada jatah gratis bulanan, tersedia di Jakarta dan Singapura, Gotenberg menyediakan image khusus Cloud Run | Perlu akun Google Cloud dengan kartu pembayaran; konversi pertama setelah lama diam lebih lambat |
| VPS sendiri | Biaya tetap, tidak ada jeda awal | Bayar tiap bulan walau sepi, harus dirawat sendiri |
| Function besar Vercel (Beta) | Tidak menambah penyedia | Masih Beta; LibreOffice di dalamnya belum terbukti |
| LibreOffice di browser | Tanpa server | Unduhan awal sekitar 240 MB, tidak masuk akal di komputer fotokopian |

Perkiraan biaya Cloud Run: jatah gratisnya 180.000 vCPU-detik dan 360.000 GiB-detik per bulan. Dengan asumsi 2 vCPU, 4 GiB, dan 10 detik per konversi, itu cukup untuk sekitar 9.000 konversi per bulan. Lewat dari itu, sekitar US$0,6 per 1.000 konversi. Angka ini memakai tarif Tier 1. Jakarta dan Singapura masuk Tier 2 yang lebih mahal dengan jatah gratis lebih kecil, dan asumsi 10 detik harus diukur di Fase 0.

## 3. Yang perlu dibereskan lebih dulu

Ditemukan saat menyusun rencana ini. Empat yang pertama sudah terjadi di situs live. Nomor 1, 2, 3, dan 5 sudah diperbaiki di Fase 0; nomor 4 menunggu kepastian wilayah database Supabase.

1. **Tautan Kompres PDF mati.** `ilovepdf.com/id/kompres-pdf` menjawab 404, padahal itu tujuan utama kartunya. 29 alat lainnya aman.
2. **Pratinjau PDF gagal di Chrome yang agak lama.** Kita memakai pdf.js versi modern. Versi itu gagal di mesin JavaScript setara Chrome 136 (`toHex is not a function`), sedangkan versi legacy berhasil dengan file yang sama. Alat baru memakai mesin yang sama, jadi ini wajib dibereskan dulu.
3. **Aset besar tidak di-cache.** `/pdfjs/*` dan `/logo.png` dikirim dengan `no-store`, sehingga worker pdf.js 1,2 MB diunduh ulang di setiap kunjungan. Penyebabnya pengecualian di `src/middleware.ts` belum mencakup folder aset.
4. **API berjalan di Washington DC.** Header situs live menunjukkan `iad1`, wilayah bawaan Vercel. Untuk konversi, file akan bolak-balik ke Amerika. Kalau database Supabase ada di Singapura, pindahkan function ke `sin1` lewat `vercel.json`.
5. **Pratinjau PDF di atas 4,5 MB perlu diuji di situs live.** Vercel membatasi jawaban function 4,5 MB kecuali yang di-stream. Belum terbukti bermasalah, tetapi belum pernah diuji dengan file sebesar itu.

## 4. Daftar 30 alat

Kolom fungsi diambil dari halaman alat yang sekarang ditautkan. Opsi yang tidak masuk rilis pertama ditulis di bagian 5.

### Ubah ke PDF

| Alat | Tempat | Mesin | Fungsi | Fase |
|---|---|---|---|---|
| Word ke PDF | Server | LibreOffice | DOC, DOCX, ODT, RTF; beberapa file sekaligus; peringatan bila font tidak tersedia | 4 |
| PowerPoint ke PDF | Server | LibreOffice | PPT, PPTX, ODP; satu slide per halaman | 4 |
| Excel ke PDF | Server | LibreOffice | XLS, XLSX, ODS; muat satu halaman lebar; pilih lembar; tegak atau mendatar | 4 |
| Halaman web ke PDF | Server | Chromium | Alamat web; ukuran kertas; orientasi; margin; satu halaman panjang | 4 |
| File lain ke PDF | Server | LibreOffice | TXT, RTF, ODT, ODS, ODP, CSV, HTML, dan semua format di atas | 4 |
| Foto ke PDF | Browser | pdf-lib | JPG, PNG, WebP, HEIC; urutkan; ukuran kertas; orientasi; margin; satu PDF atau terpisah | 1 |

### Ubah dari PDF

| Alat | Tempat | Mesin | Fungsi | Fase |
|---|---|---|---|---|
| PDF ke Word | Browser | pdf.js + docx | Mode Presisi (tampilan sama) dan Mode Editable (paragraf dan tabel); OCR untuk hasil scan | 5 |
| PDF ke PowerPoint | Browser | pdf.js + pptxgenjs | Satu halaman per slide; teks bisa diedit di atas gambar latar | 5 |
| PDF ke Excel | Browser | pdf.js + penulis XLSX | Deteksi tabel; satu lembar atau satu lembar per tabel; OCR untuk hasil scan | 5 |
| PDF ke gambar | Browser | pdf.js | JPG atau PNG; DPI; kualitas; warna atau abu-abu; pilih halaman; ZIP | 2 |
| PDF ke PDF/A | Server | Gotenberg | Tingkat 1b, 2b, 3b; hasil diperiksa dengan veraPDF saat pengujian | 4 |
| Ambil gambar dari PDF | Browser | pdf.js | Semua gambar di dalam PDF; pilih; ZIP | 2 |

### Atur halaman

| Alat | Tempat | Mesin | Fungsi | Fase |
|---|---|---|---|---|
| Gabungkan PDF | Browser | pdf-lib | PDF dan foto; seret untuk mengurutkan; pilih halaman; samakan ukuran; sisipkan halaman kosong bila ganjil (untuk cetak bolak-balik) | 1 |
| Pisahkan PDF | Browser | pdf-lib | Per N halaman; ganjil/genap; rentang bebas; ukuran maksimum; belah halaman jadi dua | 1 |
| Ambil halaman tertentu | Browser | pdf-lib | Klik atau ketik rentang (1-3, 7); ganjil/genap | 1 |
| Hapus halaman | Browser | pdf-lib | Klik, Shift+klik; ganjil/genap; minimal satu halaman tersisa | 1 |
| Putar halaman | Browser | pdf-lib | Per halaman atau semua; kiri atau kanan | 1 |
| Urutkan ulang halaman | Browser | pdf-lib | Seret; tombol geser untuk HP dan keyboard; balik urutan | 1 |
| Tumpuk dua PDF | Browser | pdf-lib | Di atas atau di bawah; ulangi halaman terakhir | 2 |

### Rapikan & edit

| Alat | Tempat | Mesin | Fungsi | Fase |
|---|---|---|---|---|
| Kompres PDF | Browser | pdf-lib + qpdf | Tiga tingkat; **target ukuran** (misalnya maks. 2 MB); abu-abu; mode "jadikan gambar" untuk hasil terkecil | 1 |
| Tambah nomor halaman | Browser | pdf-lib | Pola ("Halaman 1 dari 10"); 1, i, I, a, A; posisi; ukuran; mulai dari halaman dan angka tertentu | 1 |
| Sunting PDF | Browser | pdf-lib | Teks, gambar, bentuk, garis, coretan, stabilo; isi formulir | 3 |
| Kenali teks scan (OCR) | Browser | tesseract.js | Indonesia dan Inggris; hasil PDF yang bisa dicari; salin teks | 3 |
| Tambah tanda air | Browser | pdf-lib | Teks atau gambar; posisi; sudut; transparansi; rentang halaman | 2 |
| Bandingkan dua PDF | Browser | pdf.js + diff | Berdampingan; ditumpuk; daftar perubahan teks; lompat antarperubahan | 3 |
| Optimalkan untuk web | Browser | qpdf | Linearisasi | 2 |

### Keamanan

| Alat | Tempat | Mesin | Fungsi | Fase |
|---|---|---|---|---|
| Tanda tangani PDF | Browser | pdf-lib | Gambar dengan jari/mouse, unggah foto tanda tangan (latar dihapus), atau ketik; geser dan ubah ukuran | 3 |
| Kunci PDF dengan sandi | Browser | qpdf | AES-256; sandi buka; izin cetak, salin, ubah | 2 |
| Buka kunci PDF | Browser | qpdf | Dengan sandi yang diketahui; hanya untuk PDF milik sendiri | 2 |
| Sensor data pribadi | Browser | pdf.js + pdf-lib | Kotak hitam; cari lalu sensor semua; halaman yang disensor dijadikan gambar supaya teks aslinya benar-benar hilang | 3 |

## 5. Yang tidak akan sama persis

- **PDF ke Word, PowerPoint, dan Excel.** iLovePDF memakai mesin komersial Solid Documents. Untuk dokumen teks, judul, daftar, dan tabel bergaris, hasil kita bisa layak pakai. Untuk tata letak rumit (dua kolom, rumus, tabel tanpa garis), hasil kita akan lebih rendah. Mode Presisi disediakan supaya tampilannya tetap sama.
- **Word ke PDF.** LibreOffice tidak identik dengan Microsoft Word. Dokumen tugas biasa umumnya sangat dekat; text box, SmartArt, dan font khusus bisa bergeser. Font pengganti dengan lebar huruf sama (Liberation, Carlito, Caladea) sudah ada di image Gotenberg.
- **Tidak masuk rilis pertama:** tanda tangan bersertifikat digital (.p12), hapus sampul dan daftar isi otomatis saat menggabung, unggah HTML mentah, dan bahasa OCR selain Indonesia dan Inggris. Semuanya bisa ditambah setelah ke-30 alat jalan.

## 6. Pengalaman pengguna

Setiap alat punya halaman sendiri, misalnya `wert.web.id/alat/gabung-pdf`, dengan alur yang sama:

1. **Pilih file:** dari perangkat, seret ke halaman, atau dari halaman wert kalau sedang masuk.
2. **Atur:** pratinjau halaman kecil dan opsi. Opsi bawaan langsung bisa dipakai.
3. **Proses:** kemajuan per halaman, bisa dibatalkan. Browser tidak membeku karena pekerjaannya di Web Worker.
4. **Hasil:** Cetak, Unduh, Simpan ke halamanku, Ganti file asli, atau lanjut ke alat lain dengan file yang sama.

Aturan tambahan:

- Menu "Alat untuk file ini" di kartu file membuka alat dengan file itu sudah terpasang.
- Alat browser terbuka untuk semua orang. Enam alat server memerlukan halaman wert (gratis, tanpa email) supaya tidak disalahgunakan dan biayanya terkendali.
- Di setiap alat browser tertulis "Diproses di perangkat ini, tidak diunggah".
- Pencarian, kategori, dan nama alat di `/alat` tetap seperti sekarang.

## 7. Rancangan teknis

### Struktur kode

```
src/lib/tools/registry.ts        daftar 30 alat (pengganti lib/pdf-tools.ts)
src/lib/tools/ops/*.ts           satu fungsi murni per alat: byte + opsi → byte
src/lib/tools/engine/*.ts        pembungkus pdf-lib, qpdf, pdf.js, tesseract
src/workers/tools.worker.ts      menjalankan ops di luar thread utama
src/components/tools/*           kerangka alat, kisi halaman, panel opsi, panel hasil
src/app/alat/[slug]/page.tsx     halaman per alat, dibuat statis untuk SEO
src/lib/convert/provider.ts      DocumentConverterProvider (sesuai PRD)
src/app/api/tools/convert/*      mulai konversi dan cek status
converter/                       Dockerfile, font, dan konfigurasi Gotenberg
```

Fungsi murni di `ops/` bisa diuji di Node tanpa browser, dan tampilannya tidak perlu tahu mesin apa yang dipakai.

### Peralihan tanpa gangguan

Setiap alat di registry punya status `wert` atau `tautan`. Alat yang belum jadi tetap memakai tautan lama, dan dipindah satu per satu setelah lulus uji. Tidak pernah ada masa ketika alat hilang.

### Library dan ukuran unduhan

Diunduh hanya saat alatnya dibuka, dari wert.web.id sendiri.

| Library | Lisensi | Ukuran file |
|---|---|---|
| @cantoo/pdf-lib 2.11 (fork pdf-lib yang masih dirawat) | MIT | 0,6 MB |
| @neslinesli93/qpdf-wasm 0.3 | ISC | 1,3 MB |
| pdf.js 6.5 (sudah terpasang) | Apache-2.0 | 1,8 MB |
| tesseract.js 7 + bahasa Indonesia dan Inggris | Apache-2.0 / MIT | sekitar 8 MB |
| docx 9 | MIT | 1,1 MB |
| pptxgenjs 4 | MIT | 0,3 MB |

**Tidak dipakai:** MuPDF dan Ghostscript. Keduanya berlisensi AGPL, sedangkan repo ini MIT.

Tesseract.js bawaannya mengambil file dari CDN pihak ketiga. Semua file itu harus disalin ke `public/`, dengan `workerBlobURL: false` karena CSP kita melarang worker dari blob.

### Alur alat server

1. Browser mengunggah file ke Supabase lewat signed URL (mekanisme yang sudah ada).
2. `POST /api/tools/convert` memeriksa sesi, jatah, dan jenis file, lalu mencatat pekerjaan di `conversion_jobs`.
3. Function Vercel mengambil file dari Supabase, mengirimnya ke Gotenberg, dan menyimpan hasilnya ke bucket `derived`. Batasnya 300 detik.
4. Browser mengecek status tiap 2 detik, lalu mengunduh hasil lewat signed URL.

Tabel `conversion_jobs` dan bucket `derived` sudah ada tetapi belum dipakai. Tabelnya perlu satu migrasi: jenis pekerjaan baru (web, file lain, PDF/A), `file_id` boleh kosong, serta kolom pemilik, lokasi hasil, dan waktu kedaluwarsa.

### Keamanan

- Gotenberg hanya menerima permintaan dengan rahasia yang disimpan di Vercel.
- **Dua layanan terpisah:** LibreOffice tanpa akses internet sama sekali, dan Chromium yang boleh membuka web tetapi dilarang ke alamat privat (`--outbound-deny`). Tanpa ini, "Halaman web ke PDF" bisa dipakai mengintip jaringan internal.
- Batas per akun: 20 konversi per jam, satu yang berjalan sekaligus, 50 MB per file, 60 detik per konversi.
- Hasil sementara dihapus paling lama 1 jam. Log tidak memuat nama atau isi file.
- "Buka kunci" hanya bekerja dengan sandi yang benar. Tidak ada tebak sandi.

## 8. Fase pengerjaan

| Fase | Isi | Selesai bila |
|---|---|---|
| **0. Perbaikan dasar** (selesai, tanpa uji Gotenberg) | Lima temuan di bagian 3; uji coba Gotenberg dengan 5 dokumen nyata | PDF tampil di Chrome 120; worker pdf.js di-cache; waktu dan biaya konversi terukur |
| **1. Fondasi + 9 alat** (selesai) | Kerangka alat, registry, worker; gabung, pisah, ambil, hapus, putar, urutkan, nomor halaman, foto ke PDF, kompres | 9 alat lulus uji; hasil bisa disimpan ke halaman dan dicetak |
| **2. 7 alat** (selesai, belum diuji di Acrobat) | Tumpuk, tanda air, PDF ke gambar, ambil gambar, kunci, buka kunci, optimalkan web | PDF terkunci ditolak tanpa sandi oleh Chrome dan Acrobat |
| **3. 5 alat** | Tanda tangan, sensor, sunting, bandingkan, OCR | Teks yang disensor tidak bisa dicari, disalin, atau ditemukan di isi file |
| **4. 6 alat server** | Word, PowerPoint, Excel, web, file lain, PDF/A | Jumlah halaman sama pada ≥ 95% dokumen uji (kriteria PRD bagian 14) |
| **5. 3 alat** | PDF ke Word, PowerPoint, Excel | Kemiripan Mode Presisi ≥ 0,90 (kriteria PRD); tabel bergaris masuk sel yang benar |
| **6. Penutup** | Hapus semua tautan iLovePDF/PDF24; perbarui bantuan, privasi, beranda, README; sitemap | Tidak ada lagi alamat pihak ketiga di kode alat |

Fase 4 tidak bergantung pada Fase 2 dan 3. Kalau akun cloud sudah siap, Word ke PDF bisa didahulukan karena termasuk alat terpopuler.

Perkiraan waktu kerja saya: Fase 1 sekitar 40 menit, seluruh fase sekitar 3–4 jam. Ini perkiraan kasar dan belum termasuk waktu menunggu keputusan, pembuatan akun cloud, dan pengecekan darimu.

## 9. Pengujian

- **Otomatis per alat:** jumlah halaman, urutan, rotasi, ukuran, isi teks, dan enkripsi hasil diperiksa di Node dengan PDF contoh dari Word, Chrome, Canva, LaTeX, dan hasil scan.
- **Kasus sulit:** PDF terkunci, rusak, 300 halaman, 50 MB, halaman campuran A4 dan F4, nama file Unicode.
- **Browser:** Chrome 120 dan terbaru, Edge, Firefox, Safari iOS, Chrome Android dengan RAM 4 GB.
- **Kualitas konversi:** set dokumen nyata dibandingkan dengan PDF ekspor dari Microsoft Word.

## 10. Risiko

| Risiko | Penanganan |
|---|---|
| Komputer fotokopian lemah atau Chrome lama | pdf.js legacy, proses per halaman, peringatan di atas 100 MB atau 300 halaman |
| Hasil PDF ke Word mengecewakan | Mode Presisi sebagai bawaan; label jujur di tombol; dirilis terakhir setelah diuji |
| Konversi pertama lambat karena container baru menyala | Tampilkan status "menyiapkan mesin"; bisa dibuat selalu menyala dengan biaya tambahan |
| Biaya melonjak | Batas per akun, batas jumlah container, peringatan anggaran di Google Cloud |
| Penyalahgunaan "Halaman web ke PDF" | Wajib punya halaman wert, larangan alamat privat, batas per jam |

## 11. Yang dibutuhkan dari pemilik

1. Keputusan tempat server konversi (bagian 2). Diperlukan sebelum Fase 4, tidak menahan Fase 0–3.
2. Akun Google Cloud dengan pembayaran aktif, kalau memilih Cloud Run.
3. Menjalankan satu migrasi SQL di Supabase dan mengisi dua variabel di Vercel (Fase 4).
4. Sepuluh sampai dua puluh dokumen contoh yang boleh dipakai untuk uji: makalah, laporan, skripsi, tabel nilai, presentasi, hasil scan.

## 12. Sumber

- [Batas Vercel Functions](https://vercel.com/docs/functions/limitations)
- [Gotenberg](https://gotenberg.dev/) dan [konversi LibreOffice](https://gotenberg.dev/docs/libreoffice/convert), [konversi URL](https://gotenberg.dev/docs/chromium/convert-url), [font](https://gotenberg.dev/docs/troubleshooting)
- [Harga Cloud Run](https://cloud.google.com/run/pricing) dan [kuota Cloud Run](https://docs.cloud.google.com/run/quotas)
- [LibreOffice di browser, ukuran unduhan](https://www.pkgstats.com/pkg:@matbee/libreoffice-converter)
- PRD Wert bagian 7.7, 7.8, 9, 14, dan 17
