"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/ui/field";
import type { JobState } from "@/hooks/useToolJob";
import { handOver, type PickedFile } from "@/lib/tools/source";
import { cn } from "@/lib/utils";

interface WorkbenchProps {
  /** The document itself: pages, photos, a preview. */
  children: ReactNode;
  options?: ReactNode;
  /** On a phone, show the options above the document: for tools where they come first. */
  optionsFirst?: boolean;
  /** One line about what will come out. */
  summary?: ReactNode;
  action: string;
  onAction: () => void;
  /** Why the action can't run yet, shown instead of the summary. */
  blocked?: string | null;
  job: JobState;
  onCancel: () => void;
}

/**
 * Shared layout of every tool: the document on the left, options and the one action on the right.
 * On a phone everything is one column and only the action stays in view, at the bottom.
 */
export function Workbench({ children, options, optionsFirst, summary, action, onAction, blocked, job, onCancel }: WorkbenchProps) {
  const working = job.status === "working";
  const percent = working && job.fraction !== null ? Math.round(job.fraction * 100) : null;
  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-6">
      <div className={cn("min-w-0", optionsFirst && "max-lg:order-2")} inert={working}>
        {children}
      </div>
      <aside className="max-lg:contents lg:sticky lg:top-20 lg:rounded-2xl lg:border lg:border-border lg:bg-surface lg:shadow-sm">
        {options && (
          <div
            className={cn(
              "space-y-5 p-4 max-lg:rounded-2xl max-lg:border max-lg:border-border max-lg:bg-surface lg:max-h-[calc(100vh-15rem)] lg:overflow-y-auto",
              optionsFirst ? "max-lg:order-1" : "max-lg:order-3"
            )}
            inert={working}
          >
            {options}
          </div>
        )}
        <div
          className={cn(
            "p-4 max-lg:sticky max-lg:bottom-3 max-lg:z-20 max-lg:order-4 max-lg:rounded-2xl max-lg:border max-lg:border-border max-lg:bg-surface max-lg:shadow-lg",
            options && "lg:border-t lg:border-border"
          )}
        >
          {job.status === "error" && (
            <InlineAlert className="mb-3">
              {job.message}
              {job.locked && <UnlockLink />}
            </InlineAlert>
          )}
          {working ? (
            <div role="status" aria-label="Sedang diproses">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Memproses…</span>
                {percent !== null && <span className="tabular text-muted-foreground">{percent}%</span>}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-sunken">
                <div
                  className={percent === null ? "h-full w-1/3 animate-pulse rounded-full bg-primary" : "h-full rounded-full bg-primary transition-[width] duration-200"}
                  style={percent === null ? undefined : { width: `${Math.max(4, percent)}%` }}
                />
              </div>
              <Button size="sm" className="mt-3 w-full" icon={<X />} onClick={onCancel}>
                Batalkan
              </Button>
            </div>
          ) : (
            <>
              {(blocked || summary) && <p className="mb-3 text-sm text-muted-foreground">{blocked || summary}</p>}
              <Button variant="primary" size="lg" className="w-full" disabled={!!blocked} onClick={onAction}>
                {action}
              </Button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/** To the unlock tool, taking the locked file along when it is known. */
export function UnlockLink({ file }: { file?: PickedFile }) {
  return (
    <>
      {" "}
      <Link
        href={`/alat/buka-kunci-pdf${file ? "?lanjut=1" : ""}`}
        onClick={() => file && handOver([file])}
        className="font-semibold underline underline-offset-2"
      >
        Buka kuncinya
      </Link>
    </>
  );
}
