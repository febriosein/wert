import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getFileKind, sanitizeFilename } from "@/lib/utils";
import { checkAfterAdding, getUsage, isLinkRow, limitsFor, quotaError } from "@/lib/storage/quota";
import { UPLOAD_EXTS, inspectUpload, parseUploadRequest, removeUpload, signedUploadUrl } from "@/lib/storage/direct-upload";

/**
 * Replacing a file (PRD 7.6), sent straight to storage like a new upload:
 *   POST   prepares: checks the new size fits and returns a signed upload URL and storage key
 *   PUT    { storageKey, fileName, mime } swaps the uploaded file in, keeping the same file ID and
 *          list position; resets the 24h timer and clears old previews
 *   DELETE { storageKey } removes an uploaded replacement that was never swapped in
 * The new file takes the old one's place in the page's 100 MB. The old file leaves storage only
 * once the new one is in place.
 */

interface RouteProps {
  params: Promise<{ id: string }>;
}

async function findFile(id: string, userId: string) {
  const { data } = await supabaseAdmin
    .from("files")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  // Links have no file to replace (the UI doesn't offer it either)
  return data && data.status !== "uploading" && !isLinkRow(data) ? data : null;
}

/** A replacement for this file always lives at `<user>/<file id>_r<8 hex>.<ext>`. */
function replacementExt(storageKey: unknown, userId: string, id: string): string | null {
  if (typeof storageKey !== "string") return null;
  const prefix = `${userId}/${id}_r`;
  if (!storageKey.startsWith(prefix)) return null;
  const match = /^[0-9a-f]{8}\.([a-z0-9]+)$/.exec(storageKey.slice(prefix.length));
  return match && UPLOAD_EXTS.has(match[1]) ? match[1] : null;
}

const sizeOf = (file: { ext?: string | null; storage_key?: string | null; size_bytes?: number | null }) =>
  isLinkRow(file) ? 0 : Math.max(0, Number(file.size_bytes) || 0);

/** Why the page can't take `newSize` in place of the file's current size, or null. */
async function growthError(userId: string, oldBytes: number, newSize: number) {
  if (newSize <= oldBytes) return null;
  const usage = await getUsage(userId);
  return quotaError({ items: usage.items, bytes: usage.bytes - oldBytes + newSize }, { items: 0, bytes: newSize }, limitsFor(userId));
}

const NOT_FOUND = "File yang akan diganti tidak ditemukan.";

export async function POST(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const { id } = await params;
    const existingFile = await findFile(id, session.userId);
    if (!existingFile) {
      return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
    }

    const upload = parseUploadRequest(await req.json().catch(() => ({})));
    if ("error" in upload) {
      return NextResponse.json({ error: upload.error }, { status: 400 });
    }

    // Answer before the upload when the bigger file clearly won't fit; PUT checks again.
    const early = await growthError(session.userId, sizeOf(existingFile), upload.fileSize);
    if (early) {
      return NextResponse.json({ error: early }, { status: 400 });
    }

    const storageKey = `${session.userId}/${id}_r${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}.${upload.ext}`;
    const signedUrl = await signedUploadUrl(storageKey);
    return NextResponse.json({ storageKey, signedUrl });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal menyiapkan penggantian file" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const { id } = await params;
    const existingFile = await findFile(id, session.userId);
    if (!existingFile) {
      return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const newStorageKey: string = body.storageKey;
    const ext = replacementExt(newStorageKey, session.userId, id);
    if (!ext) {
      return NextResponse.json({ error: "Data file pengganti tidak valid." }, { status: 400 });
    }
    if (newStorageKey === existingFile.storage_key) {
      // Already swapped in (a repeated request): nothing left to do.
      return NextResponse.json({ success: true, file: existingFile });
    }

    const refuse = async (error: string, status = 400) => {
      await removeUpload(newStorageKey);
      return NextResponse.json({ error }, { status });
    };

    // The size that counts is what was really stored.
    const stored = await inspectUpload(newStorageKey, ext);
    if ("error" in stored) {
      return refuse(stored.error);
    }

    const oldBytes = sizeOf(existingFile);
    const grows = stored.size > oldBytes;
    const early = await growthError(session.userId, oldBytes, stored.size);
    if (early) {
      return refuse(early);
    }

    const fallbackName = `dokumen.${ext}`;
    const displayName = sanitizeFilename(typeof body.fileName === "string" ? body.fileName : "", fallbackName);
    const mime = typeof body.mime === "string" && body.mime ? body.mime.slice(0, 200) : "application/octet-stream";

    // Swap only if nobody replaced the file in the meantime.
    const { data: updatedFile, error: updateError } = await supabaseAdmin
      .from("files")
      .update({
        display_name: displayName,
        ext,
        mime,
        size_bytes: stored.size,
        storage_key: newStorageKey,
        kind: getFileKind(ext),
        status: "ready",
        pdf_key: null,
        docx_key: null,
        preview_key: null,
        // Reset 24h expiration timer
        expires_at: session.autoDeleteEnabled ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null,
        version: (existingFile.version || 1) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("storage_key", existingFile.storage_key)
      .select("*")
      .maybeSingle();

    if (updateError) {
      return refuse(updateError.message, 500);
    }
    if (!updatedFile) {
      return refuse("File ini baru saja diganti dari tempat lain. Muat ulang halaman lalu coba lagi.", 409);
    }

    // Count again with the new size in place: an upload at the same moment may have taken the space.
    if (grows) {
      const late = await checkAfterAdding(session.userId, { items: 0, bytes: stored.size }).catch((err: unknown) =>
        err instanceof Error ? err.message : "Gagal memeriksa ruang penyimpanan."
      );
      if (late) {
        await supabaseAdmin
          .from("files")
          .update({
            display_name: existingFile.display_name,
            ext: existingFile.ext,
            mime: existingFile.mime,
            size_bytes: existingFile.size_bytes,
            storage_key: existingFile.storage_key,
            kind: existingFile.kind,
            status: existingFile.status,
            pdf_key: existingFile.pdf_key,
            docx_key: existingFile.docx_key,
            preview_key: existingFile.preview_key,
            expires_at: existingFile.expires_at,
            version: existingFile.version,
            updated_at: existingFile.updated_at,
          })
          .eq("id", id)
          .eq("storage_key", newStorageKey);
        return refuse(late);
      }
    }

    // The new file is in place: remove the old one and its derived preview files.
    const oldKey: string | null = existingFile.storage_key;
    if (oldKey && !oldKey.startsWith("link:")) {
      await removeUpload(oldKey);
    }
    const oldDerivedKeys = [existingFile.pdf_key, existingFile.docx_key, existingFile.preview_key].filter(
      (k): k is string => typeof k === "string" && k.length > 0
    );
    if (oldDerivedKeys.length > 0) {
      await supabaseAdmin.storage.from("derived").remove(oldDerivedKeys).catch(() => {});
    }

    return NextResponse.json({ success: true, file: updatedFile });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal mengganti file" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    if (!replacementExt(body.storageKey, session.userId, id)) {
      return NextResponse.json({ error: "Data file pengganti tidak valid." }, { status: 400 });
    }

    // Never the file currently in use: only a replacement that was not swapped in.
    const { data: current } = await supabaseAdmin
      .from("files")
      .select("storage_key")
      .eq("id", id)
      .eq("user_id", session.userId)
      .maybeSingle();
    if (current?.storage_key !== body.storageKey) {
      await removeUpload(body.storageKey);
    }
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal membatalkan penggantian" },
      { status: 500 }
    );
  }
}
