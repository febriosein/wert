import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashPin, hashRecoveryCode, verifyRecoveryCode } from "@/lib/auth/pin";
import { createSession } from "@/lib/auth/session";
import { generateRecoveryCode } from "@/lib/utils";

// Wrong recovery codes count toward the same lockout as wrong PINs (see /api/auth/login).
const MAX_FAILURES = 5;
const LOCKOUT_MINUTES = 15;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = (body.username || "").trim().toLowerCase();

    // The unauthenticated "wipe" reset was removed: it let anyone who knew a username
    // delete that page's files and take the name over. Without the recovery code, the
    // owner picks a new name; the old page frees itself after 30 days without use.
    if (body.action === "wipe") {
      return NextResponse.json(
        {
          error:
            "Halaman tanpa kode pemulihan tidak bisa dikosongkan. Buat halaman dengan nama lain — nama lama akan bebas lagi setelah 30 hari tidak dipakai.",
        },
        { status: 410 }
      );
    }

    const { data: user, error } = await supabaseAdmin
      .from("users")
      .select("id, username, recovery_hash, pin_failed_count, pin_locked_until")
      .eq("username", username)
      .maybeSingle();

    if (error || !user) {
      return NextResponse.json({ error: "Halaman tidak ditemukan." }, { status: 404 });
    }

    // Shared lockout with PIN attempts
    if (user.pin_locked_until) {
      const lockDate = new Date(user.pin_locked_until);
      if (lockDate > new Date()) {
        const minutes = Math.ceil((lockDate.getTime() - Date.now()) / 60000);
        return NextResponse.json(
          {
            error: `Terlalu banyak percobaan salah. Coba lagi dalam ${minutes} menit.`,
            isLocked: true,
            attemptsLeft: 0,
          },
          { status: 429 }
        );
      }
    }

    const recoveryCode = (body.recoveryCode || "").trim().toUpperCase();
    const newPin = (body.newPin || "").trim();

    if (!recoveryCode) {
      return NextResponse.json({ error: "Masukkan kode pemulihan." }, { status: 400 });
    }

    if (!newPin || !/^\d{4}$/.test(newPin)) {
      return NextResponse.json({ error: "PIN baru harus 4 angka." }, { status: 400 });
    }

    if (!user.recovery_hash) {
      return NextResponse.json(
        { error: "Halaman ini tidak punya kode pemulihan aktif. Buat halaman dengan nama lain." },
        { status: 400 }
      );
    }

    const isCodeValid = await verifyRecoveryCode(recoveryCode, user.recovery_hash);
    if (!isCodeValid) {
      const failedCount = (user.pin_failed_count || 0) + 1;
      const lockedUntil =
        failedCount >= MAX_FAILURES ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString() : null;

      await supabaseAdmin
        .from("users")
        .update({ pin_failed_count: failedCount, pin_locked_until: lockedUntil })
        .eq("id", user.id);

      const attemptsLeft = Math.max(0, MAX_FAILURES - failedCount);
      return NextResponse.json(
        lockedUntil
          ? {
              error: `Kode salah 5 kali. Halaman dikunci ${LOCKOUT_MINUTES} menit.`,
              isLocked: true,
              attemptsLeft: 0,
            }
          : { error: "Kode pemulihan tidak cocok.", attemptsLeft },
        { status: lockedUntil ? 429 : 400 }
      );
    }

    const newPinHash = await hashPin(newPin);
    const newRecoveryCode = generateRecoveryCode();
    const newRecoveryHash = await hashRecoveryCode(newRecoveryCode);

    await supabaseAdmin
      .from("users")
      .update({
        pin_hash: newPinHash,
        recovery_hash: newRecoveryHash,
        pin_failed_count: 0,
        pin_locked_until: null,
      })
      .eq("id", user.id);

    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "";
    await createSession(user.id, ip);

    return NextResponse.json({
      success: true,
      message: "PIN berhasil diganti.",
      recoveryCode: newRecoveryCode,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memulihkan PIN." },
      { status: 500 }
    );
  }
}
