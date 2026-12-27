import type { JobWork, useToolJob } from "@/hooks/useToolJob";
import type { PickedFile } from "@/lib/tools/source";

export interface ScreenProps {
  toolId: string;
  files: PickedFile[];
  job: ReturnType<typeof useToolJob>["state"];
  start: (work: JobWork) => void;
  cancel: () => void;
}
