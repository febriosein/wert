"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Dropzone, UploadQueue } from "@/components/Dropzone";
import { useUploader } from "@/hooks/useUploader";
import { fileTypeInfo, type FileItem } from "@/lib/file-types";
import { cn, formatBytes } from "@/lib/utils";

export function DeleteDialog({
  files,
  open,
  onClose,
  onConfirm,
}: {
  files: FileItem[];
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}) {
  const [loading, setLoading] = useState(false);
  const single = files.length === 1 ? files[0] : null;
  const type = single ? fileTypeInfo(single) : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      role="alertdialog"
      size="sm"
      dismissible={!loading}
      title={single ? "Hapus item ini?" : `Hapus ${files.length} item?`}
      description="Item yang dihapus langsung hilang dari halamanmu dan tidak bisa dikembalikan."
      footer={
        <>
          <Button variant="ghost" size="lg" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button
            variant="danger"
            size="lg"
            loading={loading}
            icon={<Trash2 />}
            onClick={async () => {
              setLoading(true);
              try {
                await onConfirm();
              } finally {
                setLoading(false);
              }
            }}
          >
            Hapus
          </Button>
        </>
      }
    >
      {single && type ? (
        <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted p-3">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", type.subtle, type.text)}>
            <type.Icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{single.display_name}</p>
            <p className="text-xs text-muted-foreground tabular">
              {type.label}
              {type.key !== "link" && ` · ${formatBytes(single.size_bytes)}`}
            </p>
          </div>
        </div>
      ) : (
        <ul className="max-h-40 space-y-1 overflow-auto rounded-lg border border-border bg-surface-muted p-3 text-sm">
          {files.map((f) => (
            <li key={f.id} className="truncate">
              {f.display_name}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}

export function ReplaceDialog({
  file,
  onClose,
  onDone,
}: {
  file: FileItem | null;
  onClose: () => void;
  onDone: () => void;
}) {
  return (
    <Dialog
      open={Boolean(file)}
      onClose={onClose}
      size="md"
      title="Ganti dengan versi baru"
      description={
        file ? (
          <>
            Isi <strong className="font-semibold text-foreground">{file.display_name}</strong> akan diganti. Hitung mundur 24 jam
            dimulai lagi dari awal.
          </>
        ) : null
      }
    >
      {file && <ReplaceBody key={file.id} fileId={file.id} onDone={onDone} />}
    </Dialog>
  );
}

function ReplaceBody({ fileId, onDone }: { fileId: string; onDone: () => void }) {
  const uploader = useUploader({ replaceFileId: fileId, onUploaded: onDone });
  return (
    <div className="flex flex-col gap-3">
      <Dropzone
        onFiles={(f) => uploader.add(f.slice(0, 1))}
        multiple={false}
        camera={false}
        title="Pilih file pengganti"
        disabled={uploader.busy}
      />
      <UploadQueue items={uploader.items} onCancel={uploader.cancel} onRetry={uploader.retry} />
    </div>
  );
}
