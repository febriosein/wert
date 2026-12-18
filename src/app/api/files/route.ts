import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { purgeExpiredFiles } from "@/lib/storage/purge";
import { limitsFor } from "@/lib/storage/quota";

/**
 * GET /api/files: List files for currently authenticated session.
 * Also returns the session's username: the files belong to that page, whatever page name the
 * caller's URL shows, so the file page can tell when this browser is signed in to another page.
 * Uploads still in progress (status "uploading") only hold their place and are not listed.
 *
 * New files arrive through /api/files/init and /api/files/complete, links through /api/files/link.
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    // Lazy cleanup: purge any expired files for this user in background
    purgeExpiredFiles({ userId: session.userId }).catch(() => {});

    const now = new Date().toISOString();

    const { data: files, error } = await supabaseAdmin
      .from("files")
      .select("*")
      .eq("user_id", session.userId)
      .neq("status", "uploading")
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const mappedFiles = (files || []).map((f) => ({
      ...f,
      url: f.url || (f.storage_key?.startsWith("link:") ? f.storage_key.slice(5) : undefined),
    }));

    return NextResponse.json({ files: mappedFiles, username: session.username, limits: limitsFor(session.userId) });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal mengambil daftar file" },
      { status: 500 }
    );
  }
}
