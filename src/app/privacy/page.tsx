import Link from "next/link";
import type { Metadata } from "next";
import { InfoDefinitions, InfoPageLayout, InfoSection, InfoSummary } from "@/components/InfoPageLayout";

export const metadata: Metadata = {
  title: "Kebijakan privasi",
  description:
    "Data apa yang disimpan wert.web.id, berapa lama disimpan, dan cara kamu menghapusnya.",
};

const linkClass = "font-semibold text-brand-text underline underline-offset-4 hover:no-underline";

export default function PrivacyPage() {
  return (
    <InfoPageLayout
      title="Kebijakan privasi"
      subtitle="wert dibuat untuk dipakai di komputer umum, seperti di tempat fotokopi. Di sini kami jelaskan data apa yang kami simpan, berapa lama, dan bagaimana kamu bisa menghapusnya."
    >
      <div className="flex flex-col gap-10">
        <InfoSummary
          items={[
            "Kami tidak meminta email, nomor HP, atau kata sandi. Cukup nama halaman.",
            "File terhapus otomatis 24 jam setelah diunggah, kecuali kamu memperpanjang atau mematikannya.",
            "PIN tidak disimpan dalam bentuk aslinya, hanya hash-nya.",
            "Isi filemu hanya diproses untuk pratinjau dan cetak. Tidak dijual dan tidak dipakai untuk melatih AI.",
            "Kamu bisa menghapus semua file atau seluruh halamanmu kapan saja lewat Pengaturan.",
          ]}
        />

        <InfoSection id="data" title="Data yang kami simpan">
          <p>Kami hanya menyimpan yang dibutuhkan supaya halamanmu bisa dibuka dan filemu bisa dicetak.</p>
          <InfoDefinitions
            items={[
              {
                term: "Nama halaman",
                detail: (
                  <>
                    Nama yang kamu pilih sendiri, misalnya <code>wert.web.id/namamu</code>. Kami tidak meminta nama asli,
                    email, nomor HP, atau kata sandi.
                  </>
                ),
              },
              {
                term: "PIN (opsional)",
                detail:
                  "Kalau kamu memasang PIN 4 angka, kami menyimpannya sebagai hash Argon2id, bukan angka aslinya. Kode pemulihanmu disimpan dengan cara yang sama, jadi kami tidak bisa melihat keduanya.",
              },
              {
                term: "File dan tautan",
                detail:
                  "File yang kamu unggah dan tautan yang kamu simpan (misalnya Google Drive atau Canva), beserta nama, ukuran, dan waktu unggahnya.",
              },
              {
                term: "Data sesi",
                detail:
                  "Saat kamu masuk, kami membuat sesi dan menyimpan sidik acak (hash) dari alamat IP perangkat — bukan alamat IP-nya sendiri. Kami juga mencatat kapan halamanmu terakhir dipakai.",
              },
            ]}
          />
        </InfoSection>

        <InfoSection id="masa-simpan" title="Berapa lama data disimpan">
          <InfoDefinitions
            items={[
              {
                term: "File",
                detail:
                  "Secara bawaan, file terhapus otomatis 24 jam setelah diunggah. Kamu bisa memperpanjangnya 24 jam lagi, atau mematikan hapus otomatis per file maupun untuk semua file di Pengaturan. File yang hapus otomatisnya dimatikan tetap tersimpan sampai kamu menghapusnya.",
              },
              {
                term: "Sesi",
                detail:
                  "Sesi berakhir setelah 30 menit tidak dipakai, dan paling lama 2 jam. Sesi yang sudah berakhir dibersihkan secara berkala.",
              },
              {
                term: "Kode QR dari HP",
                detail: "Kode QR untuk mengirim file dari HP hanya berlaku 10 menit.",
              },
              {
                term: "Halaman",
                detail:
                  "Halaman yang tidak dibuka selama 30 hari dan sudah tidak berisi file akan dihapus, sehingga namanya bisa dipakai orang lain.",
              },
            ]}
          />
        </InfoSection>

        <InfoSection id="penggunaan" title="Untuk apa data dipakai">
          <p>
            Filemu hanya diproses untuk ditampilkan di halamanmu: membuat pratinjau, memeriksa bahwa jenis file sesuai
            dengan ekstensinya, dan mengirimnya ke printer saat kamu menekan Cetak.
          </p>
          <p>
            Kami <strong>tidak menjual</strong> data atau filemu, <strong>tidak memakainya untuk iklan</strong>, dan{" "}
            <strong>tidak memakainya untuk melatih AI</strong>.
          </p>
        </InfoSection>

        <InfoSection id="penyimpanan" title="Di mana file disimpan">
          <p>
            File disimpan di layanan penyimpanan Supabase. Saat kamu mengunduh file, wert membuat tautan sementara yang
            hanya berlaku sebentar.
          </p>
        </InfoSection>

        <InfoSection id="komputer-umum" title="Perlindungan di komputer umum">
          <p>Komputer fotokopi dipakai banyak orang bergantian. Karena itu, wert melakukan beberapa hal ini:</p>
          <ul>
            <li>
              Halaman pribadi dikirim dengan header <code>Cache-Control: no-store</code>, supaya browser tidak menyimpan
              salinannya.
            </li>
            <li>Cookie sesi bersifat HttpOnly, jadi tidak bisa dibaca oleh skrip di halaman.</li>
            <li>
              Kalau PIN salah dimasukkan 5 kali, halaman dikunci selama 15 menit.
            </li>
            <li>
              Setelah mencetak, wert menawarkan untuk keluar dan menampilkan hitung mundur 60 detik sebelum keluar
              otomatis.
            </li>
          </ul>
          <p>
            Meski begitu, browser, printer, atau folder unduhan di komputer itu berada di luar kendali kami. Hindari
            mengunduh file ke komputer umum, dan <strong>selalu tekan Keluar</strong> setelah selesai.
          </p>
        </InfoSection>

        <InfoSection id="kendali" title="Kendali ada di tanganmu">
          <ul>
            <li>Hapus file satu per satu dari halamanmu, atau semuanya sekaligus lewat Pengaturan.</li>
            <li>Hapus seluruh halaman beserta semua filenya lewat Pengaturan.</li>
          </ul>
          <p>
            Kami berusaha mengikuti prinsip pelindungan data dalam Undang-Undang No. 27 Tahun 2022 tentang Pelindungan
            Data Pribadi.
          </p>
        </InfoSection>

        <InfoSection id="perubahan" title="Perubahan kebijakan">
          <p>
            Kalau kebijakan ini berubah, tanggal &ldquo;Terakhir diperbarui&rdquo; di atas ikut berubah. Ada pertanyaan?
            Lihat{" "}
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
