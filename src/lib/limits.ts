/** Limits of one page, shared by the server checks and the UI. */

/** Files and links together. */
export const MAX_ITEMS = 20;
export const MAX_TOTAL_BYTES = 100 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

export interface PageLimits {
  /** Files and links together; null means no limit. */
  maxItems: number | null;
  maxBytes: number;
}

/** What every page gets; a few pages have their own (limitsFor in lib/storage/quota.ts). */
export const DEFAULT_LIMITS: PageLimits = { maxItems: MAX_ITEMS, maxBytes: MAX_TOTAL_BYTES };

/**
 * How long a started upload keeps its reserved place. Supabase signed upload URLs are valid for
 * two hours; after that the reservation no longer counts and the purge removes it.
 */
export const RESERVATION_TTL_MS = 2 * 60 * 60 * 1000;
