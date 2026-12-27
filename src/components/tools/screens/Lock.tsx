"use client";

import { useState } from "react";
import { InlineAlert } from "@/components/ui/field";
import { usePdfSources } from "@/hooks/usePdfSources";
import { runJob } from "@/lib/tools/run";
import type { PdfSource } from "@/lib/tools/source";
import { PageThumb } from "../PageThumb";
import { Workbench } from "../Workbench";
import { PasswordField, ToggleRow } from "../controls";
import { FileLine, Opening } from "./shared";
import type { ScreenProps } from "./types";

export default function LockScreen(props: ScreenProps) {
  const { sources, opening, errors } = usePdfSources(props.files);
  if (!sources[0]) return <Opening opening={opening} errors={errors} empty />;
  return <Lock {...props} source={sources[0]} />;
}

function Lock({ source, job, start, cancel }: ScreenProps & { source: PdfSource }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [visible, setVisible] = useState(false);
  const [print, setPrint] = useState(true);
  const [copy, setCopy] = useState(true);
  const [modify, setModify] = useState(true);
  const differs = !visible && again !== "" && !password.startsWith(again);
  const blocked = !password ? "Isi sandinya dulu." : !visible && again !== password ? "Ketik sandinya sekali lagi." : null;

  const lock = () =>
    start(async ({ signal }) => {
      const bytes = await runJob("lock", { bytes: source.bytes, options: { password, print, copy, modify } }, { signal });
      return {
        files: [{ name: `${source.name} - terkunci`, bytes, pages: source.pageCount }],
        note: "Hanya terbuka dengan sandi yang tadi kamu buat.",
        warning: "Catat sandinya sekarang. wert tidak menyimpannya, jadi kalau lupa, file ini tidak bisa dibuka lagi.",
        locked: true,
      };
    });

  return (
    <Workbench
      job={job}
      onCancel={cancel}
      blocked={blocked}
      summary="Dikunci dengan AES-256. Aplikasi PDF yang sangat lama mungkin tidak bisa membukanya."
      action="Kunci PDF"
      onAction={lock}
      optionsFirst
      options={
        <>
          <PasswordField
            label="Sandi untuk membuka"
            value={password}
            onChange={setPassword}
            visible={visible}
            onVisible={setVisible}
            hint={password && password.length < 8 ? "Sandi pendek mudah ditebak. Pakai minimal 8 huruf." : "Makin panjang makin aman. Huruf besar dan kecil dibedakan."}
          />
          {!visible && <PasswordField label="Ulangi sandi" value={again} onChange={setAgain} error={differs ? "Belum sama dengan sandi di atas." : null} onEnter={blocked ? undefined : lock} />}
          <div className="space-y-4 border-t border-border pt-5">
            <ToggleRow label="Boleh dicetak" checked={print} onChange={setPrint} />
            <ToggleRow label="Boleh disalin teksnya" checked={copy} onChange={setCopy} />
            <ToggleRow label="Boleh diubah" checked={modify} onChange={setModify} />
            {!(print && copy && modify) && (
              <InlineAlert tone="info">Larangan ini diikuti kebanyakan aplikasi PDF, tapi orang yang tahu sandinya tetap bisa melepasnya.</InlineAlert>
            )}
          </div>
        </>
      }
    >
      <FileLine source={source} />
      <PageThumb source={source} page={0} detail={760} className="mx-auto max-w-[30rem]" />
    </Workbench>
  );
}
