"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { SCENARIO_META, likelihoodWord, signed, yearsEarlierText } from "@/lib/format";
import type { AltScenarioId, GroupKey, Job, Lookup, ScenarioId } from "@/lib/types";
import { GroupChart } from "./GroupChart";
import { JobSearch } from "./JobSearch";
import { RolesTable } from "./RolesTable";
import { Scatter } from "./Scatter";
import { DotKey } from "./Tooltip";

export function Explorer({
  jobs,
  families,
  settings,
  barriers,
}: {
  jobs: Job[];
  families: Lookup[];
  settings: Lookup[];
  barriers: Lookup[];
}) {
  const [compare, setCompare] = useState<AltScenarioId | null>(null);
  const [family, setFamily] = useState("");
  const [setting, setSetting] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const isActive = useCallback(
    (j: Job) => (!family || j.family === family) && (!setting || j.setting === setting),
    [family, setting],
  );
  const activeJobs = useMemo(() => jobs.filter(isActive), [jobs, isActive]);
  const scenarios = useMemo<ScenarioId[]>(() => (compare ? ["baseline", compare] : ["baseline"]), [compare]);
  const selected = selectedId ? jobs.find((j) => j.id === selectedId) : undefined;
  const lookups = useMemo<Record<GroupKey, Lookup[]>>(
    () => ({ family: families, setting: settings, barrier: barriers }),
    [families, settings, barriers],
  );
  const filtered = family || setting;

  return (
    <div>
      {/* One row of filters, scoping everything below */}
      <div className="sm:sticky top-0 z-30 -mx-5 sm:-mx-8 px-5 sm:px-8 py-3 bg-[var(--page)]/90 backdrop-blur border-b border-hairline">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-48">
            <JobSearch jobs={jobs} onPick={(j) => setSelectedId(j.id)} placeholder="Highlight a role…" label="Highlight a role" />
          </div>
          <fieldset className="inline-flex rounded-xl bg-surface-2 p-1 text-xs sm:text-sm">
            <legend className="sr-only">Compare baseline with</legend>
            {([null, "agi_2029", "robotics_2029"] as const).map((s) => (
              <button
                key={s ?? "none"}
                aria-pressed={compare === s}
                onClick={() => setCompare(s)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg inline-flex items-center gap-2 whitespace-nowrap ${
                  compare === s ? "bg-surface shadow-sm text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {s && <DotKey color={SCENARIO_META[s].color} size={8} />}
                {s ? SCENARIO_META[s].short : "Baseline only"}
              </button>
            ))}
          </fieldset>
          <select aria-label="Job family" value={family} onChange={(e) => setFamily(e.target.value)} className="control sm:max-w-44">
            <option value="">All job families</option>
            {families.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <select aria-label="Work setting" value={setting} onChange={(e) => setSetting(e.target.value)} className="control sm:max-w-44">
            <option value="">All work settings</option>
            {settings.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          {(filtered || selectedId || compare) && (
            <button
              onClick={() => {
                setFamily("");
                setSetting("");
                setSelectedId(null);
                setCompare(null);
              }}
              className="text-sm text-ink-2 hover:text-ink underline underline-offset-2"
            >
              Reset
            </button>
          )}
          <span className="text-sm text-ink-3 ml-auto tabular" aria-live="polite">
            {activeJobs.length} of {jobs.length} roles
          </span>
        </div>
      </div>

      <section id="explore" aria-labelledby="explore-h" className="pt-10 scroll-mt-20">
        <h2 id="explore-h" className="font-serif text-3xl tracking-tight">
          The landscape
        </h2>
        <p className="mt-2 text-ink-2 max-w-2xl leading-relaxed">
          Each dot places a role by <em>when</em> a smaller team could first credibly handle the same work, and{" "}
          <em>how likely</em> that is to be practical for a typical employer by 2036.
          {compare && (
            <>
              {" "}
              Orange or aqua dots show where a role would land if{" "}
              {compare === "agi_2029" ? "human-level digital agents" : "affordable, capable robots"} arrived by 2029.
            </>
          )}
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_18rem]">
          <div className="card p-4 sm:p-6 min-w-0">
            <Scatter
              jobs={jobs}
              isActive={isActive}
              scenarios={scenarios}
              highlightId={selectedId}
              onSelectJob={setSelectedId}
            />
          </div>
          <aside aria-live="polite">
            {selected ? (
              <SelectedJob job={selected} compare={compare} onClear={() => setSelectedId(null)} />
            ) : (
              <div className="card p-5 text-sm text-ink-2 leading-relaxed">
                <p className="font-medium text-ink mb-2">Pick a role</p>
                <p>
                  Search above, or click a dot, to follow one role across scenarios. Try comparing with{" "}
                  <button className="text-accent hover:underline" onClick={() => setCompare("agi_2029")}>
                    AGI by 2029
                  </button>{" "}
                  — office work shifts most — or{" "}
                  <button className="text-accent hover:underline" onClick={() => setCompare("robotics_2029")}>
                    rapid robotics
                  </button>
                  , where hands-on jobs move instead.
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>

      <section id="patterns" aria-labelledby="patterns-h" className="pt-20 scroll-mt-20">
        <h2 id="patterns-h" className="font-serif text-3xl tracking-tight">
          Patterns by type of work
        </h2>
        <p className="mt-2 text-ink-2 max-w-2xl leading-relaxed">
          Digital, repeatable work clusters near the top. Roles that depend on hands-on care, physical presence or
          public accountability sit far lower.
        </p>
        <div className="mt-6 card p-4 sm:p-6">
          <GroupChart jobs={activeJobs} lookups={lookups} compare={compare} />
        </div>
      </section>

      <section id="roles" aria-labelledby="roles-h" className="pt-20 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="roles-h" className="font-serif text-3xl tracking-tight">
              Every role
            </h2>
            <p className="mt-2 text-ink-2 max-w-2xl leading-relaxed">
              All three scenarios side by side. Sort by any column, and open a role for the reasoning behind each
              estimate.
            </p>
          </div>
        </div>
        <div className="mt-6">
          <RolesTable jobs={activeJobs} families={families} highlightId={selectedId} />
        </div>
      </section>
    </div>
  );
}

function SelectedJob({ job, compare, onClear }: { job: Job; compare: AltScenarioId | null; onClear: () => void }) {
  const b = job.f.baseline;
  const alt = compare ? job.f[compare] : null;
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-xl leading-snug">{job.title}</h3>
        <button onClick={onClear} className="text-xs text-ink-3 hover:text-ink mt-1" aria-label="Clear selected role">
          Clear
        </button>
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-4xl font-semibold tabular">{b.pct}%</span>
        <span className="text-sm text-ink-2">{likelihoodWord(b.pct).toLowerCase()}</span>
      </div>
      <p className="text-sm text-ink-2 mt-1">
        <span className="inline-flex items-center gap-1.5">
          <DotKey color={SCENARIO_META.baseline.color} size={8} /> Baseline
        </span>{" "}
        · earliest <span className="tabular">{b.label}</span>
      </p>
      <p className="mt-3 text-sm leading-relaxed">{b.explanation}</p>
      {alt && compare && (
        <div className="mt-4 pt-4 border-t border-hairline">
          <p className="text-sm text-ink-2 inline-flex items-center gap-1.5">
            <DotKey color={SCENARIO_META[compare].color} size={8} /> {SCENARIO_META[compare].short}
          </p>
          <p className="mt-1">
            <strong className="tabular text-lg">{alt.pct}%</strong>{" "}
            <span className="text-sm text-ink-2 tabular">
              ({signed(alt.deltaPp, " pts")}, {yearsEarlierText(alt.yearsEarlier)})
            </span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">{alt.explanation}</p>
        </div>
      )}
      <Link href={`/jobs/${job.slug}`} className="mt-4 inline-block text-sm text-accent hover:underline">
        Full outlook for this role →
      </Link>
    </div>
  );
}
