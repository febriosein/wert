"use client";

import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface ChoiceProps<T extends string> {
  legend: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode; hint?: ReactNode }[];
  columns?: 1 | 2 | 3;
}

/** One choice out of a few, as cards. */
export function Choice<T extends string>({ legend, value, onChange, options, columns = 1 }: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{legend}</legend>
      <div className={cn("grid gap-1.5", columns === 2 && "grid-cols-2", columns === 3 && "grid-cols-3")}>
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex cursor-pointer flex-col justify-center rounded-lg border px-3 py-2 text-sm leading-snug transition-colors duration-150",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
              columns > 1 && "text-center",
              value === o.value ? "border-ring bg-brand-subtle text-brand-subtle-foreground" : "border-border bg-surface hover:border-border-strong/50"
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            <span className="font-medium">{o.label}</span>
            {o.hint && <span className={cn("mt-0.5 text-[13px]", value === o.value ? "opacity-85" : "text-muted-foreground")}>{o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  hint?: ReactNode;
}

/** A number that may be half typed: only valid values are passed on, and leaving the field tidies it. */
export function NumberField({ label, value, onChange, min, max, step = 1, suffix, hint }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const parse = (text: string) => {
    const n = Number(text.replace(",", "."));
    return text.trim() !== "" && Number.isFinite(n) ? n : null;
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode={step < 1 ? "decimal" : "numeric"}
          value={draft ?? String(value).replace(".", ",")}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = parse(e.target.value);
            if (n !== null && n >= min && n <= max) onChange(step >= 1 ? Math.round(n) : n);
          }}
          onBlur={() => {
            const n = draft === null ? null : parse(draft);
            if (n !== null) onChange(Math.min(max, Math.max(min, step >= 1 ? Math.round(n) : n)));
            setDraft(null);
          }}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn("h-10 tabular", suffix && "pr-14")}
        />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{suffix}</span>}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-[13px] leading-snug text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SliderField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix = "",
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="tabular text-muted-foreground">
          {value}
          {suffix}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value}${suffix}`}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 w-full accent-[var(--primary-strong)]"
      />
    </div>
  );
}

/**
 * A password for a file. Hidden with a text style instead of type="password", so that the browser
 * doesn't offer to remember it: this is often a computer that many people use.
 */
export function PasswordField({
  label,
  value,
  onChange,
  visible = false,
  onVisible,
  onEnter,
  hint,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible?: boolean;
  /** Adds a button to show what is typed. */
  onVisible?: (visible: boolean) => void;
  onEnter?: () => void;
  hint?: ReactNode;
  error?: ReactNode;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <div className="relative">
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) onEnter?.();
          }}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={127}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn("h-10", onVisible && "pr-11", !visible && "[-webkit-text-security:disc]")}
        />
        {onVisible && (
          <span className="absolute right-1 top-1/2 -translate-y-1/2">
            <IconButton label={visible ? "Sembunyikan sandi" : "Lihat sandi"} size="sm" onClick={() => onVisible(!visible)}>
              {visible ? <EyeOff /> : <Eye />}
            </IconButton>
          </span>
        )}
      </div>
    </Field>
  );
}

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4", disabled && "opacity-60")}>
      <div className="min-w-0">
        <p id={id} className="text-sm font-semibold">
          {label}
        </p>
        {hint && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{hint}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} aria-labelledby={id} />
    </div>
  );
}

export function SelectField<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (value: T) => void; options: { value: T; label: string }[] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-[16px] hover:border-foreground/60 focus:border-ring focus:outline-none focus:ring-[3px] focus:ring-ring/20 sm:text-[15px]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
