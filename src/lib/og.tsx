import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import type { ReactNode } from "react";

/** Light-mode values from globals.css (share images can't read CSS variables). */
export const OG = {
  page: "#f7f5f0",
  surface: "#fffdf9",
  ink: "#1c1b19",
  ink2: "#5f5b54",
  ink3: "#8a857c",
  hairline: "#e6e2d9",
  series: { baseline: "#257de0", agi_2029: "#f47230", robotics_2029: "#00b894" },
} as const;

export const OG_SIZE = { width: 1200, height: 630 };

const font = async (file: string) => new Uint8Array(await readFile(join(process.cwd(), "assets/fonts", file)));

/** Cached so image routes can be prerendered (uncached file reads would make them dynamic). */
async function loadFontData() {
  "use cache";
  cacheLife("max");
  return Promise.all([
    font("newsreader-latin-400-normal.woff"),
    font("newsreader-latin-500-normal.woff"),
    font("geist-sans-latin-400-normal.woff"),
    font("geist-sans-latin-600-normal.woff"),
  ]);
}

/** A cached Uint8Array may be a view into a larger buffer: copy out exactly its bytes. */
const toArrayBuffer = (u: Uint8Array) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer;

export async function ogFonts() {
  const [serif, serifMedium, sans, sansBold] = await loadFontData();
  return [
    { name: "Newsreader", data: toArrayBuffer(serif), weight: 400 as const, style: "normal" as const },
    { name: "Newsreader", data: toArrayBuffer(serifMedium), weight: 500 as const, style: "normal" as const },
    { name: "Geist", data: toArrayBuffer(sans), weight: 400 as const, style: "normal" as const },
    { name: "Geist", data: toArrayBuffer(sansBold), weight: 600 as const, style: "normal" as const },
  ];
}

/** Page frame: wordmark top-left, footnote along the bottom. */
export function OgFrame({ children, footnote }: { children: ReactNode; footnote: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: OG.page,
        padding: "56px 72px 44px",
        fontFamily: "Geist",
        color: OG.ink,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: "Newsreader", fontSize: 28, color: OG.ink2 }}>
        <Mark size={30} />
        The Displacement Index
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>{children}</div>
      <div style={{ display: "flex", fontSize: 19, color: OG.ink3, borderTop: `1px solid ${OG.hairline}`, paddingTop: 18 }}>
        {footnote}
      </div>
    </div>
  );
}

/** The site mark: three dots stepping down, as on the timeline chart. Matches icon.svg. */
export function Mark({ size }: { size: number }) {
  const s = size / 32;
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size, borderRadius: 7 * s, background: OG.ink }}>
      {[
        [9, 10, 3],
        [16, 16, 3.5],
        [23, 22.5, 4],
      ].map(([x, y, r]) => (
        <div
          key={x}
          style={{
            position: "absolute",
            left: (x - r) * s,
            top: (y - r) * s,
            width: 2 * r * s,
            height: 2 * r * s,
            borderRadius: 999,
            background: "#338ced",
          }}
        />
      ))}
    </div>
  );
}
