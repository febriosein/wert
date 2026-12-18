"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, KeyRound, Lock, ShieldCheck, Clock, UserRound, Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PinInput } from "@/components/ui/pin-input";
import { Field, Input, InlineAlert } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { ProductPreview } from "./ProductPreview";
import { cn } from "@/lib/utils";

type Step = "idle" | "pin" | "register" | "recovery" | "recovery-code";

const USERNAME_RE = /^[a-z0-9][a-z0-9_-]*[a-z0-9]$/;

// Friendly but hard-to-guess suggestions such as "stabilo-ceria-7k2q" (at most 19 chars).
// The random 4-character suffix gives about 67 million names, so two visitors practically never
// get the same one — a page without a PIN that someone else already uses can't be opened by luck.
const NAME_WORDS = ["kertas", "stabilo", "pena", "tinta", "klip", "map", "buku", "rautan"];
const NAME_MOODS = ["ceria", "kilat", "rapi", "sigap", "cerah", "tenang", "hijau", "biru"];
const SUFFIX_CHARS = "abcdefghijkmnpqrstuvwxyz23456789"; // 32 chars, no look-alikes (l/1, o/0)
function randomName() {
  const n = new Uint32Array(6);
  crypto.getRandomValues(n);
  const suffix = Array.from(n.subarray(2), (v) => SUFFIX_CHARS[v % SUFFIX_CHARS.length]).join("");
  return `${NAME_WORDS[n[0] % NAME_WORDS.length]}-${NAME_MOODS[n[1] % NAME_MOODS.length]}-${suffix}`;
}

/** Lowercase and drop leading/trailing "-" or "_" (e.g. from a space the keyboard appended). */
const tidyName = (value: string) => value.trim().toLowerCase().replace(/^[-_]+|[-_]+$/g, "");

