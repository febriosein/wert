"use client";

import { use, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Unlock, Clock, HardDrive, Trash2, KeyRound, Copy, Check, Sun, Moon } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PinInput } from "@/components/ui/pin-input";
import { Switch } from "@/components/ui/switch";
import { Field, Input, InlineAlert } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { logoutAndLeave, reopenViaHome, setTheme, type ThemeChoice } from "@/lib/client-session";
import { useThemeValue } from "@/hooks/useClientStore";
import { cn, formatBytes } from "@/lib/utils";

interface PageProps {
  params: Promise<{ username: string }>;
}

interface SettingsData {
  /** Page the session belongs to (from /api/settings). */
  username: string;
  hasPin: boolean;
  autoDeleteEnabled: boolean;
  filesCount: number;
  /** null: this page has no limit on the number of files and links */
  maxFiles: number | null;
  totalSizeBytes: number;
  maxSizeBytes: number;
}

const settingsCache: Record<string, SettingsData> = {};

type PinMode = "idle" | "set" | "change" | "remove";

export default function SettingsPage({ params }: PageProps) {
  const { username: raw } = use(params);
  const username = raw.toLowerCase();
  const toast = useToast();

  const [data, setData] = useState<SettingsData | null>(() => settingsCache[username] ?? null);

  const [pinMode, setPinMode] = useState<PinMode>("idle");
  const [pinA, setPinA] = useState("");
  const [pinB, setPinB] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaving, setPinSaving] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [codeSaved, setCodeSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const [confirmAutoDelete, setConfirmAutoDelete] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteName, setDeleteName] = useState("");
  const [deletePin, setDeletePin] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const theme = useThemeValue();

  const load = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.status === 401) {
        reopenViaHome(username);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as SettingsData;
        // The API answers for the session's page. If that is another page than the URL names,
        // its settings (and "delete page") must not appear under this name.
        if (String(json.username ?? "").toLowerCase() !== username) {
          reopenViaHome(username);
          return;
        }
        settingsCache[username] = json;
        setData(json);
      }
    } catch {
      /* keep cached */
    }
  };

  useEffect(() => {
    // Deferred so state updates happen after the fetch, not during the effect.
    void Promise.resolve().then(load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username]);

  const update = (next: SettingsData) => {
    settingsCache[username] = next;
    setData(next);
  };

  /**
   * Every settings write names the page on screen. The server answers 409 when this browser is
   * now signed in to another page (e.g. from another tab); then reopen this page properly
   * instead of changing or deleting the wrong one.
   */
  const send = async (url: string, method: "PATCH" | "POST", body: Record<string, unknown>) => {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, page: username }),
    });
    if (res.status === 409) reopenViaHome(username);
    return res;
  };

  const setAutoDelete = async (enabled: boolean) => {
    if (!data) return;
    const previous = data;
    update({ ...data, autoDeleteEnabled: enabled });
    setConfirmAutoDelete(false);
    try {
      const res = await send("/api/settings", "PATCH", { autoDeleteEnabled: enabled });
      if (!res.ok) throw new Error();
      toast.success(enabled ? "Hapus otomatis 24 jam dinyalakan" : "Hapus otomatis dimatikan");
    } catch {
      update(previous);
      toast.error("Pengaturan tidak tersimpan", { description: "Periksa koneksi lalu coba lagi." });
    }
  };

  const openPin = (mode: PinMode) => {
    setPinMode(mode);
    setPinA("");
    setPinB("");
    setPinError(null);
  };

  const submitPin = async (e: FormEvent) => {
    e.preventDefault();
    const body: Record<string, string> = { action: pinMode };
    if (pinMode === "set") body.pin = pinA;
    if (pinMode === "change") Object.assign(body, { oldPin: pinA, newPin: pinB });
    if (pinMode === "remove") body.currentPin = pinA;

    setPinSaving(true);
    setPinError(null);
    try {
      const res = await send("/api/settings/pin", "POST", body);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "PIN tidak bisa disimpan.");
      if (json.recoveryCode) {
        setRecoveryCode(json.recoveryCode);
        setCodeSaved(false);
      } else {
        toast.success(json.message || "PIN diperbarui");
      }
      setPinMode("idle");
      void load();
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "PIN tidak bisa disimpan.");
    } finally {
      setPinSaving(false);
    }
  };

  const wipeFiles = async () => {
    setWiping(true);
    try {
      const res = await send("/api/settings", "PATCH", { action: "delete_all_files" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      toast.success("Semua file dihapus");
      setConfirmWipe(false);
      void load();
    } catch (err) {
      toast.error("Gagal menghapus file", { description: err instanceof Error ? err.message : undefined });
    } finally {
      setWiping(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await send("/api/settings", "PATCH", { action: "delete_account", pin: deletePin });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Halaman tidak bisa dihapus.");
      await logoutAndLeave();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Halaman tidak bisa dihapus.");
      setDeleting(false);
    }
  };

  const filePct = data?.maxFiles ? Math.min(100, Math.round((data.filesCount / data.maxFiles) * 100)) : 0;
  const sizePct = data ? Math.min(100, Math.round((data.totalSizeBytes / (data.maxSizeBytes || 1)) * 100)) : 0;
  const pinValid = pinMode === "change" ? pinA.length === 4 && pinB.length === 4 : pinA.length === 4;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar username={username} />

      <main className="mx-auto w-full max-w-[720px] flex-1 px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
        <Link
          href={`/${username}`}
          prefetch
          className="-ml-2 inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          File tugasmu
        </Link>
        <h1 className="mt-3 font-display text-[2rem] font-bold leading-tight tracking-[-0.03em] sm:text-[2.5rem]">Pengaturan</h1>
        <p className="mt-1 text-muted-foreground">
          Halaman <span className="font-semibold text-foreground">wert.web.id/{username}</span>
        </p>

        {!data ? (
          <div className="mt-8 space-y-4" aria-busy aria-label="Memuat pengaturan">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-surface-sunken" />
            ))}
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-6">
            {/* Security & privacy */}
            <Group title="Keamanan">
              <Row
                icon={data.hasPin ? <Lock /> : <Unlock />}
                iconTone={data.hasPin ? "brand" : "warning"}
                title="PIN 4 angka"
                status={
                  data.hasPin ? (
                    <Status tone="brand">Aktif</Status>
                  ) : (
                    <Status tone="warning">Belum dipasang</Status>
                  )
                }
                description={
                  data.hasPin
                    ? "Halaman hanya bisa dibuka dengan PIN. Setelah 5 kali salah, halaman dikunci 15 menit."
                    : "Siapa pun yang tahu nama halamanmu bisa membukanya. Pasang PIN supaya lebih aman di fotokopian."
                }
                action={
                  pinMode === "idle" &&
                  (data.hasPin ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => openPin("change")}>
                        Ubah
                      </Button>
                      <Button size="sm" variant="danger-soft" onClick={() => openPin("remove")}>
                        Lepas
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="primary" onClick={() => openPin("set")}>
                      Pasang PIN
                    </Button>
                  ))
                }
              >
                {pinMode !== "idle" && (
                  <form onSubmit={submitPin} className="mt-4 rounded-xl border border-border bg-surface-muted p-4">
                    <div className="flex flex-col gap-5 sm:flex-row sm:gap-8">
                      <div className="flex flex-col gap-2">
                        <span className="text-sm font-semibold">
                          {pinMode === "set" ? "PIN baru" : pinMode === "change" ? "PIN lama" : "PIN saat ini"}
                        </span>
                        <PinInput
                          value={pinA}
                          onChange={(v) => {
                            setPinA(v);
                            setPinError(null);
                          }}
                          size="md"
                          autoFocus
                          invalid={Boolean(pinError)}
                          aria-label={pinMode === "set" ? "PIN baru" : pinMode === "change" ? "PIN lama" : "PIN saat ini"}
                        />
                      </div>
                      {pinMode === "change" && (
                        <div className="flex flex-col gap-2">
                          <span className="text-sm font-semibold">PIN baru</span>
                          <PinInput
                            value={pinB}
                            onChange={(v) => {
                              setPinB(v);
                              setPinError(null);
                            }}
                            size="md"
                            aria-label="PIN baru"
                          />
                        </div>
                      )}
                    </div>
                    {pinMode === "remove" && (
                      <p className="mt-3 text-[13px] text-muted-foreground">
                        Tanpa PIN, halamanmu bisa dibuka siapa pun yang tahu namanya.
                      </p>
                    )}
                    {pinError && <InlineAlert className="mt-4">{pinError}</InlineAlert>}
                    <div className="mt-4 flex gap-2">
                      <Button
                        type="submit"
                        size="md"
                        variant={pinMode === "remove" ? "danger" : "primary"}
                        loading={pinSaving}
                        disabled={!pinValid}
                      >
                        {pinMode === "set" ? "Pasang PIN" : pinMode === "change" ? "Simpan PIN baru" : "Lepas PIN"}
                      </Button>
                      <Button size="md" variant="ghost" onClick={() => setPinMode("idle")} disabled={pinSaving}>
                        Batal
                      </Button>
                    </div>
                  </form>
                )}
              </Row>

              <Row
                icon={<Clock />}
                iconTone="brand"
                title="Hapus otomatis setelah 24 jam"
                description="Berlaku untuk file baru. Kamu tetap bisa memperpanjang atau mematikannya per file dari menu ⋯."
                labelId="autodelete-title"
                action={
                  <Switch
                    checked={data.autoDeleteEnabled}
                    onCheckedChange={(on) => (on ? setConfirmAutoDelete(true) : void setAutoDelete(false))}
                    aria-labelledby="autodelete-title"
                  />
                }
              />
            </Group>

            {/* Storage */}
            <Group title="Penyimpanan">
              <Row icon={<HardDrive />} title="Ruang terpakai" description={`${formatBytes(data.totalSizeBytes)} dari ${formatBytes(data.maxSizeBytes)}`}>
                <Meter value={sizePct} label="Ruang terpakai" />
              </Row>
              {data.maxFiles == null ? (
                <Row icon={<HardDrive />} title="Jumlah item" description={`${data.filesCount} file dan tautan · tanpa batas jumlah`} />
              ) : (
                <Row icon={<HardDrive />} title="Jumlah item" description={`${data.filesCount} dari ${data.maxFiles} file dan tautan`}>
                  <Meter value={filePct} label="Jumlah item" />
                </Row>
              )}
            </Group>

            {/* Appearance */}
            <Group title="Tampilan">
              <Row
                icon={theme === "dark" ? <Moon /> : <Sun />}
                title="Tema"
                description="Disimpan di browser ini saja."
                action={
                  <div role="group" aria-label="Tema" className="flex rounded-lg border border-border bg-surface-muted p-0.5">
                    {(["light", "dark"] as ThemeChoice[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={theme === t}
                        onClick={() => {
                          setTheme(t);
                        }}
                        className={cn(
                          "h-8 rounded-md px-3 text-sm font-medium",
                          theme === t ? "bg-surface text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {t === "light" ? "Terang" : "Gelap"}
                      </button>
                    ))}
                  </div>
                }
              />
            </Group>

            {/* Danger zone */}
            <Group title="Hapus data" tone="danger">
              <Row
                icon={<Trash2 />}
                iconTone="danger"
                title="Hapus semua file"
                description="Semua file dan tautan di halaman ini dihapus sekaligus."
                action={
                  <Button size="sm" variant="secondary" className="text-danger-text" onClick={() => setConfirmWipe(true)}>
                    Hapus semua
                  </Button>
                }
              />
              <Row
                icon={<Trash2 />}
                iconTone="danger"
                title="Hapus halaman"
                description={`Nama @${username}, semua file, dan PIN dihapus. Nama ini lalu bisa dipakai orang lain.`}
                action={
                  <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
                    Hapus halaman
                  </Button>
                }
              />
            </Group>

            <p className="text-center text-[13px] text-subtle-foreground">Perubahan tersimpan otomatis.</p>
          </div>
        )}
      </main>

      {/* Recovery code (shown once) */}
      <Dialog
        open={Boolean(recoveryCode)}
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
        description="Kode ini hanya tampil sekali. Pakai untuk mengganti PIN kalau kamu lupa."
        footer={
          <Button variant="primary" size="lg" disabled={!codeSaved} onClick={() => setRecoveryCode(null)}>
            Selesai
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border-strong/60 bg-surface-muted px-4 py-3.5">
            <code className="font-mono text-lg font-bold tracking-[0.12em]">{recoveryCode}</code>
            <Button
              size="sm"
              variant="secondary"
              icon={copied ? <Check /> : <Copy />}
              onClick={async () => {
                if (!recoveryCode) return;
                try {
                  await navigator.clipboard.writeText(recoveryCode);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {
                  /* ignore */
                }
              }}
            >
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

      {/* Turn auto-delete back on */}
      <Dialog
        open={confirmAutoDelete}
        onClose={() => setConfirmAutoDelete(false)}
        size="sm"
        title="Nyalakan hapus otomatis?"
        description="File yang ada sekarang akan terhapus 24 jam dari saat ini, kecuali kamu memperpanjangnya."
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => setConfirmAutoDelete(false)}>
              Batal
            </Button>
            <Button variant="primary" size="lg" onClick={() => void setAutoDelete(true)}>
              Nyalakan
            </Button>
          </>
        }
      />

      {/* Wipe files */}
      <Dialog
        open={confirmWipe}
        onClose={() => setConfirmWipe(false)}
        role="alertdialog"
        size="sm"
        dismissible={!wiping}
        title="Hapus semua file?"
        description={`${data?.filesCount ?? 0} item akan dihapus dan tidak bisa dikembalikan. Halaman dan PIN-mu tetap ada.`}
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => setConfirmWipe(false)} disabled={wiping}>
              Batal
            </Button>
            <Button variant="danger" size="lg" loading={wiping} onClick={wipeFiles} icon={<Trash2 />}>
              Hapus semua
            </Button>
          </>
        }
      />

      {/* Delete page */}
      <Dialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteName("");
          setDeletePin("");
          setDeleteError(null);
        }}
        role="alertdialog"
        size="sm"
        dismissible={!deleting}
        title={`Hapus halaman @${username}?`}
        description="Semua file, PIN, dan nama halaman dihapus permanen. Tindakan ini tidak bisa dibatalkan."
        footer={
          <>
            <Button variant="ghost" size="lg" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="lg"
              loading={deleting}
              disabled={deleteName !== username || (data?.hasPin && deletePin.length !== 4)}
              onClick={deleteAccount}
            >
              Hapus halaman
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={<>Ketik <span className="font-mono">{username}</span> untuk memastikan</>} htmlFor="confirm-name">
            <Input
              id="confirm-name"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              value={deleteName}
              onChange={(e) => setDeleteName(e.target.value.toLowerCase())}
              data-autofocus
            />
          </Field>
          {data?.hasPin && (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">PIN</span>
              <PinInput value={deletePin} onChange={setDeletePin} size="md" aria-label="PIN" />
            </div>
          )}
          {deleteError && <InlineAlert>{deleteError}</InlineAlert>}
        </div>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Group({ title, tone, children }: { title: string; tone?: "danger"; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className={cn("mb-2 px-1 text-sm font-semibold", tone === "danger" ? "text-danger-text" : "text-muted-foreground")}>
        {title}
      </h2>
      <div
        className={cn(
          "divide-y divide-border overflow-hidden rounded-xl border bg-surface shadow-xs",
          tone === "danger" ? "border-danger/30" : "border-border"
        )}
      >
        {children}
      </div>
    </section>
  );
}

function Row({
  icon,
  iconTone,
  title,
  status,
  description,
  action,
  children,
  labelId,
}: {
  icon: ReactNode;
  iconTone?: "brand" | "warning" | "danger";
  title: string;
  status?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  labelId?: string;
}) {
  return (
    <div className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 gap-3.5">
          <span
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-[18px]",
              iconTone === "brand" && "bg-brand-subtle text-brand-subtle-foreground",
              iconTone === "warning" && "bg-warning-subtle text-warning-text",
              iconTone === "danger" && "bg-danger-subtle text-danger-text",
              !iconTone && "bg-surface-muted text-muted-foreground"
            )}
            aria-hidden
          >
            {icon}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 id={labelId} className="font-semibold">
                {title}
              </h3>
              {status}
            </div>
            {description && <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0 pl-[3.125rem] sm:pl-0">{action}</div>}
      </div>
      {children && <div className="sm:pl-[3.125rem]">{children}</div>}
    </div>
  );
}

function Status({ tone, children }: { tone: "brand" | "warning"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-semibold",
        tone === "brand" ? "bg-brand-subtle text-brand-subtle-foreground" : "bg-warning-subtle text-warning-text"
      )}
    >
      {children}
    </span>
  );
}

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="mt-3 h-2 overflow-hidden rounded-full bg-surface-sunken"
    >
      <div
        className={cn("h-full rounded-full", value >= 95 ? "bg-danger" : value >= 80 ? "bg-warning-solid" : "bg-primary")}
        style={{ width: `${Math.max(2, value)}%` }}
      />
    </div>
  );
}
