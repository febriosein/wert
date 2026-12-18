import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/auth/session";
import { getFileKind } from "@/lib/utils";
import { purgeExpiredFiles } from "@/lib/storage/purge";
import { addWithinQuota, discardItem } from "@/lib/storage/quota";
import { inspectUpload, parseUploadRequest, signedUploadUrl } from "@/lib/storage/direct-upload";
import { RESERVATION_TTL_MS } from "@/lib/limits";

/**
 * Uploads from a phone during a QR session, sent straight to storage like on the computer:
 *   POST   reserves the file's place on the page and returns a signed upload URL
 *   PUT    { fileId } checks the stored file and adds it to the page
 *   DELETE { fileId } gives back a reservation whose upload did not finish
 * The file itself never passes through this function (Vercel accepts at most 4.5 MB per request).
 */

interface RouteProps {
  params: Promise<{ token: string }>;
}

interface UploadToken {
  id: string;
  max_files: number;
  files_uploaded: number;
  users: { id: string; username: string; auto_delete_enabled: boolean } | null;
}

const INVALID_SESSION = "Sesi QR tidak valid atau telah kedaluwarsa.";

/**
 * The QR session behind a token. Starting an upload needs an unexpired session; finishing or
 * cancelling one it already started does not, so a slow upload begun in time still arrives.
 */
async function findToken(token: string, toStart: boolean): Promise<UploadToken | null> {
  let query = supabaseAdmin
    .from("upload_tokens")
    .select(`
      id,
      max_files,
      files_uploaded,
      users:user_id (
        id,
        username,
        auto_delete_enabled
      )
    `)
    .eq("token_hash", hashToken(token))
    .is("revoked_at", null);
  if (toStart) query = query.gt("expires_at", new Date().toISOString());

  const { data, error } = await query.maybeSingle();
  if (error || !data || !data.users) return null;
  return data as unknown as UploadToken;
}

/** An upload this session started and has not finished. */
async function findReservation(userId: string, fileId: unknown) {
  if (typeof fileId !== "string" || !fileId) return null;
  const { data } = await supabaseAdmin
    .from("files")
    .select("*")
    .eq("id", fileId)
    .eq("user_id", userId)
    .maybeSingle();
  return data;
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  try {
    const { token } = await params;
    const uploadToken = await findToken(token, true);
    if (!uploadToken?.users) {
      return NextResponse.json({ error: INVALID_SESSION }, { status: 401 });
    }

    if (uploadToken.files_uploaded >= uploadToken.max_files) {
      return NextResponse.json({ error: "Batas upload untuk sesi QR ini telah tercapai." }, { status: 400 });
    }

    const upload = parseUploadRequest(await req.json().catch(() => ({})), "dokumen_hp");
    if ("error" in upload) {
      return NextResponse.json({ error: upload.error }, { status: 400 });
    }

    const user = uploadToken.users;
    await purgeExpiredFiles({ userId: user.id }).catch(() => {});

    const fileId = crypto.randomUUID();
    const storageKey = `${user.id}/${fileId}.${upload.ext}`;

    // Reserve the page's place first (20 items, 100 MB)
    const refusal = await addWithinQuota(
      user.id,
      { items: 1, bytes: upload.fileSize },
      () =>
        supabaseAdmin.from("files").insert({
          id: fileId,
          user_id: user.id,
          display_name: upload.fileName,
          ext: upload.ext,
          mime: upload.mime,
          size_bytes: upload.fileSize,
          storage_key: storageKey,
          kind: getFileKind(upload.ext),
          status: "uploading",
          expires_at: user.auto_delete_enabled ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null,
        }),
      () => discardItem(fileId, null)
    );
    if (refusal) {
      return NextResponse.json({ error: refusal }, { status: 400 });
    }

    let signedUrl: string;
    try {
      signedUrl = await signedUploadUrl(storageKey);
    } catch (err) {
      await discardItem(fileId, null);
      throw err;
    }

    return NextResponse.json({ fileId, signedUrl });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal menyiapkan upload dari HP" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, { params }: RouteProps) {
  try {
    const { token } = await params;
    const uploadToken = await findToken(token, false);
    if (!uploadToken?.users) {
      return NextResponse.json({ error: INVALID_SESSION }, { status: 401 });
    }
    const user = uploadToken.users;

    const body = await req.json().catch(() => ({}));
    const reserved = await findReservation(user.id, body.fileId);
    if (!reserved) {
      return NextResponse.json({ error: "Unggahan ini sudah kedaluwarsa. Coba kirim lagi." }, { status: 404 });
    }
    if (reserved.status !== "uploading") {
      // Already completed (a repeated request): nothing left to do.
      return NextResponse.json({ success: true, file: reserved });
    }

    const refuse = async (error: string, status = 400) => {
      await discardItem(reserved.id, reserved.storage_key);
      return NextResponse.json({ error }, { status });
    };

    if (Date.now() - Date.parse(reserved.created_at) > RESERVATION_TTL_MS) {
      return refuse("Unggahan ini sudah kedaluwarsa. Coba kirim lagi.");
    }

    // The size that counts is what was really stored; it must be the size that was reserved.
    const stored = await inspectUpload(reserved.storage_key, reserved.ext);
    if ("error" in stored) {
      return refuse(stored.error);
    }
    if (stored.size !== Number(reserved.size_bytes)) {
      return refuse("Ukuran file berbeda dari yang dikirim. Coba kirim lagi.");
    }

    const { data: newFile, error: readyError } = await supabaseAdmin
      .from("files")
      .update({
        status: "ready",
        expires_at: user.auto_delete_enabled ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reserved.id)
      .eq("status", "uploading")
      .select("*")
      .maybeSingle();

    if (readyError) {
      return refuse(readyError.message || "Gagal menyimpan file.", 500);
    }
    if (!newFile) {
      // Completed by a request that arrived at the same moment.
      return NextResponse.json({ success: true, file: reserved });
    }

    // Increment files_uploaded
    await supabaseAdmin
      .from("upload_tokens")
      .update({ files_uploaded: uploadToken.files_uploaded + 1 })
      .eq("id", uploadToken.id);

    return NextResponse.json({
      success: true,
      file: newFile,
      remainingUploads: Math.max(0, uploadToken.max_files - (uploadToken.files_uploaded + 1)),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal mengunggah file dari HP" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: RouteProps) {
  try {
    const { token } = await params;
    const uploadToken = await findToken(token, false);
    if (!uploadToken?.users) {
      return NextResponse.json({ error: INVALID_SESSION }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const reserved = await findReservation(uploadToken.users.id, body.fileId);
    // Only an unfinished upload can be cancelled here; finished files are removed from the computer.
    if (reserved?.status === "uploading") {
      await discardItem(reserved.id, reserved.storage_key);
    }
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal membatalkan upload" },
      { status: 500 }
    );
  }
}
