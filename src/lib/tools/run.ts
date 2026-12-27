import { ToolError, type Progress, type ToolErrorCode } from "./ops/errors";
import type { JobName, JobReply, JobRequest, Jobs } from "./jobs";

/**
 * Runs a job in a background worker. Every job gets its own worker: stopping it ends the work at
 * once, and its memory is freed when it is done, which matters on small computers.
 */
export function runJob<K extends JobName>(
  job: K,
  input: Jobs[K]["input"],
  { onProgress, signal }: { onProgress?: Progress; signal?: AbortSignal } = {}
): Promise<Jobs[K]["output"]> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("aborted", "AbortError"));
    const worker = new Worker(new URL("../../workers/tools.worker.ts", import.meta.url), { type: "module" });
    const stop = () => {
      worker.terminate();
      signal?.removeEventListener("abort", onAbort);
    };
    const onAbort = () => {
      stop();
      reject(new DOMException("aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort);
    worker.onmessage = (event: MessageEvent<JobReply<K>>) => {
      const message = event.data;
      if (message.type === "progress") return onProgress?.(message.fraction);
      stop();
      if (message.type === "done") resolve(message.output);
      else reject(new ToolError(message.message, message.code as ToolErrorCode));
    };
    worker.onerror = () => {
      stop();
      reject(new ToolError("Prosesnya berhenti di tengah jalan. Muat ulang halaman lalu coba lagi. Kalau filenya besar, coba pisahkan dulu.", "broken"));
    };
    worker.postMessage({ job, input } satisfies JobRequest<K>);
  });
}
