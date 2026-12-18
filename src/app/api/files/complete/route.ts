import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { discardItem } from "@/lib/storage/quota";
import { inspectUpload } from "@/lib/storage/direct-upload";
import { RESERVATION_TTL_MS } from "@/lib/limits";

/**
 * POST /api/files/complete: Turn an upload reserved by /api/files/init into a ready file.
 * Only the file id comes from the browser: the storage key, name and reserved size are the
 * server's own, and the size of what was really stored must match the reservation, which already
 * passed the page limits.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const fileId = typeof body.fileId === "string" ? body.fileId : "";
    if (!fileId) {
      return NextResponse.json({ error: "Data file tidak lengkap." }, { status: 400 });
    }

    const { data: reserved, error: fetchError } = await supabaseAdmin
      .from("files")
      .select("*")
      .eq("id", fileId)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    if (!reserved) {
      return NextResponse.json({ error: "Unggahan ini sudah kedaluwarsa. Coba unggah lagi." }, { status: 404 });
    }
    if (reserved.status !== "uploading") {
      // Already completed (a repeated request): nothing left to do.
      return NextResponse.json({ success: true, file: reserved });
    }

    const refuse = async (error: string, status = 400) => {
      await discardItem(reserved.id, reserved.storage_key);
      return NextResponse.json({ error }, { status });
    };

    // A reservation this old no longer holds its place on the page (see getUsage).
    if (Date.now() - Date.parse(reserved.created_at) > RESERVATION_TTL_MS) {
      return refuse("Unggahan ini sudah kedaluwarsa. Coba unggah lagi.");
    }

    // What was really stored counts, not what the browser said it would send.
    const stored = await inspectUpload(reserved.storage_key, reserved.ext);
    if ("error" in stored) {
      return refuse(stored.error);
    }
    if (stored.size !== Number(reserved.size_bytes)) {
      return refuse("Ukuran file berbeda dari yang dikirim. Coba unggah lagi.");
    }

    const { data: newFile, error: updateError } = await supabaseAdmin
      .from("files")
      .update({
        status: "ready",
        // The 24 hours start when the file is ready, not when its upload began.
        expires_at: session.autoDeleteEnabled ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reserved.id)
      .eq("status", "uploading")
      .select("*")
      .maybeSingle();

    if (updateError) {
      return refuse(updateError.message || "File tersimpan, tapi gagal dicatat. Coba unggah lagi.", 500);
    }
    if (!newFile) {
      // Completed by a request that arrived at the same moment.
      return NextResponse.json({ success: true, file: reserved });
    }

    return NextResponse.json({ success: true, file: newFile });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal menyelesaikan upload" },
      { status: 500 }
    );
  }
}
