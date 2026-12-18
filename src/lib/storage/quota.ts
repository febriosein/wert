import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatBytes } from "@/lib/utils";
import { MAX_ITEMS, MAX_TOTAL_BYTES, RESERVATION_TTL_MS } from "@/lib/limits";

/**
 * Page quota (20 items, 100 MB).
 *
 * Every route that adds an item first writes its row (an upload in progress is a row with status
 * "uploading" and the size it will have), then counts the page again and takes the row back if the
 * page is over its limits. Two requests at the same moment therefore always see each other, so
 * together they can never pass the limits: at worst both are refused near the limit.
 */

export interface Usage {
  items: number;
  bytes: number;
}

interface UsageRow {
  size_bytes: number | null;
  status: string | null;
  created_at: string | null;
  storage_key: string | null;
  ext: string | null;
}

export function isLinkRow(row: { ext?: string | null; storage_key?: string | null }) {
  return row.ext === "link" || !!row.storage_key?.startsWith("link:");
}

/** What a page holds now: its files, links and uploads still in progress. */
export async function getUsage(userId: string): Promise<Usage> {
  const now = Date.now();
  const { data, error } = await supabaseAdmin
    .from("files")
    .select("size_bytes, status, created_at, storage_key, ext")
    .eq("user_id", userId)
    .or(`expires_at.is.null,expires_at.gt.${new Date(now).toISOString()}`);
  if (error) throw new Error(error.message);

  const staleBefore = now - RESERVATION_TTL_MS;
  const usage: Usage = { items: 0, bytes: 0 };
  for (const row of (data ?? []) as UsageRow[]) {
    if (row.status === "uploading" && Date.parse(row.created_at ?? "") < staleBefore) continue;
    usage.items += 1;
    if (!isLinkRow(row)) usage.bytes += Math.max(0, Number(row.size_bytes) || 0);
  }
  return usage;
}

/**
 * Why a page can't hold `total`, or null when it can. `own` is the part the current request adds:
 * the item count is only checked when it adds an item, the size only when it adds bytes, so a
 * page that is somehow already over its limits can still delete, replace with something smaller,
 * or add a link.
 */
export function quotaError(total: Usage, own: Usage): string | null {
  if (own.items > 0 && total.items > MAX_ITEMS) {
    return `Batas ${MAX_ITEMS} file dan tautan sudah tercapai. Hapus yang tidak dipakai dulu.`;
  }
  if (own.bytes > 0 && total.bytes > MAX_TOTAL_BYTES) {
    const free = MAX_TOTAL_BYTES - (total.bytes - own.bytes);
    return free > 0
      ? `Ruang penyimpanan tidak cukup: file ini ${formatBytes(own.bytes)}, sisa ruangmu ${formatBytes(free)}.`
      : `Ruang penyimpanan ${formatBytes(MAX_TOTAL_BYTES)} sudah penuh. Hapus file yang sudah dicetak dulu.`;
  }
  return null;
}

/** Answer early, before anything is written, when adding `own` clearly won't fit. */
export async function checkBeforeAdding(userId: string, own: Usage): Promise<string | null> {
  const usage = await getUsage(userId);
  return quotaError({ items: usage.items + own.items, bytes: usage.bytes + own.bytes }, own);
}

/** Count again after this request's row is written; it is already part of the usage. */
export async function checkAfterAdding(userId: string, own: Usage): Promise<string | null> {
  return quotaError(await getUsage(userId), own);
}

const ATTEMPTS = 4;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Adds one item within the page limits: checks, writes the row with `insert`, checks again, and
 * takes the row back with `remove` when it no longer fits. Requests that arrive together all see
 * each other and are refused together; each then waits a random moment and tries again, so the
 * ones that fit still get in. Returns why the item was refused, or null once its row is in place.
 */
export async function addWithinQuota(
  userId: string,
  own: Usage,
  insert: () => PromiseLike<{ error: { message: string } | null }>,
  remove: () => Promise<void>
): Promise<string | null> {
  let refusal: string | null = null;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt > 0) await wait(50 + Math.random() * 150 * attempt);

    refusal = await checkBeforeAdding(userId, own);
    if (refusal) return refusal;

    const { error } = await insert();
    if (error) throw new Error(error.message);

    try {
      refusal = await checkAfterAdding(userId, own);
    } catch (err) {
      await remove();
      throw err;
    }
    if (!refusal) return null;
    await remove();
  }
  return refusal;
}

/** Removes an item's row and its stored bytes (an upload that was refused or abandoned). */
export async function discardItem(id: string, storageKey: string | null | undefined) {
  if (storageKey && !storageKey.startsWith("link:")) {
    await supabaseAdmin.storage
      .from("uploads")
      .remove([storageKey])
      .catch(() => {});
  }
  await supabaseAdmin.from("files").delete().eq("id", id);
}
