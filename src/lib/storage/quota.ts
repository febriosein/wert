import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatBytes } from "@/lib/utils";
import { DEFAULT_LIMITS, RESERVATION_TTL_MS, type PageLimits } from "@/lib/limits";

/**
 * Pages with their own limits, by user id rather than name: if such a page is ever deleted and its
 * name registered again, the new page gets the normal limits. Server-only, never sent as a list.
 */
const SPECIAL_LIMITS: Record<string, PageLimits> = {
  // wert.web.id/stolid (owner's page, created 2026-12-18): 500 MB, no limit on files and links
  "f026db19-43a9-415a-adfb-8f82a85db84d": { maxItems: null, maxBytes: 500 * 1024 * 1024 },
};

export function limitsFor(userId: string): PageLimits {
  return SPECIAL_LIMITS[userId] ?? DEFAULT_LIMITS;
}

/**
 * Page quota (normally 20 items and 100 MB; see limitsFor).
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
export function quotaError(total: Usage, own: Usage, limits: PageLimits = DEFAULT_LIMITS): string | null {
  if (own.items > 0 && limits.maxItems != null && total.items > limits.maxItems) {
    return `Batas ${limits.maxItems} file dan tautan sudah tercapai. Hapus yang tidak dipakai dulu.`;
  }
  if (own.bytes > 0 && total.bytes > limits.maxBytes) {
    const free = limits.maxBytes - (total.bytes - own.bytes);
    return free > 0
      ? `Ruang penyimpanan tidak cukup: file ini ${formatBytes(own.bytes)}, sisa ruangmu ${formatBytes(free)}.`
      : `Ruang penyimpanan ${formatBytes(limits.maxBytes)} sudah penuh. Hapus file yang sudah dicetak dulu.`;
  }
  return null;
}

/** Answer early, before anything is written, when adding `own` clearly won't fit. */
export async function checkBeforeAdding(userId: string, own: Usage): Promise<string | null> {
  const usage = await getUsage(userId);
  return quotaError({ items: usage.items + own.items, bytes: usage.bytes + own.bytes }, own, limitsFor(userId));
}

/** Count again after this request's row is written; it is already part of the usage. */
export async function checkAfterAdding(userId: string, own: Usage): Promise<string | null> {
  return quotaError(await getUsage(userId), own, limitsFor(userId));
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
