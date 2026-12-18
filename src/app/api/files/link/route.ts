import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isValidWebUrl, normalizeUrl, getDefaultLinkTitle } from "@/lib/links";
import { purgeExpiredFiles } from "@/lib/storage/purge";
import { addWithinQuota, discardItem } from "@/lib/storage/quota";

const LINK = { items: 1, bytes: 0 };

/**
 * POST /api/files/link: Add a web/cloud link to the user's task list (Desktop)
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const rawUrl = body.url;
    const customTitle = body.title;

    if (!rawUrl || typeof rawUrl !== "string") {
      return NextResponse.json({ error: "URL tautan wajib diisi." }, { status: 400 });
    }

    const normalizedUrl = normalizeUrl(rawUrl);
    if (!isValidWebUrl(normalizedUrl)) {
      return NextResponse.json(
        { error: "URL tidak valid. Pastikan diawali dengan http:// atau https://" },
        { status: 400 }
      );
    }

    // Lazy cleanup: purge any expired files/links for this user
    await purgeExpiredFiles({ userId: session.userId }).catch(() => {});


    const title = customTitle && typeof customTitle === "string" && customTitle.trim()
      ? customTitle.trim().slice(0, 100)
      : getDefaultLinkTitle(normalizedUrl);

    const fileId = crypto.randomUUID();
    const storageKey = `link:${normalizedUrl}`;
    const expiresAt = session.autoDeleteEnabled
      ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      : null;

    // Resilient insert: use kind: "document" so it safely satisfies every schema constraint
    const record: Record<string, unknown> = {
      id: fileId,
      user_id: session.userId,
      display_name: title,
      ext: "link",
      mime: "text/uri-list",
      size_bytes: 0,
      storage_key: storageKey,
      kind: "document",
      status: "ready",
      expires_at: expiresAt,
    };

    // Add within the page's 20 files and links
    const refusal = await addWithinQuota(
      session.userId,
      LINK,
      () => supabaseAdmin.from("files").insert(record),
      () => discardItem(fileId, null)
    );
    if (refusal) {
      return NextResponse.json({ error: refusal }, { status: 400 });
    }

    const { data: newFile, error: readError } = await supabaseAdmin
      .from("files")
      .select("*")
      .eq("id", fileId)
      .single();

    if (readError || !newFile) {
      return NextResponse.json(
        { error: readError?.message || "Gagal menyimpan tautan ke antrean." },
        { status: 500 }
      );
    }

    // Ensure url property is present on returned object
    const finalItem = {
      ...newFile,
      url: normalizedUrl,
    };

    return NextResponse.json({ success: true, file: finalItem });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Terjadi kesalahan saat menambahkan tautan." },
      { status: 500 }
    );
  }
}
