import type { CompressOptions, CompressResult, PageImage } from "./ops/compress";
import type { MergeItem, MergeOptions, PageChoice } from "./ops/document";
import type { FoundImages } from "./ops/extract";
import type { PhotoInput, PhotoOptions } from "./ops/images";
import type { NumberOptions } from "./ops/numbers";
import type { OverlayOptions } from "./ops/overlay";
import type { LockOptions } from "./ops/secure";
import type { OutFile, SplitRule } from "./ops/split";
import type { WatermarkOptions } from "./ops/watermark";

/** Work the tools hand to the background worker: what goes in and what comes out. */
export interface Jobs {
  arrange: { input: { bytes: Uint8Array; choices: PageChoice[] }; output: Uint8Array };
  merge: { input: { sources: Uint8Array[]; items: MergeItem[]; options: MergeOptions }; output: Uint8Array };
  split: { input: { bytes: Uint8Array; rule: SplitRule; baseName: string }; output: OutFile[] };
  number: { input: { bytes: Uint8Array; options: NumberOptions }; output: Uint8Array };
  /** Any photo a browser or libheif can read, as a JPEG or PNG. */
  readPhoto: { input: { bytes: Uint8Array; name: string }; output: PhotoInput };
  photos: { input: { photos: PhotoInput[]; options: PhotoOptions; compact: boolean; baseName: string }; output: OutFile[] };
  compress: { input: { bytes: Uint8Array; options: CompressOptions }; output: CompressResult };
  fromImages: { input: { pages: PageImage[] }; output: Uint8Array };
  overlay: { input: { base: Uint8Array; other: Uint8Array; options: OverlayOptions }; output: Uint8Array };
  watermark: { input: { bytes: Uint8Array; options: WatermarkOptions }; output: Uint8Array };
  /** A picture to stamp on pages: upright, not larger than needed, transparency kept. */
  readMark: { input: { bytes: Uint8Array; name: string }; output: PhotoInput & { width: number; height: number } };
  findImages: { input: { bytes: Uint8Array }; output: FoundImages };
  lock: { input: { bytes: Uint8Array; options: LockOptions }; output: Uint8Array };
  unlock: { input: { bytes: Uint8Array; password: string }; output: Uint8Array };
  web: { input: { bytes: Uint8Array }; output: Uint8Array };
}

export type JobName = keyof Jobs;

export interface JobRequest<K extends JobName = JobName> {
  job: K;
  input: Jobs[K]["input"];
}

export type JobReply<K extends JobName = JobName> =
  | { type: "progress"; fraction: number }
  | { type: "done"; output: Jobs[K]["output"] }
  | { type: "error"; message: string; code: string };
