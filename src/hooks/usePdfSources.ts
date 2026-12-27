"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ToolError } from "@/lib/tools/ops/errors";
import { loadPdfSource, type PdfSource, type PickedFile } from "@/lib/tools/source";

export interface OpenError {
  message: string;
  /** The file itself when a password keeps it closed, to take along to the unlock tool. */
  locked?: PickedFile;
}

/** Opens picked files as PDFs, in order. Files that can't be opened are reported, not added. */
export function usePdfSources(initial: PickedFile[]) {
  const [sources, setSources] = useState<PdfSource[]>([]);
  const [opening, setOpening] = useState(initial.length);
  const [errors, setErrors] = useState<OpenError[]>([]);
  const opened = useRef<PdfSource[]>([]);
  const started = useRef(false);

  const add = useCallback(async (files: PickedFile[]) => {
    setErrors([]);
    setOpening((n) => n + files.length);
    for (const file of files) {
      try {
        const source = await loadPdfSource(file);
        opened.current.push(source);
        setSources((prev) => [...prev, source]);
      } catch (err) {
        if (!(err instanceof ToolError)) console.error(err);
        const known = err instanceof ToolError;
        setErrors((prev) => [...prev, { message: known ? err.message : `"${file.file.name}" tidak bisa dibuka.`, locked: known && err.code === "locked" ? file : undefined }]);
      } finally {
        setOpening((n) => n - 1);
      }
    }
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // The count already includes these: add() counts them again, so take them off first
    void Promise.resolve().then(() => {
      setOpening((n) => n - initial.length);
      return add(initial);
    });
  }, [add, initial]);

  // Free the documents when really leaving; development mounts everything twice in a row
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    const list = opened.current;
    return () => {
      alive.current = false;
      window.setTimeout(() => {
        if (!alive.current) list.forEach((source) => void source.doc.loadingTask.destroy());
      }, 1000);
    };
  }, []);

  const remove = useCallback((id: string) => setSources((prev) => prev.filter((s) => s.id !== id)), []);

  return { sources, opening: opening > 0, errors, add, remove };
}
