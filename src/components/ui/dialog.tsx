"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { useIsClient } from "@/hooks/useClientStore";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { IconButton } from "./button";

// Module-level stack so Escape / focus trapping only applies to the topmost dialog.
const dialogStack: string[] = [];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  role?: "dialog" | "alertdialog";
  /** When false, clicking the backdrop and pressing Escape do nothing (e.g. while saving). */
  dismissible?: boolean;
  hideClose?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
  bodyClassName?: string;
  /** Render as a bottom sheet on small screens (default true). */
  sheetOnMobile?: boolean;
}

const sizeClasses = {
  sm: "sm:max-w-[420px]",
  md: "sm:max-w-[520px]",
  lg: "sm:max-w-[680px]",
  xl: "sm:max-w-[1040px]",
  full: "sm:max-w-[min(1200px,100%)]",
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  icon,
  children,
  footer,
  size = "md",
  role = "dialog",
  dismissible = true,
  hideClose,
  initialFocusRef,
  className,
  bodyClassName,
  sheetOnMobile = true,
}: DialogProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const descId = `${id}-desc`;
  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = useIsClient();
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);

  useEffect(() => {
    onCloseRef.current = onClose;
    dismissibleRef.current = dismissible;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogStack.push(id);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Initial focus
    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const target =
        initialFocusRef?.current ||
        panel.querySelector<HTMLElement>("[data-autofocus]") ||
        panel.querySelector<HTMLElement>(`[data-dialog-body] :is(${FOCUSABLE})`) ||
        panel.querySelector<HTMLElement>(`[data-dialog-footer] :is(${FOCUSABLE})`) ||
        panel;
      target.focus({ preventScroll: true });
    }, 20);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1] !== id) return;
      if (e.key === "Escape") {
        if (dismissibleRef.current) {
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (el) => el.offsetParent !== null || el === document.activeElement
        );
        if (nodes.length === 0) {
          e.preventDefault();
          return;
        }
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      const idx = dialogStack.lastIndexOf(id);
      if (idx >= 0) dialogStack.splice(idx, 1);
      if (dialogStack.length === 0) document.body.style.overflow = originalOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open, id, initialFocusRef]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-6">
      <div
        aria-hidden
        className="absolute inset-0 bg-overlay backdrop-blur-[2px] animate-fade-in"
        onClick={() => dismissible && onClose()}
      />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "relative w-full bg-surface text-foreground shadow-lg border border-border flex flex-col outline-none",
          "max-h-[92dvh] sm:max-h-[min(860px,calc(100dvh-3rem))]",
          sheetOnMobile
            ? "rounded-t-3xl sm:rounded-2xl animate-sheet-in sm:animate-dialog-in"
            : "mx-3 mb-3 sm:m-0 rounded-2xl animate-dialog-in",
          sizeClasses[size],
          className
        )}
      >
        {sheetOnMobile && (
          <div aria-hidden className="sm:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-border-strong/40" />
        )}

        {(title || !hideClose) && (
          <div className={cn("flex items-start gap-3 px-5 sm:px-6", title ? "pt-4 sm:pt-6 pb-1" : "pt-3")}>
            {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
            <div className="flex-1 min-w-0">
              {title && (
                <h2 id={titleId} className="font-display text-xl font-bold tracking-[-0.01em] leading-snug">
                  {title}
                </h2>
              )}
              {description && (
                <div id={descId} className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  {description}
                </div>
              )}
            </div>
            {!hideClose && (
              <IconButton label="Tutup" size="sm" onClick={onClose} disabled={!dismissible} className="-mr-2 -mt-0.5">
                <X />
              </IconButton>
            )}
          </div>
        )}

        {children != null && children !== false ? (
          <div data-dialog-body className={cn("px-5 sm:px-6 py-4 overflow-y-auto overscroll-contain flex-1 min-h-0", bodyClassName)}>
            {children}
          </div>
        ) : (
          <div className="h-3" />
        )}

        {footer && (
          <div data-dialog-footer className="px-5 sm:px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5 border-t border-border flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
