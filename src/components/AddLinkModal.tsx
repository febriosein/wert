"use client";

import { useRef, useState, type FormEvent } from "react";
import { ClipboardPaste, Link2, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, InlineAlert } from "@/components/ui/field";
import { isValidWebUrl, normalizeUrl, getLinkPlatformInfo, getDefaultLinkTitle, type LinkPlatformInfo } from "@/lib/links";

/** Shared form used by the desktop dialog and the phone upload page. */
export function LinkForm({
  endpoint,
  initialUrl = "",
  onSaved,
  onCancel,
  submitLabel = "Simpan tautan",
  autoFocus = true,
}: {
  endpoint: string;
  initialUrl?: string;
  onSaved: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  autoFocus?: boolean;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);

  const normalized = url.trim() ? normalizeUrl(url) : "";
  const platform: LinkPlatformInfo | null = normalized && isValidWebUrl(normalized) ? getLinkPlatformInfo(normalized) : null;
  const isGoogle = platform && ["gdrive", "gdocs", "gsheets", "gslides"].includes(platform.platform);

  const paste = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) {
        setUrl(text);
        setError(null);
      }
    } catch {
      urlRef.current?.focus();
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError("Tempel atau ketik alamat tautannya.");
      urlRef.current?.focus();
      return;
    }
    if (!isValidWebUrl(normalized)) {
      setError("Alamat tautan tidak valid. Contoh: https://drive.google.com/…");
      urlRef.current?.focus();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalized, title: title.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Tautan tidak bisa disimpan.");
      setUrl("");
      setTitle("");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tautan tidak bisa disimpan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Field
        label="Alamat tautan"
        htmlFor="link-url"
        error={error ?? undefined}
        hint={
          platform ? (
            <span className="inline-flex items-center gap-1.5">
              Terdeteksi:
              <span className="rounded-md bg-ft-link-subtle px-1.5 py-0.5 text-xs font-semibold text-ft-link-text">
                {platform.label}
              </span>
            </span>
          ) : (
            "Google Drive, Docs, Canva, Figma, atau situs lain."
          )
        }
      >
        <div className="relative">
          <Input
            ref={urlRef}
            id="link-url"
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus={autoFocus}
            data-autofocus
            placeholder="https://"
            value={url}
            aria-invalid={error ? true : undefined}
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError(null);
            }}
            className="pr-28"
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={paste}
            icon={<ClipboardPaste />}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-brand-text"
          >
            Tempel
          </Button>
        </div>
      </Field>

      <Field label="Judul" htmlFor="link-title" optional>
        <Input
          id="link-title"
          maxLength={100}
          placeholder={normalized ? getDefaultLinkTitle(normalized) : "Contoh: Poster kelompok 3"}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>

      {isGoogle && (
        <InlineAlert tone="warning">
          Pastikan akses berbagi diatur ke <strong>“Siapa saja yang memiliki link”</strong>, supaya tautannya bisa dibuka di
          komputer fotokopi tanpa login Google.
        </InlineAlert>
      )}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button variant="ghost" size="lg" onClick={onCancel} disabled={loading}>
            Batal
          </Button>
        )}
        <Button type="submit" variant="primary" size="lg" loading={loading} icon={<Link2 />}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function AddLinkDialog({
  open,
  onClose,
  onSaved,
  initialUrl = "",
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialUrl?: string;
}) {
  // The dialog unmounts its content when closed, so the form starts fresh on every open.
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      icon={
        <span className="grid size-10 place-items-center rounded-xl bg-ft-link-subtle text-ft-link-text">
          <Link2 className="size-5" />
        </span>
      }
      title="Simpan tautan"
      description="Tautan tampil bersama file-filemu dan bisa dibuka langsung di komputer fotokopi."
    >
      <LinkForm
        endpoint="/api/files/link"
        initialUrl={initialUrl}
        onSaved={() => {
          onSaved();
          onClose();
        }}
        onCancel={onClose}
      />
      <p className="mt-4 flex items-start gap-1.5 text-[12.5px] text-subtle-foreground">
        <Info className="mt-px size-3.5 shrink-0" aria-hidden />
        Tips: tekan Ctrl+V di halaman file untuk langsung menyimpan tautan dari clipboard.
      </p>
    </Dialog>
  );
}
