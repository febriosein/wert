"use client";

import { useEffect, useState } from "react";
import { FolderOpen, Loader2 } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InlineAlert } from "@/components/ui/field";
import { fileTypeInfo, isLinkItem, kindOf, type FileItem, type FileKindKey } from "@/lib/file-types";
import { ToolError } from "@/lib/tools/ops/errors";
import { fetchMyFile, type PickedFile } from "@/lib/tools/source";
import { cn, formatBytes } from "@/lib/utils";

interface MyFilesDialogProps {
  kinds: FileKindKey[];
  multiple: boolean;
  onClose: () => void;
  onPick: (files: PickedFile[]) => void;
}

type State = { status: "loading" } | { status: "signed-out" } | { status: "failed" } | { status: "ready"; username: string; files: FileItem[] };

/** Picks files from the user's own wert page. */
export function MyFilesDialog({ kinds, multiple, onClose, onPick }: MyFilesDialogProps) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [picked, setPicked] = useState<string[]>([]);
  const [taking, setTaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    void (async () => {
      try {
        const res = await fetch("/api/files");
        if (stopped) return;
        if (res.status === 401) return setState({ status: "signed-out" });
        if (!res.ok) return setState({ status: "failed" });
        const data = await res.json();
        const files = (data.files as FileItem[]).filter((f) => !isLinkItem(f) && kinds.includes(kindOf(f)));
        if (!stopped) setState({ status: "ready", username: data.username, files });
      } catch {
        if (!stopped) setState({ status: "failed" });
      }
    })();
    return () => {
      stopped = true;
    };
  }, [kinds]);

  const take = async (ids: string[]) => {
    if (state.status !== "ready") return;
    setTaking(true);
    setError(null);
    try {
      const files: PickedFile[] = [];
      for (const id of ids) {
        const item = state.files.find((f) => f.id === id)!;
        files.push({ file: await fetchMyFile(id, item.display_name), origin: { id, name: item.display_name } });
      }
      onPick(files);
    } catch (err) {
      setError(err instanceof ToolError ? err.message : "File tidak bisa diambil. Periksa koneksi lalu coba lagi.");
      setTaking(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!taking}
      title="Ambil dari halamanmu"
      description={state.status === "ready" ? `File di wert.web.id/${state.username}` : undefined}
      icon={<FolderOpen />}
      footer={
        state.status === "ready" && multiple && state.files.length > 0 ? (
          <Button variant="primary" disabled={picked.length === 0} loading={taking} onClick={() => take(picked)}>
            {picked.length ? `Pakai ${picked.length} file` : "Pilih file"}
          </Button>
        ) : undefined
      }
    >
      {state.status === "loading" && (
        <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Memuat daftar file
        </p>
      )}
      {state.status === "signed-out" && (
        <div className="space-y-4 py-2 text-sm">
          <p className="text-muted-foreground">Kamu belum masuk ke halamanmu di browser ini.</p>
          <ButtonLink href="/" external variant="primary">
            Buka halamanku di tab baru
          </ButtonLink>
          <p className="text-muted-foreground">Setelah masuk, kembali ke tab ini dan coba lagi.</p>
        </div>
      )}
      {state.status === "failed" && <InlineAlert>Daftar file tidak bisa dimuat. Periksa koneksi lalu coba lagi.</InlineAlert>}
      {state.status === "ready" &&
        (state.files.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">Belum ada file yang cocok untuk alat ini di halamanmu.</p>
        ) : (
          <ul className="space-y-1.5">
            {state.files.map((f) => {
              const type = fileTypeInfo(f);
              const on = picked.includes(f.id);
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    disabled={taking}
                    aria-pressed={multiple ? on : undefined}
                    onClick={() => (multiple ? setPicked((prev) => (on ? prev.filter((id) => id !== f.id) : [...prev, f.id])) : void take([f.id]))}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60",
                      on ? "border-ring bg-brand-subtle" : "border-border hover:bg-surface-muted"
                    )}
                  >
                    <span className={cn("rounded-sm px-1.5 py-0.5 text-xs font-bold", type.subtle, type.text)}>{type.label}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.display_name}</span>
                    <span className="shrink-0 text-[13px] text-muted-foreground tabular">{formatBytes(f.size_bytes)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
      {error && <InlineAlert className="mt-3">{error}</InlineAlert>}
    </Dialog>
  );
}
