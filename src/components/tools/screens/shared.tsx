import type { ReactNode } from "react";
import { FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/field";
import type { OpenError } from "@/hooks/usePdfSources";
import type { PdfSource } from "@/lib/tools/source";
import { formatBytes } from "@/lib/utils";
import { UnlockLink } from "../Workbench";

/** What to show while a file opens, or when it couldn't be opened. */
export function Opening({ opening, errors, empty }: { opening: boolean; errors: OpenError[]; empty: boolean }) {
  return (
    <>
      {errors.map((e, i) => (
        <InlineAlert key={i} className="mb-4">
          {e.message}
          {e.locked && <UnlockLink file={e.locked} />}
        </InlineAlert>
      ))}
      {opening && (
        <p role="status" className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Membuka file…
        </p>
      )}
      {!opening && empty && errors.length === 0 && <p className="text-sm text-muted-foreground">Belum ada file.</p>}
    </>
  );
}

export function FileLine({ source, children }: { source: PdfSource; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="flex min-w-0 items-center gap-2 text-sm">
        <FileText className="size-4 shrink-0 text-ft-pdf-text" aria-hidden />
        <span className="truncate font-medium">{source.name}.pdf</span>
        <span className="shrink-0 text-muted-foreground tabular">
          {source.pageCount} hal · {formatBytes(source.size)}
        </span>
      </span>
      {children && <span className="ml-auto flex flex-wrap gap-1.5">{children}</span>}
    </div>
  );
}

export function QuickButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Button size="sm" onClick={onClick}>
      {children}
    </Button>
  );
}

/** Soft colours that tell groups or files apart, repeated when there are more. */
export const GROUP_COLORS = ["bg-ft-doc-subtle", "bg-ft-sheet-subtle", "bg-ft-slide-subtle", "bg-ft-image-subtle", "bg-ft-pdf-subtle", "bg-ft-link-subtle"];
