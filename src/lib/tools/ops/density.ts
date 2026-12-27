/**
 * Writes the intended print size into an image file: browsers always save 96 dots per inch (or
 * nothing), so a page drawn at 300 would come out three times too large when printed.
 */
export function withDensity(bytes: Uint8Array, dpi: number): Uint8Array {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return jpegDensity(bytes, dpi);
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return pngDensity(bytes, dpi);
  return bytes;
}

function jpegDensity(b: Uint8Array, dpi: number): Uint8Array {
  // Kept in the JFIF header, right at the start of the file; some programs leave it out
  const has = b[2] === 0xff && b[3] === 0xe0 && String.fromCharCode(...b.subarray(6, 10)) === "JFIF";
  const header = [0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 2, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0];
  const rest = b.subarray(has ? 4 + ((b[4] << 8) | b[5]) : 2);
  const out = new Uint8Array(header.length + rest.length);
  out.set(header);
  out.set(rest, header.length);
  return out;
}

function pngDensity(b: Uint8Array, dpi: number): Uint8Array {
  const header = 8 + 25; // signature and IHDR
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  const perMetre = Math.round(dpi / 0.0254);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // pHYs
  view.setUint32(8, perMetre);
  view.setUint32(12, perMetre);
  chunk[16] = 1;
  view.setUint32(17, crc(chunk.subarray(4, 17)));
  // Leave out one that is there already
  const next = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const skip = String.fromCharCode(...b.subarray(header + 4, header + 8)) === "pHYs" ? next.getUint32(header) + 12 : 0;
  const out = new Uint8Array(b.length + chunk.length - skip);
  out.set(b.subarray(0, header));
  out.set(chunk, header);
  out.set(b.subarray(header + skip), header + chunk.length);
  return out;
}

function crc(b: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of b) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}
