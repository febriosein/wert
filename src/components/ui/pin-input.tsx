"use client";

import { forwardRef, useState } from "react";
import { cn } from "@/lib/utils";

interface PinInputProps {
  value: string;
  onChange: (value: string) => void;
  /** Fires once the last digit is entered (typed or pasted). */
  onComplete?: (value: string) => void;
  length?: number;
  id?: string;
  autoFocus?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  size?: "md" | "lg";
  "aria-label"?: string;
  "aria-describedby"?: string;
}

/**
 * One native input styled as digit boxes. A single field keeps paste, autofill
 * and screen readers working (unlike one input per digit), and `inputMode=numeric`
 * opens the number pad on phones. Digits are masked to protect against shoulder-surfing.
 */
export const PinInput = forwardRef<HTMLInputElement, PinInputProps>(function PinInput(
  {
    value,
    onChange,
    onComplete,
    length = 4,
    id,
    autoFocus,
    disabled,
    invalid,
    size = "lg",
    ...aria
  },
  ref
) {
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <div className={cn("relative inline-flex gap-2.5 sm:gap-3", disabled && "opacity-60")}>
      {Array.from({ length }).map((_, i) => {
        const filled = i < value.length;
        const isActive = focused && i === activeIndex && value.length < length + 1;
        return (
          <div
            key={i}
            aria-hidden
            className={cn(
              "flex items-center justify-center rounded-xl border bg-surface transition-[border-color,box-shadow] duration-150",
              size === "lg" ? "size-14 sm:size-16" : "size-12",
              invalid
                ? "border-danger ring-2 ring-danger/20"
                : isActive
                  ? "border-ring ring-[3px] ring-ring/25"
                  : "border-input"
            )}
          >
            {filled ? (
              <span className="size-3 rounded-full bg-foreground animate-pop-in" />
            ) : isActive ? (
              <span className="h-6 w-0.5 bg-foreground/70 animate-pulse" />
            ) : null}
          </div>
        );
      })}
      <input
        ref={ref}
        id={id}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        enterKeyHint="go"
        maxLength={length}
        autoFocus={autoFocus}
        disabled={disabled}
        value={value}
        aria-invalid={invalid || undefined}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const next = e.target.value.replace(/\D/g, "").slice(0, length);
          onChange(next);
          if (next.length === length && value.length !== length) onComplete?.(next);
        }}
        className="absolute inset-0 w-full h-full opacity-0 cursor-text text-[16px]"
        {...aria}
      />
    </div>
  );
});
