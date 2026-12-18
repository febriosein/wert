import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return true;

  const authHeader = req.headers.get("authorization");
  if (authHeader === `Bearer ${cronSecret}`) return true;

  const urlSecret = req.nextUrl.searchParams.get("secret");
  if (urlSecret === cronSecret) return true;

  return false;
}

const PAGE = 1000;
const LIST_PAGE = 100;
/** Objects younger than this are left alone: their row may still be on its way (a replace in progress). */
const MIN_ORPHAN_AGE_MS = 60 * 60 * 1000;

/** Every storage key the database still points to. Throws rather than return a partial set. */
async function activeKeys(): Promise<Set<string>> {
  const keys = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin
      .from("files")
      .select("id, storage_key, pdf_key, docx_key, preview_key")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    for (const file of data ?? []) {
      for (const key of [file.storage_key, file.pdf_key, file.docx_key, file.preview_key]) {
        if (key) keys.add(key);
      }
    }
    if (!data || data.length < PAGE) return keys;
  }
}

/** Every entry under a prefix, page by page. Throws rather than return a partial list. */
async function listAll(bucket: string, prefix: string) {
  const entries: { id: string | null; name: string; created_at?: string | null }[] = [];
  for (let offset = 0; ; offset += LIST_PAGE) {
    const { data, error } = await supabaseAdmin.storage
      .from(bucket)
      .list(prefix, { limit: LIST_PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(error.message);
    entries.push(...(data ?? []));
    if (!data || data.length < LIST_PAGE) return entries;
  }
}

/**
 * Orphan Storage Reconciliation (PRD 7.9)
 * Compares files in Supabase Storage with DB records and purges orphaned objects.
 * Reads everything first (all rows, all folders) and deletes nothing if any read fails, so a
 * missing page of rows can never make live files look orphaned.
 */
async function handleReconcile(req: NextRequest) {
  try {
    if (!isAuthorized(req)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const activeDbKeys = await activeKeys();
    const oldEnough = Date.now() - MIN_ORPHAN_AGE_MS;
    const orphans: Record<string, string[]> = { uploads: [], derived: [] };

    for (const bucketName of Object.keys(orphans)) {
      for (const folder of await listAll(bucketName, "")) {
        if (folder.id) continue; // Only folders (one per user) sit at the root
        for (const fileObj of await listAll(bucketName, folder.name)) {
          const fullKey = `${folder.name}/${fileObj.name}`;
          const createdAt = fileObj.created_at ? Date.parse(fileObj.created_at) : 0;
          if (fileObj.id && !activeDbKeys.has(fullKey) && createdAt < oldEnough) {
            orphans[bucketName].push(fullKey);
          }
        }
      }
    }

    let purgedCount = 0;
    for (const [bucketName, keys] of Object.entries(orphans)) {
      for (let i = 0; i < keys.length; i += LIST_PAGE) {
        const chunk = keys.slice(i, i + LIST_PAGE);
        const { error } = await supabaseAdmin.storage.from(bucketName).remove(chunk);
        if (!error) purgedCount += chunk.length;
      }
    }

    return NextResponse.json({
      success: true,
      purgedOrphanedCount: purgedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err instanceof Error && err.message) || "Gagal rekonsiliasi storage" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleReconcile(req);
}

export async function POST(req: NextRequest) {
  return handleReconcile(req);
}