export function HeroEntry() {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pin, setPin] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [newPin, setNewPin] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [codeSaved, setCodeSaved] = useState(false);
  const [codeReplacesOld, setCodeReplacesOld] = useState(false);
  const [copied, setCopied] = useState(false);
  // True when the last keystroke had characters we normalised (spaces, capitals, symbols).
  const [adjusted, setAdjusted] = useState(false);

  const clean = tidyName(username);
  const lengthOk = clean.length >= 3 && clean.length <= 20;
  const formatOk = lengthOk && USERNAME_RE.test(clean);


  const resetFlow = () => {
    setStep("idle");
    setError(null);
    setPin("");
    setNewPin("");
    setRecoveryInput("");
    setAttemptsLeft(null);
    window.setTimeout(() => inputRef.current?.focus(), 30);
  };

  const openPage = (name = clean) => router.push(`/${name}`);

  const handleCheck = async (e?: FormEvent, override?: string) => {
    e?.preventDefault();
    const clean = tidyName(override ?? username);
    // Show the name that will actually be opened (e.g. "rani-" becomes "rani").
    if (clean && clean !== username) setUsername(clean);
    const lengthOk = clean.length >= 3 && clean.length <= 20;
    const formatOk = lengthOk && USERNAME_RE.test(clean);
    if (!clean) {
      setError("Ketik nama halamanmu dulu.");
      inputRef.current?.focus();
      return;
    }
    if (!lengthOk) {
      setError("Nama halaman harus 3–20 karakter.");
      return;
    }
    if (!formatOk) {
      setError("Awali dan akhiri dengan huruf atau angka, bukan - atau _.");
      return;
    }

    setLoading(true);
    setError(null);
    router.prefetch(`/${clean}`);

    try {
      const res = await fetch("/api/auth/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Nama halaman tidak bisa diperiksa. Coba lagi.");

      if (!data.exists) {
        setPin("");
        setStep("register");
      } else if (data.isLocked) {
        throw new Error(
          `Halaman ini dikunci sementara karena terlalu banyak PIN salah. Coba lagi dalam ${Math.ceil(
            data.lockRemainingSeconds / 60
          )} menit.`
        );
      } else if (data.hasPin) {
        setPin("");
        setAttemptsLeft(null);
        setStep("pin");
      } else {
        openPage(clean);
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  };

  // ?keluar=1 → confirm logout. ?buka=name → someone opened wert.web.id/name without a session
  // (typed URL or expired session): prefill the name and check it right away.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const buka = (params.get("buka") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20);
    if (params.get("keluar") === "1") {
      toast.success("Kamu sudah keluar", { description: "Aman untuk meninggalkan komputer ini." });
    }
    if (params.has("keluar") || params.has("buka")) window.history.replaceState(null, "", window.location.pathname);
    if (!buka) return;

    // Guard against a redirect loop if the browser refuses the session cookie.
    const key = `wert-auto-${buka}`;
    let recent = false;
    try {
      recent = Date.now() - Number(sessionStorage.getItem(key) || 0) < 15_000;
      sessionStorage.setItem(key, String(Date.now()));
    } catch {
      /* ignore */
    }
    void Promise.resolve().then(() => {
      setUsername(buka);
      if (recent) {
        setError("Halaman tidak bisa dibuka. Pastikan cookie tidak diblokir di browser ini, lalu coba lagi.");
      } else {
        void handleCheck(undefined, buka);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitPin = async (value: string) => {
    if (value.length !== 4) {
      setError("PIN terdiri dari 4 angka.");
      return;
    }
    setLoading(true);
    setError(null);
    router.prefetch(`/${clean}`);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: clean, pin: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.attemptsLeft !== undefined) setAttemptsLeft(data.attemptsLeft);
        throw new Error(data.error || "PIN salah.");
      }
      openPage();
    } catch (err) {
      setError(err instanceof Error ? err.message : "PIN salah.");
      setPin("");
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (pin.length > 0 && pin.length < 4) {
      setError("Lengkapi PIN menjadi 4 angka, atau kosongkan.");
      return;
    }
    setLoading(true);
    setError(null);
    router.prefetch(`/${clean}`);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: clean, pin: pin.length === 4 ? pin : null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Halaman tidak bisa dibuat.");
      if (data.recoveryCode) {
        setRecoveryCode(data.recoveryCode);
        setCodeSaved(false);
        setStep("recovery-code");
        setLoading(false);
      } else {
        openPage();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Halaman tidak bisa dibuat.");
      setLoading(false);
    }
  };

  const handleRecovery = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: clean, recoveryCode: recoveryInput, newPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        const left = typeof data.attemptsLeft === "number" && data.attemptsLeft > 0 ? ` Sisa ${data.attemptsLeft} percobaan.` : "";
        throw new Error((data.error || "Kode pemulihan tidak cocok.") + left);
      }
      if (data.recoveryCode) {
        // Recovering issues a fresh code and invalidates the old one — the user must see it.
        setRecoveryCode(data.recoveryCode);
        setCodeSaved(false);
        setCodeReplacesOld(true);
        setStep("recovery-code");
        setLoading(false);
      } else {
        openPage();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kode pemulihan tidak cocok.");
      setLoading(false);
    }
  };

  const copyCode = async () => {
    if (!recoveryCode) return;
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Tidak bisa menyalin otomatis", { description: "Catat kodenya secara manual." });
    }
  };

  const heroError = step === "idle" ? error : null;

  return (
    <section
      id="mulai"
      aria-labelledby="hero-title"
      className="relative mx-auto grid w-full max-w-[1120px] grid-cols-[minmax(0,1fr)] items-center gap-14 px-4 pb-16 pt-8 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12 lg:pb-24 lg:pt-16"
    >
      <div className="flex flex-col">
        <h1
          id="hero-title"
          className="font-display text-[2.6rem] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[3.6rem] lg:text-[4.1rem] text-balance"
        >
          Cetak tugas di fotokopian{" "}
          <span className="marker [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">tanpa buka WhatsApp.</span>
        </h1>
        <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-muted-foreground text-pretty">
          Taruh file di halamanmu sendiri, lalu buka dari komputer mana pun cukup dengan namanya. Secara bawaan, file
          hilang otomatis setelah 24 jam.
        </p>

        <form onSubmit={handleCheck} noValidate className="mt-8 w-full max-w-[560px]">
          <label htmlFor="room-input" className="mb-2 block text-sm font-semibold">
            Nama halamanmu
          </label>
          <div
            className={cn(
              "group flex flex-col gap-2 rounded-2xl border-2 bg-surface p-2 transition-[border-color,box-shadow] duration-150 sm:flex-row sm:items-center",
              heroError
                ? "border-danger ring-4 ring-danger/10"
                : "border-input/70 shadow-md focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15"
            )}
          >
            <div className="flex min-w-0 flex-1 items-baseline px-3 py-2 sm:py-0" onClick={() => inputRef.current?.focus()}>
              <span className="shrink-0 select-none font-display text-xl font-semibold tracking-[-0.02em] text-subtle-foreground sm:text-2xl">
                wert.web.id/
              </span>
              <input
                ref={inputRef}
                id="room-input"
                name="username"
                type="text"
                autoFocus
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                maxLength={20}
                value={username}
                aria-invalid={heroError ? true : undefined}
                aria-describedby="room-help"
                onChange={(e) => {
                  const raw = e.target.value;
                  // Spaces become "-", capitals become lowercase, anything else is dropped.
                  const val = raw.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "").slice(0, 20);
                  setUsername(val);
                  // Keep the hint once shown, until the field is cleared, so it doesn't flicker.
                  setAdjusted((prev) => (val === "" ? false : prev || raw !== val));
                  if (error) setError(null);
                  if (val.length >= 3) router.prefetch(`/${val}`);
                }}
                placeholder="namamu"
                className="ml-0.5 w-full min-w-0 bg-transparent p-0 font-display text-xl font-semibold tracking-[-0.02em] text-foreground outline-none placeholder:text-subtle-foreground/45 sm:text-2xl"
              />
              {formatOk && <Check className="ml-1 size-5 shrink-0 self-center text-brand-text animate-pop-in" aria-hidden />}
            </div>
            <Button type="submit" variant="primary" size="xl" loading={loading && step === "idle"} className="sm:h-13 sm:px-6">
              {!(loading && step === "idle") && (
                <>
                  Buka halaman
                  <ArrowRight aria-hidden />
                </>
              )}
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-1">
            <p
              id="room-help"
              aria-live="polite"
              className={cn(
                "min-w-0 flex-1 basis-64 pt-2 text-[13px]",
                heroError ? "text-danger-text font-medium" : "text-muted-foreground"
              )}
            >
              {heroError ??
                (adjusted ? "Spasi & huruf besar disesuaikan otomatis." : "Nama baru langsung dibuat · 3–20 karakter")}
            </p>
            <button
              type="button"
              onClick={() => {
                setUsername(randomName());
                setAdjusted(false);
                setError(null);
                inputRef.current?.focus();
              }}
              className="pressable -mr-2 inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-brand-text hover:bg-brand-subtle"
            >
              <Dices className="size-4" aria-hidden />
              Acak nama
            </button>
          </div>
        </form>

        <ul className="mt-7 flex flex-wrap gap-2 text-[13px] font-medium text-muted-foreground">
          {[
            { Icon: UserRound, t: "Tanpa email & nomor HP" },
            { Icon: Clock, t: "Hilang otomatis 24 jam" },
            { Icon: Lock, t: "Kunci dengan PIN 4 angka" },
          ].map(({ Icon, t }) => (
            <li key={t} className="flex items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 py-1.5">
              <Icon className="size-4 text-brand-text" aria-hidden /> {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative flex justify-center lg:justify-end">
        <ProductPreview username={clean} ready={formatOk} />
      </div>

      {/* ---------- PIN ---------- */}
      <Dialog
        open={step === "pin"}
        onClose={resetFlow}
        size="sm"
        dismissible={!loading}
        icon={
          <span className="grid size-10 place-items-center rounded-xl bg-brand-subtle text-brand-subtle-foreground">
            <Lock className="size-5" />
          </span>
        }
        title="Masukkan PIN"
        description={
          <>
            Halaman <strong className="font-semibold text-foreground">wert.web.id/{clean}</strong> dikunci dengan PIN.
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPin(pin);
          }}
          className="flex flex-col items-center gap-4 pb-1 pt-2"
        >
          <PinInput
            value={pin}
            onChange={(v) => {
              setPin(v);
              if (error) setError(null);
            }}
            onComplete={submitPin}
            autoFocus
            disabled={loading}
            invalid={Boolean(error)}
            aria-label="PIN 4 angka"
            aria-describedby="pin-status"
          />
          <div id="pin-status" aria-live="polite" className="min-h-5 text-center text-[13px]">
            {loading ? (
              <span className="text-muted-foreground">Memeriksa PIN…</span>
            ) : error ? (
              <span className="font-medium text-danger-text">
                {error}
                {attemptsLeft !== null && ` Sisa ${attemptsLeft} percobaan.`}
              </span>
            ) : (
              <span className="text-muted-foreground">Halaman terbuka otomatis setelah 4 angka.</span>
            )}
          </div>
          <div className="flex w-full items-center justify-between border-t border-border pt-3 text-sm">
            <Button variant="link" onClick={resetFlow} className="text-muted-foreground!">
              Ganti nama halaman
            </Button>
            <Button
              variant="link"
              onClick={() => {
                setError(null);
                setStep("recovery");
              }}
            >
              Lupa PIN?
            </Button>
          </div>
        </form>
      </Dialog>

      {/* ---------- REGISTER ---------- */}
      <Dialog
        open={step === "register"}
        onClose={resetFlow}
        size="sm"
        dismissible={!loading}
        title="Buat halaman baru"
        description={
          <>
            <strong className="font-semibold text-foreground">wert.web.id/{clean}</strong> masih kosong dan bisa kamu pakai.
          </>
        }
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={resetFlow} disabled={loading}>
              Batal
            </Button>
            <Button variant="primary" size="lg" onClick={handleRegister} loading={loading} className="sm:min-w-[180px]">
              {pin.length === 4 ? "Buat dengan PIN" : "Buat halaman"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-surface-muted p-4">
            <p id="reg-pin-label" className="text-sm font-semibold">
              Kunci dengan PIN <span className="font-normal text-muted-foreground">(opsional)</span>
            </p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              Tanpa PIN, siapa pun yang tahu namanya bisa membuka halamanmu.
            </p>
            <div className="mt-3.5">
              <PinInput
                value={pin}
                onChange={(v) => {
                  setPin(v);
                  if (error) setError(null);
                }}
                size="md"
                aria-label="PIN 4 angka (opsional)"
                aria-describedby="reg-pin-note"
              />
            </div>
            <p id="reg-pin-note" className="mt-3 flex items-start gap-1.5 text-[12.5px] text-muted-foreground">
              <ShieldCheck className="mt-px size-4 shrink-0 text-brand-text" aria-hidden />
              PIN disimpan dalam bentuk acak (hash), bukan angka aslinya.
            </p>
          </div>
          {error && <InlineAlert>{error}</InlineAlert>}
        </div>
      </Dialog>

      {/* ---------- RECOVERY CODE (shown once) ---------- */}
      <Dialog
        open={step === "recovery-code"}
        onClose={() => undefined}
        dismissible={false}
        hideClose
        size="sm"
        icon={
          <span className="grid size-10 place-items-center rounded-xl bg-highlight-subtle text-highlight-foreground">
            <KeyRound className="size-5" />
          </span>
        }
        title="Simpan kode pemulihan"
        description={
          codeReplacesOld
            ? "PIN sudah diganti. Kode pemulihan lama tidak berlaku lagi — simpan kode baru ini, karena hanya tampil sekali."
            : "Kode ini hanya tampil sekali. Pakai untuk mengganti PIN kalau kamu lupa — kami tidak menyimpan email."
        }
        footer={
          <Button variant="primary" size="lg" disabled={!codeSaved} onClick={() => openPage()} className="w-full sm:w-auto">
            Buka halamanku
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border-strong/60 bg-surface-muted px-4 py-3.5">
            <code className="font-mono text-lg font-bold tracking-[0.12em]">{recoveryCode}</code>
            <Button size="sm" variant="secondary" onClick={copyCode} icon={copied ? <Check /> : <Copy />}>
              {copied ? "Tersalin" : "Salin"}
            </Button>
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={codeSaved}
              onChange={(e) => setCodeSaved(e.target.checked)}
              className="mt-0.5 size-[18px] shrink-0 accent-[var(--primary-strong)]"
            />
            <span>Sudah kucatat atau kufoto di HP.</span>
          </label>
        </div>
      </Dialog>

      {/* ---------- RECOVERY ---------- */}
      <Dialog
        open={step === "recovery"}
        onClose={() => {
          setError(null);
          setStep("pin");
        }}
        size="sm"
        dismissible={!loading}
        title="Ganti PIN dengan kode pemulihan"
        description="Masukkan kode yang kamu dapat saat memasang PIN, lalu buat PIN baru."
      >
        <form onSubmit={handleRecovery} className="flex flex-col gap-4">
          <Field label="Kode pemulihan" htmlFor="recovery-code">
            <Input
              id="recovery-code"
              required
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="WERT-XXXX-XXXX"
              value={recoveryInput}
              onChange={(e) => setRecoveryInput(e.target.value.toUpperCase())}
              className="font-mono tracking-wider"
              data-autofocus
            />
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">PIN baru</span>
            <PinInput value={newPin} onChange={setNewPin} size="md" aria-label="PIN baru 4 angka" />
          </div>
          {error && <InlineAlert>{error}</InlineAlert>}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={loading}
            disabled={!recoveryInput || newPin.length !== 4}
          >
            Ganti PIN & buka halaman
          </Button>
          <div className="border-t border-border pt-3 text-[13px] text-muted-foreground">
            Kode pemulihan juga hilang? Tanpa kode itu, halaman ini tidak bisa dibuka lagi.{" "}
            <Button
              variant="link"
              className="text-[13px]!"
              onClick={() => {
                setUsername("");
                resetFlow();
              }}
            >
              Buat halaman dengan nama lain
            </Button>
            <span className="mt-1 block text-subtle-foreground">
              File di halaman lama tetap hilang sendiri sesuai jadwal, dan namanya bebas lagi setelah 30 hari tidak dipakai.
            </span>
          </div>
        </form>
      </Dialog>

    </section>
  );
}
