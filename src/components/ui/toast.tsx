"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  action?: ToastAction;
}

interface ToastOptions {
  description?: string;
  action?: ToastAction;
  duration?: number;
}

interface ToastApi {
  success: (title: string, opts?: ToastOptions) => void;
  error: (title: string, opts?: ToastOptions) => void;
  info: (title: string, opts?: ToastOptions) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

const toneIcon = {
  success: <CheckCircle2 className="size-5 text-brand-text" aria-hidden />,
  error: <AlertCircle className="size-5 text-danger-text" aria-hidden />,
  info: <Info className="size-5 text-muted-foreground" aria-hidden />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (tone: ToastTone, title: string, opts: ToastOptions = {}) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((prev) => [...prev.slice(-2), { id, tone, title, description: opts.description, action: opts.action }]);
      window.setTimeout(() => dismiss(id), opts.duration ?? (tone === "error" ? 7000 : 4500));
    },
    [dismiss]
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (t, o) => push("success", t, o),
      error: (t, o) => push("error", t, o),
      info: (t, o) => push("info", t, o),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed z-[80] inset-x-0 bottom-0 sm:inset-x-auto sm:right-5 sm:bottom-5 flex flex-col items-center sm:items-end gap-2 p-3 sm:p-0 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto w-full sm:w-[380px] max-w-[440px] rounded-xl border border-border bg-surface shadow-lg",
              "flex items-start gap-3 p-3.5 pr-2 animate-toast-in"
            )}
          >
            <div className="mt-px">{toneIcon[t.tone]}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{t.title}</p>
              {t.description && <p className="text-[13px] text-muted-foreground mt-0.5 leading-snug break-words">{t.description}</p>}
            </div>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
                className="shrink-0 h-8 px-3 rounded-md text-[13px] font-semibold text-brand-text hover:bg-brand-subtle"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Tutup notifikasi"
              className="shrink-0 size-8 rounded-md flex items-center justify-center text-subtle-foreground hover:text-foreground hover:bg-surface-muted"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
