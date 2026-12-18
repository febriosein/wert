declare module "heic-convert" {
  interface ConvertOptions {
    buffer: Buffer | ArrayBuffer | Uint8Array;
    format: "JPEG" | "PNG";
    /** JPEG quality, 0–1. */
    quality?: number;
  }
  export default function convert(options: ConvertOptions): Promise<ArrayBuffer | Buffer>;
}
