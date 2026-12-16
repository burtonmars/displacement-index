"use client";

import { Delaunay } from "d3-delaunay";
import { scaleLinear } from "d3-scale";
import Link from "next/link";
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { SCENARIO_META, likelihoodWord } from "@/lib/format";
import type { Job, ScenarioId } from "@/lib/types";
import { DotKey, LineKey, Tooltip } from "./Tooltip";
import { useWidth } from "./useSize";

type Cell = {
  key: string;
  scenario: ScenarioId;
  year: number;
  pct: number;
  label: string;
  jobs: Job[];
  x: number;
  y: number;
  r: number;
};

const M = { top: 30, right: 18, bottom: 46, left: 46 };
const ALWAYS = () => true;
const radius = (n: number) => Math.min(4.5 + 2.4 * Math.sqrt(n - 1), 13);
const sameSpot = (j: Job, s: ScenarioId) => j.f[s].year === j.f.baseline.year && j.f[s].pct === j.f.baseline.pct;

export function Scatter({
  jobs,
  isActive = ALWAYS,
  scenarios,
  highlightId = null,
  highlightScenarios,
  onSelectJob,
  height: heightProp,
  linkJobs = false,
}: {
  jobs: Job[];
  isActive?: (j: Job) => boolean;
  /** Which scenarios to draw for every job. Baseline is always first. */
  scenarios: ScenarioId[];
  highlightId?: string | null;
  /** Scenarios to draw for the highlighted job (defaults to `scenarios`). */
  highlightScenarios?: ScenarioId[];
  onSelectJob?: (id: string | null) => void;
  height?: number;
  /** Pinned list items link to job pages instead of selecting. */
  linkJobs?: boolean;
}) {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const height = heightProp ?? Math.round(Math.min(520, Math.max(340, width * 0.58)));
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [pinnedKey, setPinnedKey] = useState<string | null>(null);

  const x = useMemo(() => scaleLinear().domain([2025.6, 2036.4]).range([M.left, width - M.right]), [width]);
  const y = useMemo(() => scaleLinear().domain([0, 100]).range([height - M.bottom, M.top]), [height]);
  const alts = scenarios.filter((s) => s !== "baseline");

  const { cells, context } = useMemo(() => {
    const map = new Map<string, Cell>();
    const context: Job[] = [];
    for (const s of scenarios) {
      for (const j of jobs) {
        if (!isActive(j)) {
          if (s === "baseline") context.push(j);
          continue;
        }
        // An alternative that lands exactly on the baseline is drawn once (the baseline dot).
        if (s !== "baseline" && sameSpot(j, s)) continue;
        const f = j.f[s];
        const key = `${s}|${f.year}|${f.pct}`;
        const cell = map.get(key);
        if (cell) cell.jobs.push(j);
        else map.set(key, { key, scenario: s, year: f.year, pct: f.pct, label: f.label, jobs: [j], x: 0, y: 0, r: 0 });
      }
    }
    const cells = [...map.values()].map((c) => ({
      ...c,
      jobs: [...c.jobs].sort((a, b) => a.title.localeCompare(b.title)),
      x: x(c.year),
      y: y(c.pct),
      r: radius(c.jobs.length),
    }));
    // Baseline underneath, then alternatives; larger dots first so small ones stay reachable.
    cells.sort((a, b) => scenarios.indexOf(a.scenario) - scenarios.indexOf(b.scenario) || b.r - a.r);
    return { cells, context };
  }, [jobs, isActive, scenarios, x, y]);

  const delaunay = useMemo(() => Delaunay.from(cells, (c) => c.x, (c) => c.y), [cells]);
  const byKey = useMemo(() => new Map(cells.map((c) => [c.key, c])), [cells]);
  const hovered = hoverKey ? byKey.get(hoverKey) : undefined;
  const pinned = pinnedKey ? byKey.get(pinnedKey) : undefined;
  const highlighted = highlightId ? jobs.find((j) => j.id === highlightId) : undefined;
  const hlScenarios = highlightScenarios ?? scenarios;

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const i = delaunay.find(px, py);
    const c = cells[i];
    if (c && Math.hypot(c.x - px, c.y - py) <= Math.max(24, c.r + 12)) setHoverKey(c.key);
    else setHoverKey(null);
  }

  function onClick() {
    setPinnedKey(hoverKey);
    if (hovered && hovered.jobs.length === 1 && !linkJobs) onSelectJob?.(hovered.jobs[0].id);
  }

  function onCellKey(e: KeyboardEvent, c: Cell) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setPinnedKey(c.key);
      if (c.jobs.length === 1 && !linkJobs) onSelectJob?.(c.jobs[0].id);
    }
  }

  const xTicks = width < 520 ? [2026, 2028, 2030, 2032, 2034, 2036] : x.ticks(11).filter(Number.isInteger);

  return (
    <div>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-2 mb-3">
        {scenarios.map((s) => (
          <span key={s} className="inline-flex items-center gap-2">
            <DotKey color={SCENARIO_META[s].color} />
            {SCENARIO_META[s].short}
          </span>
        ))}
        {alts.length > 0 && hlScenarios === scenarios && (
          <span className="text-ink-3">Lines join each role to its baseline position.</span>
        )}
        <span className="text-ink-3">Larger dots mean several roles share an estimate.</span>
      </div>

      <div ref={wrapRef} className="relative select-none">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`Scatter plot of ${cells.reduce((n, c) => n + c.jobs.length, 0)} estimates: earliest plausible rollout year against chance of a 25% staffing reduction by 2036. Use Tab to move between points.`}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setHoverKey(null)}
          onClick={onClick}
          className="block cursor-crosshair touch-manipulation"
        >
          {/* Grid + axes */}
          {[0, 25, 75, 100].map((t) => (
            <line key={t} x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="var(--hairline)" />
          ))}
          <line x1={M.left} x2={width - M.right} y1={y(0)} y2={y(0)} stroke="var(--axis)" />
          {[0, 25, 50, 75, 100].map((t) => (
            <text key={t} x={M.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="tabular" fontSize={12} fill="var(--ink-2)">
              {t}%
            </text>
          ))}
          {xTicks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={y(0)} y2={y(0) + 5} stroke="var(--axis)" />
              <text x={x(t)} y={y(0) + 20} textAnchor="middle" className="tabular" fontSize={12} fill="var(--ink-2)">
                {t}
              </text>
            </g>
          ))}
          <text x={M.left - 38} y={14} fontSize={12} fill="var(--ink-2)">
            Chance of a 25%+ staffing reduction by 2036
          </text>
          <text x={width - M.right} y={height - 6} textAnchor="end" fontSize={12} fill="var(--ink-2)">
            Earliest plausible rollout →
          </text>

          {/* Reference line at 50% */}
          <line
            x1={M.left}
            x2={width - M.right}
            y1={y(50)}
            y2={y(50)}
            stroke="var(--ink-2)"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            opacity={0.55}
          />
          <text
            x={width - M.right}
            y={y(50) - 6}
            textAnchor="end"
            fontSize={11}
            fill="var(--ink-2)"
            stroke="var(--surface)"
            strokeWidth={4}
            paintOrder="stroke"
            strokeLinejoin="round"
          >
            More likely than not · 50%
          </text>

          {/* Filtered-out roles stay as quiet context */}
          {context.map((j) => (
            <circle key={j.id} cx={x(j.f.baseline.year)} cy={y(j.f.baseline.pct)} r={2.5} fill="var(--context-dot)" />
          ))}

          {/* Connectors: each role's baseline to each displayed alternative */}
          {alts.map((s) =>
            jobs
              .filter((j) => isActive(j) && !sameSpot(j, s))
              .map((j) => (
                <line
                  key={`${s}-${j.id}`}
                  x1={x(j.f.baseline.year)}
                  y1={y(j.f.baseline.pct)}
                  x2={x(j.f[s].year)}
                  y2={y(j.f[s].pct)}
                  stroke={SCENARIO_META[s].color}
                  strokeWidth={1}
                  opacity={highlighted ? 0.08 : 0.22}
                  className="fade"
                />
              )),
          )}

          {/* Points */}
          {cells.map((c) => {
            const active = c.key === hoverKey || c.key === pinnedKey;
            const dim = highlighted && !c.jobs.some((j) => j.id === highlighted.id);
            return (
              <circle
                key={c.key}
                cx={c.x}
                cy={c.y}
                r={active ? c.r + 1.5 : c.r}
                fill={SCENARIO_META[c.scenario].color}
                stroke={active ? "var(--ink)" : "var(--surface)"}
                strokeWidth={2}
                opacity={dim ? 0.28 : 1}
                className="fade outline-none"
                tabIndex={0}
                role="button"
                aria-label={`${SCENARIO_META[c.scenario].short}: ${c.jobs.length === 1 ? c.jobs[0].title : `${c.jobs.length} roles`}, ${c.pct}% chance, earliest rollout ${c.label}`}
                onFocus={() => setHoverKey(c.key)}
                onBlur={() => setHoverKey(null)}
                onKeyDown={(e) => onCellKey(e, c)}
              />
            );
          })}

          {/* Highlighted role */}
          {highlighted && (
            <g pointerEvents="none">
              {hlScenarios
                .filter((s) => s !== "baseline" && !sameSpot(highlighted, s))
                .map((s) => (
                  <line
                    key={s}
                    x1={x(highlighted.f.baseline.year)}
                    y1={y(highlighted.f.baseline.pct)}
                    x2={x(highlighted.f[s].year)}
                    y2={y(highlighted.f[s].pct)}
                    stroke={SCENARIO_META[s].color}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                ))}
              {[...hlScenarios].reverse().map((s) =>
                s !== "baseline" && sameSpot(highlighted, s) ? null : (
                  <circle
                    key={s}
                    cx={x(highlighted.f[s].year)}
                    cy={y(highlighted.f[s].pct)}
                    r={7}
                    fill={SCENARIO_META[s].color}
                    stroke="var(--ink)"
                    strokeWidth={2}
                  />
                ),
              )}
              <HighlightLabel
                x={x(highlighted.f.baseline.year)}
                y={y(highlighted.f.baseline.pct)}
                width={width}
                text={highlighted.title}
              />
            </g>
          )}
        </svg>

        {hovered && (
          <Tooltip x={hovered.x} y={hovered.y} containerWidth={width}>
            <CellTooltip cell={hovered} alts={alts} />
          </Tooltip>
        )}
      </div>

      {/* Pinned position: every role at that point, so overlaps are never hidden */}
      {pinned && (
        <div className="mt-4 card p-4">
          <div className="flex items-start justify-between gap-4 mb-3">
            <p className="text-sm text-ink-2">
              <span className="inline-flex items-center gap-2 mr-1">
                <DotKey color={SCENARIO_META[pinned.scenario].color} size={8} />
                {SCENARIO_META[pinned.scenario].short}
              </span>
              · <strong className="text-ink tabular">{pinned.pct}%</strong> chance · earliest rollout{" "}
              <span className="tabular">{pinned.label}</span> · {pinned.jobs.length}{" "}
              {pinned.jobs.length === 1 ? "role" : "roles"}
            </p>
            <button onClick={() => setPinnedKey(null)} className="text-sm text-ink-2 hover:text-ink" aria-label="Close list">
              Close
            </button>
          </div>
          <ul className="flex flex-wrap gap-2">
            {pinned.jobs.map((j) => (
              <li key={j.id}>
                {linkJobs ? (
                  <Link href={`/jobs/${j.slug}`} className="control inline-block hover:text-accent">
                    {j.title}
                  </Link>
                ) : (
                  <button
                    onClick={() => onSelectJob?.(j.id === highlightId ? null : j.id)}
                    aria-pressed={j.id === highlightId}
                    className={`control ${j.id === highlightId ? "!border-ink" : ""}`}
                  >
                    {j.title}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!pinned && (
        <p className="mt-3 text-xs text-ink-3">Hover or tab to a dot for details. Click it to list every role at that point.</p>
      )}
    </div>
  );
}

function HighlightLabel({ x, y, width, text }: { x: number; y: number; width: number; text: string }) {
  const right = x > width * 0.62;
  return (
    <text
      x={right ? x - 14 : x + 14}
      y={y - 12}
      textAnchor={right ? "end" : "start"}
      fontSize={13}
      fontWeight={600}
      fill="var(--ink)"
      stroke="var(--surface)"
      strokeWidth={4}
      paintOrder="stroke"
      strokeLinejoin="round"
    >
      {text}
    </text>
  );
}

function CellTooltip({ cell, alts }: { cell: Cell; alts: ScenarioId[] }) {
  const meta = SCENARIO_META[cell.scenario];
  const shown = cell.jobs.slice(0, 5);
  return (
    <div>
      <div className="flex items-baseline gap-2">
        <strong className="text-lg tabular">{cell.pct}%</strong>
        <span className="text-ink-2 tabular">by 2036 · from {cell.label}</span>
      </div>
      <div className="flex items-center gap-2 text-xs text-ink-2 mb-2">
        <LineKey color={meta.color} />
        {meta.short} · {likelihoodWord(cell.pct)}
      </div>
      <ul className="space-y-0.5">
        {shown.map((j) => (
          <li key={j.id} className="leading-snug">
            {j.title}
            {cell.scenario === "baseline" &&
              alts
                .filter((s) => sameSpot(j, s))
                .map((s) => (
                  <span key={s} className="block text-xs text-ink-3">
                    Unchanged under {SCENARIO_META[s].short}
                  </span>
                ))}
          </li>
        ))}
      </ul>
      {cell.jobs.length > shown.length && (
        <p className="text-xs text-ink-3 mt-1.5">+{cell.jobs.length - shown.length} more · click to list all</p>
      )}
    </div>
  );
}
