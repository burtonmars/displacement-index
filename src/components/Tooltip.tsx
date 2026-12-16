"use client";
import type { ReactNode } from "react";

/**
 * Positioned inside a `relative` chart container. Flips to stay inside it.
 * All content is React text, so data strings are never injected as HTML.
 */
export function Tooltip({
  x,
  y,
  containerWidth,
  children,
}: {
  x: number;
  y: number;
  containerWidth: number;
  children: ReactNode;
}) {
  const W = 260;
  const flip = x + 16 + W > containerWidth;
  const left = flip ? Math.max(4, x - 16 - W) : x + 16;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute z-20 card shadow-lg px-3 py-2.5 text-sm"
      style={{ left, top: Math.max(4, y - 12), width: W, transform: "translateY(-50%)" }}
    >
      {children}
    </div>
  );
}

/** A short stroke of the series colour — tooltips use line keys, not boxes. */
export function LineKey({ color }: { color: string }) {
  return <span aria-hidden className="inline-block w-3 h-[2px] rounded-full align-middle" style={{ background: color }} />;
}

export function DotKey({ color, size = 10 }: { color: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block rounded-full align-middle shrink-0"
      style={{ background: color, width: size, height: size }}
    />
  );
}
