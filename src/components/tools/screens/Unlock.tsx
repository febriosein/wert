"use client";

import { useEffect, useState } from "react";
import { FileText, Lock, LockOpen } from "lucide-react";
import { InlineAlert } from "@/components/ui/field";
import { openPdfjs } from "@/lib/pdfjs";
import { runJob } from "@/lib/tools/run";
import { baseName } from "@/lib/tools/source";
import { formatBytes } from "@/lib/utils";
import { Workbench } from "../Workbench";
import { PasswordField } from "../controls";
import { Opening } from "./shared";
import type { ScreenProps } from "./types";

/** "sandi": won't open without a password. "larangan": opens, but forbids things like printing. */
type State = "sandi" | "larangan" | "terbuka" | "rusak";

async function stateOf(bytes: Uint8Array): Promise<State> {
  try {
    const doc = await openPdfjs(bytes.slice());
    try {
      return (await doc.getPermissions()) === null ? "terbuka" : "larangan";
    } finally {
      void doc.loadingTask.destroy();
    }
  } catch (err) {
    return (err as Error)?.name === "PasswordException" ? "sandi" : "rusak";
  }
}

const TEXT: Record<Exclude<State, "rusak">, { title: string; body: string }> = {
  sandi: { title: "PDF ini dikunci dengan sandi", body: "Ketik sandinya untuk membuat salinan yang bisa dibuka dan dicetak tanpa sandi." },
  larangan: { title: "PDF ini bisa dibuka, tapi dibatasi", body: "Pembuatnya melarang hal seperti mencetak, menyalin, atau mengubah. Larangannya bisa dilepas kalau dokumennya memang milikmu." },
  terbuka: { title: "PDF ini tidak dikunci", body: "Tidak ada sandi atau larangan di dalamnya, jadi tidak ada yang perlu dibuka." },
};

export default function UnlockScreen({ files, job, start, cancel }: ScreenProps) {
  const { file } = files[0];
  const [opened, setOpened] = useState<{ bytes: Uint8Array; state: State } | null>(null);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let current = true;
    void file
      .arrayBuffer()
      .then(async (buffer) => {
        const bytes = new Uint8Array(buffer);
        return { bytes, state: await stateOf(bytes) };
      })
      .then((next) => current && setOpened(next));
    return () => {
      current = false;
    };
  }, [file]);

  if (!opened) return <Opening opening errors={[]} empty />;
  const { bytes, state } = opened;
  if (state === "rusak") return <InlineAlert>{`"${file.name}" bukan PDF, atau rusak.`}</InlineAlert>;
  const locked = state === "sandi";

  const unlock = () =>
    start(async ({ signal }) => {
      const free = await runJob("unlock", { bytes, password: locked ? password : "" }, { signal });
      const doc = await openPdfjs(free.slice());
      const pages = doc.numPages;
      void doc.loadingTask.destroy();
      return { files: [{ name: baseName(file.name).replace(/ - terkunci$/, ""), bytes: free, pages }], note: `Bisa dibuka tanpa sandi · ${pages} halaman` };
    });

  const Icon = locked ? Lock : LockOpen;
  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={state === "terbuka" ? "Tidak ada yang perlu dibuka." : locked && !password ? "Ketik sandinya dulu." : null}
      summary="Salinannya tidak lagi terkunci. File aslimu tidak berubah."
      action={state === "larangan" ? "Lepas larangan" : "Buka kunci"}
      onAction={unlock}
      options={
        locked ? (
          <PasswordField
            label="Sandi PDF ini"
            value={password}
            onChange={setPassword}
            visible={visible}
            onVisible={setVisible}
            onEnter={password ? unlock : undefined}
            hint="Sandinya hanya dipakai di perangkat ini. Kalau lupa, wert tidak bisa menebaknya."
          />
        ) : undefined
      }
    >
      <div className="rounded-2xl border border-border bg-surface p-6">
        <span className="grid size-12 place-items-center rounded-2xl bg-surface-muted text-foreground">
          <Icon className="size-6" aria-hidden />
        </span>
        <h2 className="mt-4 font-display text-lg font-bold">{TEXT[state].title}</h2>
        <p className="mt-1 max-w-[34rem] text-sm text-muted-foreground">{TEXT[state].body}</p>
        <p className="mt-4 flex min-w-0 items-center gap-2 text-sm">
          <FileText className="size-4 shrink-0 text-ft-pdf-text" aria-hidden />
          <span className="truncate font-medium">{file.name}</span>
          <span className="shrink-0 text-muted-foreground tabular">{formatBytes(file.size)}</span>
        </p>
      </div>
    </Workbench>
  );
}
