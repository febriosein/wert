import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getFileKind } from "@/lib/utils";
import { purgeExpiredFiles } from "@/lib/storage/purge";
import { addWithinQuota, discardItem } from "@/lib/storage/quota";
import { parseUploadRequest, signedUploadUrl } from "@/lib/storage/direct-upload";

/**
 * POST /api/files/init: Prepare a direct upload to Supabase Storage.
 * Generates a signed upload URL so uploads up to 50MB bypass the Vercel body limit, and reserves
 * the file's place and size on the page first (a row with status "uploading"), so uploads started
 * together can't pass the page limits. /api/files/complete checks the stored file against it.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const upload = parseUploadRequest(await req.json().catch(() => ({})));
    if ("error" in upload) {
      return NextResponse.json({ error: upload.error }, { status: 400 });
    }

    // Lazy cleanup: purge any expired files for this user immediately
    await purgeExpiredFiles({ userId: session.userId }).catch(() => {});

    const fileId = crypto.randomUUID();
    const storageKey = `${session.userId}/${fileId}.${upload.ext}`;

    // Reserve the file's place and size on the page (status "uploading")
    const refusal = await addWithinQuota(
      session.userId,
      { items: 1, bytes: upload.fileSize },
      () =>
        supabaseAdmin.from("files").insert({
          id: fileId,
          user_id: session.userId,
          display_name: upload.fileName,
          ext: upload.ext,
          mime: upload.mime,
          size_bytes: upload.fileSize,
          storage_key: storageKey,
          kind: getFileKind(upload.ext),
          status: "uploading",
          expires_at: session.autoDeleteEnabled ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null,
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

    return NextResponse.json({ fileId, storageKey, signedUrl });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal menginisialisasi upload" },
      { status: 500 }
    );
  }
}
