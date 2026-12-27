"use client";

import { useEffect, useRef, useState } from "react";
import type { RenderTask } from "pdfjs-dist";
import type { PdfSource } from "@/lib/tools/source";
import { cn } from "@/lib/utils";

interface PageThumbProps {
  source: PdfSource;
  /** 0-based. */
  page: number;
  /** Extra turn, clockwise degrees. */
  rotate?: number;
  /** Longest side in CSS pixels to draw at. */
  detail?: number;
  onSize?: (size: { w: number; h: number }) => void;
  className?: string;
}

/** A small picture of one page, drawn only when it is near the screen. Fills its square box. */
export function PageThumb({ source, page, rotate = 0, detail = 220, onSize, className }: PageThumbProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const reportSize = useRef(onSize);
  useEffect(() => {
    reportSize.current = onSize;
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !near) return;
    let task: RenderTask | null = null;
    let cancelled = false;
    void (async () => {
      try {
        const p = await source.doc.getPage(page + 1);
        if (cancelled) return;
        const size = p.getViewport({ scale: 1 });
        reportSize.current?.({ w: size.width, h: size.height });
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = p.getViewport({ scale: (detail * ratio) / Math.max(size.width, size.height) });
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        task = p.render({ canvas, viewport });
        await task.promise;
        if (!cancelled) setDrawn(true);
      } catch {
        /* cancelled, or a page that can't be drawn: the sheet stays blank */
      }
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [source, page, near, detail]);

  return (
    <div ref={box} className={cn("relative aspect-square w-full", className)}>
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn(
          // Out of the flow, so a tall page can't stretch the square it sits in
          "absolute inset-0 m-auto max-h-full max-w-full bg-white shadow-sm ring-1 ring-black/10 transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none",
          !drawn && "h-full w-[70%] animate-pulse"
        )}
        style={rotate ? { transform: `rotate(${rotate}deg)` } : undefined}
      />
    </div>
  );
}
