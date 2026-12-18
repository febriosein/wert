import { cookies } from "next/headers";
import { createHash, createHmac, randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const SESSION_COOKIE_NAME = "wert_session";
const IDLE_TIMEOUT_MINUTES = 30;
const MAX_SESSION_HOURS = 2;

/**
 * Compute SHA-256 hash of session token
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Keyed hash of the client IP. The raw address is never stored; without a secret
 * configured we store nothing rather than fall back to a plain (reversible) value.
 */
export function hashClientIp(rawForwardedFor?: string | null): string | null {
  const ip = (rawForwardedFor || "").split(",")[0].trim();
  if (!ip) return null;
  const secret = process.env.IP_HASH_SECRET || process.env.PIN_PEPPER;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`wert-ip:${ip}`).digest("hex");
}

/**
 * Create a new session in database and set HttpOnly cookie.
 * `clientIp` is the raw x-forwarded-for / x-real-ip header; it is hashed before storage.
 */
export async function createSession(userId: string, clientIp?: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const idHash = hashToken(token);
  const ipHash = hashClientIp(clientIp);
  
  const now = new Date();
  const expiresAt = new Date(now.getTime() + IDLE_TIMEOUT_MINUTES * 60 * 1000);
  const nowIso = now.toISOString();

  // Run session insert and user last_active_at update concurrently in parallel
  const [insertRes] = await Promise.all([
    supabaseAdmin.from("sessions").insert({
      id_hash: idHash,
      user_id: userId,
      expires_at: expiresAt.toISOString(),
      last_seen_at: nowIso,
      ip_hash: ipHash,
    }),
    supabaseAdmin
      .from("users")
      .update({ last_active_at: nowIso })
      .eq("id", userId),
  ]);

  if (insertRes.error) {
    throw new Error(`Gagal membuat sesi: ${insertRes.error.message}`);
  }

  // Set HttpOnly cookie
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

/**
 * Settings changes act on the session's page, but one browser has one session cookie: another
 * tab may have signed in to a different page since the settings page was opened. Writes therefore
 * name the page the user sees (`page`), and are refused unless it is the session's own page —
 * so a PIN change or "delete page" can never land on someone else's page.
 */
export function namesOtherPage(body: unknown, sessionUsername: string): boolean {
  const page = (body as { page?: unknown } | null)?.page;
  return typeof page !== "string" || page.toLowerCase() !== sessionUsername.toLowerCase();
}

export const OTHER_PAGE_ERROR =
  "Browser ini sekarang masuk ke halaman lain. Buka lagi halamanmu, lalu ulangi.";

interface SessionUser {
  id: string;
  username: string;
  pin_hash: string | null;
  auto_delete_enabled: boolean;
}

/**
 * Validate current session from request cookie
 */
export async function getCurrentSession(): Promise<{
  userId: string;
  username: string;
  hasPin: boolean;
  autoDeleteEnabled: boolean;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const idHash = hashToken(token);
  const now = new Date().toISOString();

  // Query session joined with user
  const { data: session, error } = await supabaseAdmin
    .from("sessions")
    // "*" so the optional created_at column (migration 00005) is picked up when present
    // without breaking on databases that don't have it yet.
    .select(`
      *,
      users:user_id (
        id,
        username,
        pin_hash,
        auto_delete_enabled
      )
    `)
    .eq("id_hash", idHash)
    .gt("expires_at", now)
    .single();

  if (error || !session || !session.users) {
    return null;
  }

  const user = session.users as unknown as SessionUser;

  // Absolute cap: a session never lives longer than MAX_SESSION_HOURS, however active it is.
  const createdAt = (session as { created_at?: string | null }).created_at;
  const hardLimitMs = createdAt ? new Date(createdAt).getTime() + MAX_SESSION_HOURS * 60 * 60 * 1000 : null;
  if (hardLimitMs !== null && Date.now() >= hardLimitMs) {
    await supabaseAdmin.from("sessions").delete().eq("id_hash", idHash);
    return null;
  }

  // Touch session (slide idle expiration by 30 mins) only if > 5 minutes have passed
  // This avoids a blocking write to the database on every rapid request (e.g. dashboard mount right after login)
  const lastSeenMs = session.last_seen_at ? new Date(session.last_seen_at).getTime() : 0;
  const fiveMinutesMs = 5 * 60 * 1000;
  if (Date.now() - lastSeenMs > fiveMinutesMs) {
    const idleExpiry = Date.now() + IDLE_TIMEOUT_MINUTES * 60 * 1000;
    const newExpiresAt = new Date(hardLimitMs !== null ? Math.min(idleExpiry, hardLimitMs) : idleExpiry);
    await supabaseAdmin
      .from("sessions")
      .update({
        expires_at: newExpiresAt.toISOString(),
        last_seen_at: now,
      })
      .eq("id_hash", idHash);

    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: newExpiresAt,
    });
  }

  return {
    userId: user.id,
    username: user.username,
    hasPin: !!user.pin_hash,
    autoDeleteEnabled: user.auto_delete_enabled,
  };
}

/**
 * Destroy current session and delete cookie
 */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  
  if (token) {
    const idHash = hashToken(token);
    await supabaseAdmin.from("sessions").delete().eq("id_hash", idHash);
    cookieStore.delete(SESSION_COOKIE_NAME);
  }
}
