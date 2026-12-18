import Link from "next/link";
import type { Metadata } from "next";
import { InfoDefinitions, InfoPageLayout, InfoSection, InfoSummary } from "@/components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Syarat & ketentuan",
  description: "Aturan dan batas pemakaian wert.web.id, tempat titip file tugas sementara untuk dicetak.",
};

const linkClass = "font-semibold text-brand-text underline underline-offset-4 hover:no-underline";

export default function TermsPage() {
  return (
    <InfoPageLayout
      title="Syarat & ketentuan"
      subtitle="Aturan singkat supaya wert tetap cepat, aman, dan adil untuk semua orang, baik yang mencetak tugas maupun petugas fotokopi."
    >
      <div className="flex flex-col gap-10">
        <InfoSummary
          items={[
            "wert adalah tempat titip file sementara untuk dicetak, bukan tempat arsip. Simpan file aslinya di perangkatmu sendiri.",
            "Batasnya 50 MB per file, serta 100 MB dan 20 file per halaman.",
            "Jangan unggah file berbahaya, melanggar hukum, atau milik orang lain tanpa izin.",
            "Di komputer umum, kamu tetap perlu menekan Keluar setelah selesai.",
            "Layanan disediakan apa adanya. Simpan kode pemulihanmu baik-baik.",
          ]}
        />

        <InfoSection id="layanan" title="Tentang layanan ini">
          <p>
            wert.web.id adalah tempat menitipkan file sementara supaya bisa dibuka, dilihat pratinjaunya, dan dicetak dari
            komputer umum, misalnya di tempat fotokopi.
          </p>
          <p>
            wert <strong>bukan</strong> penyimpanan jangka panjang. File bisa terhapus otomatis, jadi selalu simpan salinan
            utamanya di HP atau laptopmu sendiri.
          </p>
        </InfoSection>

        <InfoSection id="halaman" title="Nama halaman dan PIN">
          <ul>
            <li>
              Tanpa PIN, siapa pun yang tahu nama halamanmu bisa membukanya. Pasang PIN kalau kamu tidak ingin itu terjadi.
            </li>
            <li>
              Kode pemulihan (<code>WERT-XXXX-XXXX</code>) hanya ditampilkan satu kali, saat kamu memasang atau mengganti
              PIN. Kami tidak bisa menampilkannya lagi atau melihat PIN-mu.
            </li>
            <li>
              Kalau PIN dan kode pemulihan sama-sama hilang, halaman itu tidak bisa dibuka lagi. Buat halaman dengan nama
              lain; nama lama bebas lagi setelah halamannya kosong dan tidak dibuka selama 30 hari.
            </li>
            <li>
              Halaman yang tidak dibuka selama 30 hari dan sudah tidak berisi file akan dihapus, sehingga namanya bisa
              dipakai orang lain.
            </li>
          </ul>
        </InfoSection>

        <InfoSection id="batas" title="Batas pemakaian">
          <InfoDefinitions
            items={[
              { term: "Ukuran per file", detail: <span className="tabular">Maksimal 50 MB</span> },
              {
                term: "Per halaman",
                detail: <span className="tabular">Total 100 MB, maksimal 20 file</span>,
              },
              {
                term: "Jenis file",
                detail:
                  "PDF, DOCX, XLSX, PPTX, JPG/JPEG, PNG, HEIC, dan ZIP. Kamu juga bisa menyimpan tautan, misalnya Google Drive, Docs, atau Canva.",
              },
              {
                term: "Masa simpan",
                detail:
                  "24 jam setelah diunggah secara bawaan. Bisa diperpanjang, atau hapus otomatisnya dimatikan per file maupun di Pengaturan.",
              },
              { term: "Kode QR dari HP", detail: "Berlaku 10 menit, tanpa perlu login di HP." },
            ]}
          />
        </InfoSection>

        <InfoSection id="dilarang" title="Yang tidak boleh diunggah">
          <ul>
            <li>Program berbahaya, seperti virus, file yang bisa dijalankan (.exe, .bat, .sh), atau skrip perusak.</li>
            <li>Konten yang melanggar hukum Indonesia, termasuk pornografi, perjudian, dan materi terorisme.</li>
            <li>Dokumen atau data rahasia milik orang lain tanpa izin.</li>
          </ul>
          <p>
            Saat diunggah, bagian awal setiap file diperiksa untuk memastikan isinya sesuai dengan ekstensinya. File yang
            tidak cocok, misalnya program yang namanya diganti menjadi <code>tugas.docx</code>, akan ditolak.
          </p>
        </InfoSection>

        <InfoSection id="komputer-umum" title="Tanggung jawabmu di komputer umum">
          <p>
            wert sudah membantu dengan header anti-cache, sesi yang berakhir sendiri, dan tawaran keluar otomatis setelah
            mencetak. Tetap saja, komputer fotokopi dipakai banyak orang, jadi <strong>kamu tetap perlu menekan Keluar</strong>{" "}
            setelah selesai, dan sebaiknya tidak mengunduh file ke komputer tersebut.
          </p>
        </InfoSection>

        <InfoSection id="penafian" title="Penafian">
          <p>
            Layanan ini disediakan apa adanya. Kami berusaha menjaganya tetap berjalan dengan baik, tapi tidak bisa menjamin
            wert selalu tersedia atau bebas gangguan.
          </p>
          <p>
            Kami tidak bertanggung jawab atas kerugian karena gangguan jaringan pihak lain, file yang terhapus sesuai
            pengaturan hapus otomatis, atau kode pemulihan yang hilang.
          </p>
        </InfoSection>

        <InfoSection id="perubahan" title="Perubahan ketentuan">
          <p>
            Kalau ketentuan ini berubah, tanggal &ldquo;Terakhir diperbarui&rdquo; di atas ikut berubah. Baca juga{" "}
            <Link href="/privacy" className={linkClass}>
              kebijakan privasi
            </Link>{" "}
            atau buka{" "}
            <Link href="/bantuan" className={linkClass}>
              Pusat Bantuan
            </Link>
            .
          </p>
        </InfoSection>
      </div>
    </InfoPageLayout>
  );
}
