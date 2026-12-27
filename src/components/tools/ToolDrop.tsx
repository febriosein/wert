"use client";

import { useRef, useState, type DragEvent } from "react";
import { FileUp, FolderOpen, Plus } from "lucide-react";
import { SheetFan } from "@/components/Dropzone";
import { Button } from "@/components/ui/button";
import type { FileKindKey } from "@/lib/file-types";
import type { PickedFile } from "@/lib/tools/source";
import { cn } from "@/lib/utils";
import { MyFilesDialog } from "./MyFilesDialog";

interface ToolDropProps {
  accept: string;
  kinds: FileKindKey[];
  multiple: boolean;
  /** "PDF", "foto"… used in the texts. */
  what: string;
  onPick: (files: PickedFile[]) => void;
  /** The small version, for adding more files to a list. */
  compact?: boolean;
  className?: string;
}

/** Where files come in: from this device, dragged, or from the user's own wert page. */
export function ToolDrop({ accept, kinds, multiple, what, onPick, compact, className }: ToolDropProps) {
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const [browsing, setBrowsing] = useState(false);

  const take = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length) onPick((multiple ? files : files.slice(0, 1)).map((file) => ({ file })));
  };
  const drag = {
    onDragEnter: (e: DragEvent) => {
      e.preventDefault();
      depth.current += 1;
      setOver(true);
    },
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDragLeave: () => {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setOver(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      take(e.dataTransfer.files);
    },
  };

  return (
    <div
      {...drag}
      className={cn(
        "border-2 border-dashed transition-colors duration-150",
        over ? "border-ring bg-brand-subtle" : "border-border-strong/35 bg-surface",
        compact ? "flex flex-wrap items-center gap-2 rounded-xl p-2.5" : "flex flex-col items-center rounded-2xl px-5 py-12 text-center sm:py-16",
        className
      )}
    >
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
      {!compact && (
        <>
          <SheetFan open={over} />
          <p className="mt-5 font-display text-lg font-bold">{over ? "Lepaskan di sini" : `Tarik ${what} ke sini`}</p>
          <p className="mt-1 text-sm text-muted-foreground">atau pilih dari perangkat ini{multiple ? ", boleh beberapa sekaligus" : ""}</p>
        </>
      )}
      <div className={cn("flex flex-wrap gap-2", !compact && "mt-5 justify-center")}>
        <Button variant={compact ? "secondary" : "primary"} size={compact ? "sm" : "lg"} icon={compact ? <Plus /> : <FileUp />} onClick={() => input.current?.click()}>
          {compact ? `Tambah ${what}` : `Pilih ${what}`}
        </Button>
        <Button size={compact ? "sm" : "lg"} icon={<FolderOpen />} onClick={() => setBrowsing(true)}>
          Dari halamanku
        </Button>
      </div>
      {browsing && (
        <MyFilesDialog
          kinds={kinds}
          multiple={multiple}
          onClose={() => setBrowsing(false)}
          onPick={(files) => {
            setBrowsing(false);
            onPick(files);
          }}
        />
      )}
    </div>
  );
}
