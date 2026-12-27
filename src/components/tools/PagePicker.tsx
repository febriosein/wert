"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/field";
import { ToolError } from "@/lib/tools/ops/errors";
import { formatPages, parsePages } from "@/lib/tools/ops/pages";
import { Choice } from "./controls";

export interface PagePicker {
  /** 0-based. */
  picked: Set<number>;
  text: string;
  error: string | null;
  choose: (pages: Iterable<number>) => void;
  type: (text: string) => void;
  /** Chooses all pages that pass a test. */
  every: (test: (page: number) => boolean) => void;
}

const all = (total: number) => Array.from({ length: total }, (_, i) => i);

/** A choice of pages that can be typed ("1-3, 7") as well as clicked. */
export function usePagePicker(total: number, first: "semua" | "kosong"): PagePicker {
  const [picked, setPicked] = useState<Set<number>>(() => new Set(first === "semua" ? all(total) : []));
  const [text, setText] = useState(() => formatPages([...picked]));
  const [error, setError] = useState<string | null>(null);

  const choose = (pages: Iterable<number>) => {
    const next = new Set(pages);
    setPicked(next);
    setText(formatPages([...next]));
    setError(null);
  };
  const type = (value: string) => {
    setText(value);
    if (!value.trim()) {
      setPicked(new Set());
      setError(null);
      return;
    }
    try {
      setPicked(new Set(parsePages(value, total)));
      setError(null);
    } catch (err) {
      setError(err instanceof ToolError ? err.message : null);
    }
  };
  return { picked, text, error, choose, type, every: (test) => choose(all(total).filter(test)) };
}

export function PageField({ picker, label, hint = "Contoh: 1-3, 7." }: { picker: PagePicker; label: string; hint?: string }) {
  return (
    <Field label={label} htmlFor="halaman" hint={hint} error={picker.error}>
      <Input
        id="halaman"
        value={picker.text}
        onChange={(e) => picker.type(e.target.value)}
        placeholder="1-3, 7"
        autoComplete="off"
        aria-invalid={!!picker.error}
        aria-describedby={picker.error ? "halaman-error" : "halaman-hint"}
        className="h-10"
      />
    </Field>
  );
}

type Scope = "semua" | "pertama" | "pilih";

/** Which pages an addition goes on: all, just the first, or a typed list. */
export function usePageScope(total: number) {
  const [scope, setScope] = useState<Scope>("semua");
  const picker = usePagePicker(total, "kosong");
  const pages = scope === "semua" ? all(total) : scope === "pertama" ? [0] : [...picker.picked].sort((a, b) => a - b);
  const blocked = scope !== "pilih" ? null : picker.error ? "Perbaiki dulu nomor halamannya." : pages.length === 0 ? "Tulis dulu halamannya, misalnya 1-3, 7." : null;
  return { scope, setScope, picker, pages, blocked };
}

export function PageScopeField({ legend, scope }: { legend: string; scope: ReturnType<typeof usePageScope> }) {
  return (
    <div className="space-y-2">
      <Choice<Scope>
        legend={legend}
        columns={3}
        value={scope.scope}
        onChange={scope.setScope}
        options={[
          { value: "semua", label: "Semua" },
          { value: "pertama", label: "Pertama" },
          { value: "pilih", label: "Pilih" },
        ]}
      />
      {scope.scope === "pilih" && <PageField picker={scope.picker} label="Nomor halaman" />}
    </div>
  );
}
