import { Printer, QrCode, UploadCloud, LogOut, Smartphone } from "lucide-react";

/**
 * Three real steps (it is a sequence, so numbers carry meaning), each with a small
 * crop of the actual interface instead of an abstract illustration.
 */
export function HowItWorksSection() {
  return (
    <section aria-labelledby="how-title" className="mx-auto w-full max-w-[1120px] px-4 py-16 sm:px-6 lg:py-24">
      <div className="max-w-[40rem]">
        <h2 id="how-title" className="font-display text-3xl font-bold tracking-[-0.025em] sm:text-[2.5rem] sm:leading-[1.1]">
          Dari laptop atau HP ke printer fotokopi
        </h2>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-[17px]">
          Cukup sekali buat halaman. Berikutnya, kamu hanya perlu mengetik namanya di komputer toko.
        </p>
      </div>

      <ol className="mt-10 grid gap-5 md:grid-cols-3">
        <Step
          n={1}
          title="Ketik nama halaman"
          body="Pilih nama yang mudah diingat. Tanpa email, tanpa nomor HP. Tambahkan PIN kalau perlu."
        >
          <div className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm shadow-xs">
            <span className="text-subtle-foreground">wert.web.id/</span>
            <span className="font-semibold">tugas-rani</span>
            <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-ring" />
          </div>
          <div className="mt-2 flex h-9 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
            Buka halaman
          </div>
        </Step>

        <Step
          n={2}
          title="Masukkan file tugas"
          body="Tarik file dari laptop, atau scan QR di layar komputer toko untuk mengirim dari HP — tanpa login."
        >
          <div className="flex items-center gap-3">
            <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border-strong/50 bg-surface py-4 text-xs text-muted-foreground">
              <UploadCloud className="size-5 text-brand-text" aria-hidden />
              Tarik file ke sini
            </div>
            <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-surface p-2.5 text-[11px] text-muted-foreground">
              <QrCode className="size-9 text-foreground" aria-hidden />
              <span className="inline-flex items-center gap-0.5">
                <Smartphone className="size-3" aria-hidden /> dari HP
              </span>
            </div>
          </div>
        </Step>

        <Step
          n={3}
          title="Cetak, lalu keluar"
          body="Buka halamanmu di komputer fotokopi, tekan Cetak. Setelah selesai, tekan Keluar — tidak ada jejak di komputer toko."
        >
          <div className="flex items-center gap-2">
            <div className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
              <Printer className="size-4" aria-hidden /> Cetak
            </div>
            <div className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm font-semibold">
              <LogOut className="size-4" aria-hidden /> Keluar
            </div>
          </div>
        </Step>
      </ol>
    </section>
  );
}

function Step({
  n,
  title,
  body,
  children,
}: {
  n: number;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-col rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-8 place-items-center rounded-full bg-foreground text-sm font-bold text-background tabular">
          {n}
        </span>
        <h3 className="font-display text-lg font-bold tracking-[-0.01em]">{title}</h3>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
      <div aria-hidden className="mt-auto pt-5">
        <div className="rounded-xl bg-surface-muted p-3.5">{children}</div>
      </div>
    </li>
  );
}
