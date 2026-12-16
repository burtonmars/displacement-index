"use client";

import { useMemo, useState } from "react";
import { SCENARIO_META, median } from "@/lib/format";
import type { GroupKey, Job, Lookup, ScenarioId } from "@/lib/types";
import { DotKey, LineKey } from "./Tooltip";

const GROUPINGS: { key: GroupKey; label: string; blurb: string }[] = [
  { key: "family", label: "Type of work", blurb: "Median chance for the roles in each job family." },
  { key: "barrier", label: "What slows it down", blurb: "Grouped by each role's main barrier to automation." },
  { key: "setting", label: "Where the work happens", blurb: "Grouped by work setting, from desks to bedsides." },
];

type Row = { id: string; label: string; n: number; med: Record<string, number>; min: number; max: number };

/**
 * Dot plot of medians per group. One row per group; the whole row is the hover
 * target and its readout lists every scenario shown.
 */
export function GroupChart({
  jobs,
  lookups,
  compare,
}: {
  jobs: Job[];
  lookups: Record<GroupKey, Lookup[]>;
  compare: ScenarioId | null;
}) {
  const [group, setGroup] = useState<GroupKey>("family");
  const [hover, setHover] = useState<string | null>(null);
  const series = useMemo<ScenarioId[]>(() => (compare ? ["baseline", compare] : ["baseline"]), [compare]);

  const rows = useMemo<Row[]>(() => {
    return lookups[group]
      .map((l) => {
        const members = jobs.filter((j) => j[group] === l.id);
        const base = members.map((j) => j.f.baseline.pct);
        return {
          id: l.id,
          label: l.label,
          n: members.length,
          med: Object.fromEntries(series.map((s) => [s, median(members.map((j) => j.f[s].pct))])),
          min: Math.min(...base),
          max: Math.max(...base),
        };
      })
      .filter((r) => r.n > 0)
      .sort((a, b) => b.med.baseline - a.med.baseline || a.label.localeCompare(b.label));
  }, [jobs, lookups, group, series]);

  const meta = GROUPINGS.find((g) => g.key === group)!;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div role="tablist" aria-label="Group roles by" className="inline-flex rounded-xl bg-surface-2 p-1 text-sm">
          {GROUPINGS.map((g) => (
            <button
              key={g.key}
              role="tab"
              aria-selected={group === g.key}
              onClick={() => setGroup(g.key)}
              className={`px-3 py-1.5 rounded-lg ${group === g.key ? "bg-surface shadow-sm text-ink" : "text-ink-2 hover:text-ink"}`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-sm text-ink-2">
          {series.map((s) => (
            <span key={s} className="inline-flex items-center gap-2">
              <DotKey color={SCENARIO_META[s].color} />
              {SCENARIO_META[s].short}
            </span>
          ))}
        </div>
      </div>
      <p className="text-sm text-ink-2 mb-4">
        {meta.blurb} Groups are small and hand-picked, so treat these as rough patterns, not economy-wide figures.
      </p>

      <div className="grid grid-cols-[1fr_2.5rem] sm:grid-cols-[15rem_1fr_3.5rem] gap-x-4 items-center text-sm">
        {/* axis header */}
        <span className="hidden sm:block" />
        <div className="relative h-5 text-xs text-ink-3 tabular">
          {[0, 25, 50, 75, 100].map((t) => (
            <span
              key={t}
              className="absolute"
              style={{ left: `${t}%`, transform: `translateX(${t === 0 ? "0" : t === 100 ? "-100%" : "-50%"})` }}
            >
              {t}%
            </span>
          ))}
        </div>
        <span className="text-xs text-ink-3 text-right">Roles</span>

        {rows.map((r) => {
          const vals = series.map((s) => r.med[s]);
          const lo = Math.min(...vals);
          const hi = Math.max(...vals);
          const active = hover === r.id;
          return (
            <div
              key={r.id}
              className="contents"
              onPointerEnter={() => setHover(r.id)}
              onPointerLeave={() => setHover(null)}
            >
              <span className={`col-span-2 sm:col-span-1 pt-3 sm:py-2.5 leading-tight ${active ? "text-ink" : "text-ink-2"}`}>{r.label}</span>
              <div
                tabIndex={0}
                onFocus={() => setHover(r.id)}
                onBlur={() => setHover(null)}
                aria-label={`${r.label}: ${series.map((s) => `${SCENARIO_META[s].short} median ${r.med[s]}%`).join(", ")}; ${r.n} roles`}
                className="relative h-9 outline-none"
              >
                {/* track + gridlines */}
                <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--hairline)]" />
                {[25, 50, 75].map((t) => (
                  <div
                    key={t}
                    className="absolute top-1 bottom-1 w-px"
                    style={{ left: `${t}%`, background: t === 50 ? "var(--axis)" : "var(--hairline)" }}
                  />
                ))}
                {/* shift between scenarios */}
                {series.length > 1 && hi > lo && (
                  <div
                    className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full fade"
                    style={{ left: `${lo}%`, width: `${hi - lo}%`, background: SCENARIO_META[series[1]].color, opacity: 0.45 }}
                  />
                )}
                {series.map((s) => (
                  <span
                    key={s}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full fade"
                    style={{
                      left: `${r.med[s]}%`,
                      width: active ? 14 : 12,
                      height: active ? 14 : 12,
                      background: SCENARIO_META[s].color,
                      boxShadow: `0 0 0 2px var(--surface)${active ? ", 0 0 0 3.5px var(--ink)" : ""}`,
                    }}
                  />
                ))}
                {active && (
                  <div
                    role="status"
                    className="absolute z-20 card shadow-lg px-3 py-2.5 w-60 pointer-events-none"
                    style={{
                      left: `${Math.min(hi, 60)}%`,
                      top: "100%",
                      marginLeft: 12,
                    }}
                  >
                    <p className="font-medium mb-1.5">{r.label}</p>
                    {series.map((s) => (
                      <p key={s} className="flex items-center gap-2">
                        <LineKey color={SCENARIO_META[s].color} />
                        <strong className="tabular">{r.med[s]}%</strong>
                        <span className="text-ink-2 text-xs">median, {SCENARIO_META[s].short}</span>
                      </p>
                    ))}
                    <p className="text-xs text-ink-3 mt-1.5 tabular">
                      {r.n} {r.n === 1 ? "role" : "roles"} · baseline range {r.min}–{r.max}%
                    </p>
                  </div>
                )}
              </div>
              <span className="text-right text-ink-3 tabular">{r.n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
