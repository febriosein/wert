import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { contentDisposition } from "@/lib/utils";

interface RouteProps {
  params: Promise<{ id: string }>;
}

const NO_STORE = "private, no-cache, no-store, must-revalidate, max-age=0";

const RAW_TYPES: Record<string, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
};

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);
const STORAGE_ERROR = "Gagal mengambil file dari penyimpanan.";

const inlineDisposition = (name: string) => contentDisposition("inline", name);

/**
 * Passes a stored file through without holding it in memory. Streaming matters on Vercel: a
 * function's response is limited to 4.5 MB unless it is streamed. Range requests (the browser's
 * own PDF viewer) are answered by the storage itself.
 */
async function streamStored(storageKey: string, range: string | null, headers: Headers) {
  const { data: signed, error } = await supabaseAdmin.storage.from("uploads").createSignedUrl(storageKey, 60);
  if (error || !signed?.signedUrl) return NextResponse.json({ error: STORAGE_ERROR }, { status: 502 });

  // identity: a compressed answer would no longer match the Content-Length and Range passed on
  const stored = await fetch(signed.signedUrl, {
    headers: { "Accept-Encoding": "identity", ...(range ? { Range: range } : {}) },
    cache: "no-store",
  });
  if (!stored.ok && stored.status !== 416) return NextResponse.json({ error: STORAGE_ERROR }, { status: 502 });

  headers.set("Accept-Ranges", "bytes");
  for (const name of ["content-length", "content-range"]) {
    const value = stored.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new NextResponse(stored.body, { status: stored.status, headers });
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

    const headers = new Headers();
    headers.set("Cache-Control", NO_STORE);
    headers.set("Content-Disposition", inlineDisposition(file.display_name || `file.${ext}`));

    // 1. Files the page or browser reads as they are (PDF, common images, Excel, PowerPoint, ZIP)
    if (!["heic", "heif", "docx"].includes(ext)) {
      const imageType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
      const type = ext === "pdf" ? "application/pdf" : IMAGE_EXTS.has(ext) ? imageType : RAW_TYPES[ext] || file.mime;
      headers.set("Content-Type", type || "application/octet-stream");
      return await streamStored(file.storage_key, req.headers.get("range"), headers);
    }

    const { data: fileBlob, error: downloadError } = await supabaseAdmin.storage
      .from("uploads")
      .download(file.storage_key);

    if (downloadError || !fileBlob) {
      return NextResponse.json({ error: STORAGE_ERROR }, { status: 502 });
    }

    const buffer = Buffer.from(await fileBlob.arrayBuffer());

    // 2. HEIC/HEIF photos: convert to JPEG so every browser can show and print them
    if (ext === "heic" || ext === "heif") {
      const convert = (await import("heic-convert")).default;
      const converted = await convert({ buffer, format: "JPEG", quality: 0.88 });
      // A fresh Uint8Array copy is always a valid response body, whatever convert() returned.
      const jpeg = new Uint8Array(Buffer.isBuffer(converted) ? converted : new Uint8Array(converted));
      headers.set("Content-Type", "image/jpeg");
      headers.set("Content-Disposition", inlineDisposition(`${(file.display_name || "foto").replace(/\.[^.]+$/, "")}.jpg`));
      return new NextResponse(new Blob([jpeg]).stream(), { status: 200, headers });
    }

    // 3. Word: styled HTML, A4-like page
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
    return new NextResponse(new Blob([styledHtml]).stream(), { status: 200, headers });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal memuat pratinjau" },
      { status: 500 }
    );
  }
}
