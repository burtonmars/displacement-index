import type { ScenarioId } from "./types";

/** Validated categorical slots 1–3 (see globals.css). Colour follows the scenario, never its rank. */
export const SCENARIO_META: Record<ScenarioId, { short: string; color: string; wash: string }> = {
  baseline: { short: "Baseline", color: "var(--series-1)", wash: "var(--series-1-wash)" },
  agi_2029: { short: "AGI by 2029", color: "var(--series-2)", wash: "var(--series-2-wash)" },
  robotics_2029: { short: "Robotics by 2029", color: "var(--series-3)", wash: "var(--series-3-wash)" },
};

/** "a 30%" but "an 80%" / "an 85%". */
export function withArticle(pct: number): string {
  return `${String(pct).startsWith("8") ? "an" : "a"} ${pct}%`;
}

/** Plain-language band for a subjective likelihood. */
export function likelihoodWord(pct: number): string {
  if (pct >= 70) return "Likely";
  if (pct >= 50) return "More likely than not";
  if (pct >= 30) return "Possible";
  if (pct >= 15) return "Unlikely";
  return "Very unlikely";
}

export function median(values: number[]): number {
  if (!values.length) return NaN;
  const v = [...values].sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

export function formatAsOf(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function signed(n: number, unit = ""): string {
  if (n === 0) return `no change`;
  return `${n > 0 ? "+" : "−"}${Math.abs(n)}${unit}`;
}

export function yearsEarlierText(y: number): string {
  if (y === 0) return "same timing";
  const abs = Math.abs(y);
  const unit = abs === 1 ? "year" : "years";
  return y > 0 ? `${abs} ${unit} earlier` : `${abs} ${unit} later`;
}
