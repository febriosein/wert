"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ToolError, type Progress } from "@/lib/tools/ops/errors";
import type { OutFile } from "@/lib/tools/ops/split";
import type { Origin } from "@/lib/tools/source";

export interface JobResult {
  files: OutFile[];
  /** Said above the result, e.g. how much smaller the file is. */
  note?: string;
  /** The tool did its work but there is something the user should know. */
  warning?: string;
  /** The result needs a password: it can't be printed from here or go on to another tool. */
  locked?: boolean;
  /** The user's own file this is a new version of. Null: of none, whatever file the tool was opened with. */
  origin?: Origin | null;
}

export type JobState =
  | { status: "idle" }
  | { status: "working"; fraction: number | null }
  | { status: "error"; message: string; locked: boolean }
  | { status: "done"; result: JobResult };

export type JobWork = (tools: { progress: Progress; signal: AbortSignal }) => Promise<JobResult>;

/** One piece of work at a time, with progress, cancelling and readable errors. */
export function useToolJob() {
  const [state, setState] = useState<JobState>({ status: "idle" });
  const running = useRef<AbortController | null>(null);

  useEffect(() => () => running.current?.abort(), []);

  const start = useCallback(async (work: JobWork) => {
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setState({ status: "working", fraction: null });
    try {
      const result = await work({
        signal: controller.signal,
        progress: (fraction) => {
          if (!controller.signal.aborted) setState({ status: "working", fraction });
        },
      });
      if (!controller.signal.aborted) setState({ status: "done", result });
    } catch (err) {
      if (controller.signal.aborted) return;
      if (!(err instanceof ToolError)) console.error(err);
      setState({
        status: "error",
        message: err instanceof ToolError ? err.message : "Ada yang tidak beres saat memproses file. Coba lagi.",
        locked: err instanceof ToolError && err.code === "locked",
      });
    }
  }, []);

  const reset = useCallback(() => {
    running.current?.abort();
    setState({ status: "idle" });
  }, []);

  return { state, start, reset };
}
