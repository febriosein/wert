import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";

interface RouteProps {
  params: Promise<{ id: string }>;
}

const NO_STORE = "private, no-cache, no-store, must-revalidate, max-age=0";

const RAW_TYPES: Record<string, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
};

/**
 * Content-Disposition that never throws: header values must be Latin-1, so a name such as
 * "Laporan – Bab 2.pdf" or one with an emoji used to make the whole route fail with a 500.
 * The plain filename gets a safe ASCII copy; filename* carries the real UTF-8 name.
 */
function inlineDisposition(name: string) {
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

/**
 * GET /api/files/[id]/preview: same-origin preview data for the file page.
 * - PDF: the original bytes (with HTTP Range support), drawn in the page by pdf.js.
 * - JPG/PNG/WebP: the image. HEIC/HEIF (iPhone photos): converted to JPEG, since only Safari
 *   can show HEIC.
 * - Word: styled HTML (mammoth).
 * - Excel, PowerPoint and anything else: the original bytes; the page renders them itself.
 */
export async function GET(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const { id } = await params;

    const { data: file, error } = await supabaseAdmin
      .from("files")
      .select("*")
      .eq("id", id)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (error || !file) {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
    }

    if (file.expires_at && new Date(file.expires_at) <= new Date()) {
      return NextResponse.json({ error: "File telah kedaluwarsa." }, { status: 410 });
    }

    if (!file.storage_key || String(file.storage_key).startsWith("link:")) {
      return NextResponse.json({ error: "Item ini tautan, bukan file." }, { status: 400 });
    }

    const ext = String(file.ext || "").toLowerCase().replace(/^\./, "");

    const { data: fileBlob, error: downloadError } = await supabaseAdmin.storage
      .from("uploads")
      .download(file.storage_key);

    if (downloadError || !fileBlob) {
      return NextResponse.json({ error: "Gagal mengambil file dari penyimpanan." }, { status: 502 });
    }

    const buffer = Buffer.from(await fileBlob.arrayBuffer());
    const headers = new Headers();
    headers.set("Cache-Control", NO_STORE);
    headers.set("Content-Disposition", inlineDisposition(file.display_name || `file.${ext}`));

    // 1. PDF, with Range support (the browser's own viewer and "Tab baru" use it)
    if (ext === "pdf") {
      const totalSize = buffer.length;
      headers.set("Content-Type", "application/pdf");
      headers.set("Accept-Ranges", "bytes");

      const match = req.headers.get("range")?.match(/bytes=(\d+)-(\d*)/);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = Math.min(match[2] ? parseInt(match[2], 10) : totalSize - 1, totalSize - 1);
        if (start > end || start >= totalSize) {
          headers.set("Content-Range", `bytes */${totalSize}`);
          return new NextResponse(null, { status: 416, headers });
        }
        const chunk = buffer.subarray(start, end + 1);
        headers.set("Content-Range", `bytes ${start}-${end}/${totalSize}`);
        headers.set("Content-Length", String(chunk.length));
        return new NextResponse(chunk, { status: 206, headers });
      }

      headers.set("Content-Length", String(totalSize));
      return new NextResponse(buffer, { status: 200, headers });
    }

    // 2. Images the browser can show directly
    if (["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) {
      headers.set("Content-Type", file.mime || (ext === "png" ? "image/png" : "image/jpeg"));
      headers.set("Content-Length", String(buffer.length));
      return new NextResponse(buffer, { status: 200, headers });
    }

    // 3. HEIC/HEIF photos: convert to JPEG so every browser can show and print them
    if (ext === "heic" || ext === "heif") {
      const convert = (await import("heic-convert")).default;
      const converted = await convert({ buffer, format: "JPEG", quality: 0.88 });
      // A fresh Uint8Array copy is always a valid response body, whatever convert() returned.
      const jpeg = new Uint8Array(Buffer.isBuffer(converted) ? converted : new Uint8Array(converted));
      headers.set("Content-Type", "image/jpeg");
      headers.set("Content-Length", String(jpeg.length));
      headers.set("Content-Disposition", inlineDisposition(`${(file.display_name || "foto").replace(/\.[^.]+$/, "")}.jpg`));
      return new NextResponse(jpeg, { status: 200, headers });
    }

    // 4. Word: styled HTML, A4-like page
    if (ext === "docx") {
      const mammoth = (await import("mammoth")).default;
      const { value: htmlContent } = await mammoth.convertToHtml({ buffer });
      const title = String(file.display_name || "Dokumen").replace(/[<>&"]/g, "");

      const styledHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    @page { size: A4; margin: 20mm; }
    body {
      font-family: Calibri, 'Segoe UI', Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #111;
      background: #eef1ef;
      margin: 0;
      padding: 24px 12px;
      display: flex;
      justify-content: center;
    }
    .document-page {
      background: #fff;
      width: 210mm;
      max-width: 100%;
      min-height: 297mm;
      padding: 20mm;
      box-sizing: border-box;
      box-shadow: 0 4px 12px rgba(0,0,0,0.08);
      border-radius: 4px;
      overflow-wrap: anywhere;
    }
    @media (max-width: 640px) { .document-page { padding: 8mm; min-height: 0; } }
    img { max-width: 100%; height: auto; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    td, th { border: 1px solid #cbd5e1; padding: 6px 10px; }
    h1, h2, h3 { color: #0f172a; margin-top: 1.2em; margin-bottom: 0.5em; }
    @media print {
      body { background: transparent; padding: 0; display: block; }
      .document-page { box-shadow: none; border-radius: 0; width: auto; min-height: 0; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="document-page">
    ${htmlContent}
  </div>
</body>
</html>`;

      headers.set("Content-Type", "text/html; charset=utf-8");
      return new NextResponse(styledHtml, { status: 200, headers });
    }

    // 5. Excel, PowerPoint, ZIP and the rest: original bytes, rendered by the page
    headers.set("Content-Type", RAW_TYPES[ext] || file.mime || "application/octet-stream");
    headers.set("Content-Length", String(buffer.length));
    return new NextResponse(buffer, { status: 200, headers });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal memuat pratinjau" },
      { status: 500 }
    );
  }
}
