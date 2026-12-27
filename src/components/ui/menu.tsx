"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type MenuEntry =
  | {
      type?: "item";
      label: string;
      icon?: ReactNode;
      onSelect?: () => void;
      href?: string;
      external?: boolean;
      tone?: "default" | "danger";
      hint?: string;
    }
  | { type: "separator" }
  | { type: "label"; label: string };

interface MenuProps {
  /** Renders the trigger; spread the given props onto a <button>. */
  trigger: (props: {
    ref: React.Ref<HTMLButtonElement>;
    onClick: () => void;
    "aria-haspopup": "menu";
    "aria-expanded": boolean;
    "aria-controls": string;
  }) => ReactNode;
  items: MenuEntry[];
  align?: "start" | "end";
  width?: number;
}

export function Menu({ trigger, items, align = "end", width = 248 }: MenuProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const actionable = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.type === undefined || item.type === "item");

  const place = () => {
    const trig = triggerRef.current;
    const menu = menuRef.current;
    if (!trig) return;
    const r = trig.getBoundingClientRect();
    const mh = menu?.offsetHeight ?? 0;
    const margin = 8;
    let left = align === "end" ? r.right - width : r.left;
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
    let top = r.bottom + 6;
    if (mh && top + mh > window.innerHeight - margin && r.top - mh - 6 > margin) {
      top = r.top - mh - 6;
    }
    setPos({ top, left });
  };

  useLayoutEffect(() => {
    if (!open) return;
    place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const focusFirst = window.setTimeout(() => {
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
      place();
    }, 10);

    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.clearTimeout(focusFirst);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const nodes = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const idx = nodes.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      nodes[(idx + 1) % nodes.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nodes[(idx - 1 + nodes.length) % nodes.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      nodes[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      nodes[nodes.length - 1]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const itemClass = (tone?: "default" | "danger") =>
    cn(
      "w-full flex items-center gap-2.5 px-2.5 min-h-10 sm:min-h-9 rounded-md text-left text-sm outline-none",
      "[&_svg]:size-4 [&_svg]:shrink-0",
      tone === "danger"
        ? "text-danger-text hover:bg-danger-subtle focus-visible:bg-danger-subtle"
        : "text-foreground hover:bg-surface-muted focus-visible:bg-surface-muted [&>svg:first-child]:text-muted-foreground"
    );

  return (
    <>
      {trigger({
        ref: triggerRef,
        onClick: () => setOpen((o) => !o),
        "aria-haspopup": "menu",
        "aria-expanded": open,
        "aria-controls": id,
      })}
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            id={id}
            role="menu"
            onKeyDown={onMenuKeyDown}
            style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width }}
            className="fixed z-[70] rounded-xl border border-border bg-surface p-1.5 shadow-lg animate-pop-in"
          >
            {items.map((item, i) => {
              if (item.type === "separator") return <div key={i} role="separator" className="my-1 h-px bg-border" />;
              if (item.type === "label")
                return (
                  <div key={i} className="px-2.5 pt-2 pb-1 text-xs font-medium text-subtle-foreground">
                    {item.label}
                  </div>
                );
              const content = (
                <>
                  {item.icon}
                  <span className="flex-1 min-w-0 truncate">{item.label}</span>
                  {item.hint && <span className="text-xs text-subtle-foreground">{item.hint}</span>}
                  {item.external && <ArrowUpRight className="size-3.5! text-subtle-foreground" aria-hidden />}
                </>
              );
              if (item.href) {
                // Pages of this site open without a reload; downloads and other sites are plain links
                const Anchor = item.external || !item.href.startsWith("/") || item.href.startsWith("/api/") ? "a" : Link;
                return (
                  <Anchor
                    key={i}
                    role="menuitem"
                    tabIndex={-1}
                    href={item.href}
                    {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    onClick={() => {
                      item.onSelect?.();
                      setOpen(false);
                    }}
                    className={itemClass(item.tone)}
                  >
                    {content}
                    {item.external && <span className="sr-only">(membuka tab baru)</span>}
                  </Anchor>
                );
              }
              return (
                <button
                  key={i}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    setOpen(false);
                    item.onSelect?.();
                  }}
                  className={itemClass(item.tone)}
                >
                  {content}
                </button>
              );
            })}
            {actionable.length === 0 && <div className="px-2.5 py-2 text-sm text-muted-foreground">Tidak ada aksi</div>}
          </div>,
          document.body
        )}
    </>
  );
}
