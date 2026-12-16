"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SCENARIO_META } from "@/lib/format";
import { SCENARIO_IDS, type Job, type Lookup, type ScenarioId } from "@/lib/types";

type SortKey = "title" | "family" | "rollout" | ScenarioId;

/** The table view: every value in the charts, reachable without hovering. */
export function RolesTable({ jobs, families, highlightId }: { jobs: Job[]; families: Lookup[]; highlightId: string | null }) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "baseline", desc: true });
  const [showAll, setShowAll] = useState(false);
  const familyLabel = useMemo(() => new Map(families.map((f) => [f.id, f.label])), [families]);

  const rows = useMemo(() => {
    const val = (j: Job): string | number => {
      switch (sort.key) {
        case "title":
          return j.title;
        case "family":
          return familyLabel.get(j.family) ?? j.family;
        case "rollout":
          return j.f.baseline.year;
        default:
          return j.f[sort.key].pct;
      }
    };
    return [...jobs].sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      const c = typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number);
      return (sort.desc ? -c : c) || a.title.localeCompare(b.title);
    });
  }, [jobs, sort, familyLabel]);

  const visible = showAll ? rows : rows.slice(0, 15);

  function header(key: SortKey, label: string, className = "") {
    const active = sort.key === key;
    return (
      <th key={key} scope="col" aria-sort={active ? (sort.desc ? "descending" : "ascending") : "none"} className={`py-2.5 px-3 font-medium ${className}`}>
        <button
          onClick={() => setSort((s) => ({ key, desc: s.key === key ? !s.desc : key !== "title" && key !== "family" && key !== "rollout" }))}
          className={`inline-flex items-center gap-1 hover:text-ink ${active ? "text-ink" : ""}`}
        >
          {label}
          <span aria-hidden className="text-xs w-2">
            {active ? (sort.desc ? "↓" : "↑") : ""}
          </span>
        </button>
      </th>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            Chance of a 25% or greater staffing reduction by 2036 for each role, under three scenarios
          </caption>
          <thead className="text-left text-ink-2 border-b border-hairline bg-surface-2/50">
            <tr>
              {header("title", "Role", "min-w-[14rem]")}
              {header("family", "Job family", "hidden md:table-cell")}
              {SCENARIO_IDS.map((s) => header(s, SCENARIO_META[s].short, "whitespace-nowrap"))}
              {header("rollout", "Earliest (baseline)", "whitespace-nowrap hidden sm:table-cell")}
            </tr>
          </thead>
          <tbody>
            {visible.map((j) => (
              <tr
                key={j.id}
                className={`border-b border-hairline last:border-0 ${j.id === highlightId ? "bg-surface-2" : "hover:bg-surface-2/60"}`}
              >
                <th scope="row" className="py-2.5 px-3 font-normal text-left">
                  <Link href={`/jobs/${j.slug}`} className="hover:text-accent hover:underline underline-offset-2">
                    {j.title}
                  </Link>
                </th>
                <td className="py-2.5 px-3 text-ink-2 hidden md:table-cell">{familyLabel.get(j.family)}</td>
                {SCENARIO_IDS.map((s) => (
                  <td key={s} className="py-2.5 px-3">
                    <Meter pct={j.f[s].pct} color={SCENARIO_META[s].color} />
                  </td>
                ))}
                <td className="py-2.5 px-3 text-ink-2 tabular hidden sm:table-cell">{j.f.baseline.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="p-6 text-sm text-ink-2">No roles match these filters.</p>}
      {rows.length > 15 && (
        <div className="border-t border-hairline p-3 text-center">
          <button onClick={() => setShowAll((v) => !v)} className="text-sm text-accent hover:underline">
            {showAll ? "Show fewer" : `Show all ${rows.length} roles`}
          </button>
        </div>
      )}
    </div>
  );
}

function Meter({ pct, color }: { pct: number; color: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="tabular w-9 text-right">{pct}%</span>
      <span aria-hidden className="relative h-1.5 w-16 rounded-full bg-[var(--hairline)] overflow-hidden">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%`, background: color }} />
      </span>
    </span>
  );
}
