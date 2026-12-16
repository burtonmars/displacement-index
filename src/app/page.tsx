import Link from "next/link";
import { Explorer } from "@/components/Explorer";
import { JobSearch } from "@/components/JobSearch";
import { DotKey } from "@/components/Tooltip";
import { getSiteData } from "@/lib/data";
import { SCENARIO_META, formatAsOf } from "@/lib/format";
import { SCENARIO_IDS } from "@/lib/types";

export default async function Home() {
  const { dataset, scenarios, jobs, families, settings, barriers } = await getSiteData();
  const total = jobs.length;
  const likelyCount = Object.fromEntries(
    SCENARIO_IDS.map((s) => [s, jobs.filter((j) => j.f[s].pct >= 50).length]),
  ) as Record<(typeof SCENARIO_IDS)[number], number>;

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      {/* Hero */}
      <section className="pt-16 sm:pt-24 pb-14 max-w-3xl">
        <p className="text-sm text-ink-2">
          Edition {dataset.version} · {formatAsOf(dataset.asOf)} · Canada and the United States
        </p>
        <h1 className="mt-4 font-serif text-4xl sm:text-6xl leading-[1.05] tracking-tight">
          How might AI change the work in {total} jobs by {dataset.horizonYear}?
        </h1>
        <p className="mt-6 text-lg text-ink-2 leading-relaxed">
          For each role we ask one careful question: could a typical employer handle the same workload, at the same
          quality, with at least {dataset.thresholdPct}% fewer people in that role? Here are the odds — on today’s
          trajectory, and in two faster what-ifs.
        </p>
        <div className="mt-8 max-w-xl">
          <JobSearch jobs={jobs} navigate size="lg" label="Look up a job" placeholder="Look up a job, e.g. “paralegal” or “electrician”" />
        </div>
      </section>

      {/* How to read */}
      <section aria-labelledby="read-h" className="card p-6 sm:p-8">
        <h2 id="read-h" className="font-serif text-2xl tracking-tight">
          Before you read the numbers
        </h2>
        <div className="mt-5 grid gap-6 sm:grid-cols-3 text-sm leading-relaxed">
          <div>
            <p className="font-medium">It’s about teams, not people</p>
            <p className="mt-1.5 text-ink-2">
              A 70% doesn’t mean 70% of workers lose their jobs. It’s the chance a team could shrink by a quarter.
              Growth, new duties and slower hiring often absorb the change.
            </p>
          </div>
          <div>
            <p className="font-medium">These are informed judgments</p>
            <p className="mt-1.5 text-ink-2">
              Not measurements, and not a statistical model. Use them to compare roles. Differences of 5–10 points are
              effectively ties.
            </p>
          </div>
          <div>
            <p className="font-medium">The what-ifs are not predictions</p>
            <p className="mt-1.5 text-ink-2">
              The AGI and robotics scenarios show what would change <em>if</em> either breakthrough arrived by 2029.
              No one is saying how likely that is.
            </p>
          </div>
        </div>
      </section>

      {/* Headline figures */}
      <section aria-labelledby="stats-h" className="pt-16">
        <h2 id="stats-h" className="sr-only">
          Headline figures
        </h2>
        <p className="text-sm text-ink-2 mb-4">
          Roles where a {dataset.thresholdPct}% smaller team is more likely than not by {dataset.horizonYear}
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {SCENARIO_IDS.map((s) => (
            <div key={s} className="card p-5">
              <p className="text-sm text-ink-2 inline-flex items-center gap-2">
                <DotKey color={SCENARIO_META[s].color} size={8} />
                {scenarios.find((x) => x.id === s)?.label}
              </p>
              <p className="mt-2 text-4xl font-semibold">
                {likelyCount[s]} <span className="text-lg font-normal text-ink-3">of {total}</span>
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-ink-3 max-w-2xl">
          The {total} roles are a hand-picked mix of common and consequential jobs, not a representative sample — so
          these counts compare scenarios; they don’t measure the whole economy.
        </p>
      </section>

      <div className="pt-12">
        <Explorer jobs={jobs} families={families} settings={settings} barriers={barriers} />
      </div>

      {/* Scenarios */}
      <section id="scenarios" aria-labelledby="scen-h" className="pt-20 scroll-mt-20">
        <h2 id="scen-h" className="font-serif text-3xl tracking-tight">
          The three scenarios
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {scenarios.map((s) => (
            <div key={s.id} className="card p-5">
              <p className="font-medium inline-flex items-center gap-2">
                <DotKey color={SCENARIO_META[s.id].color} />
                {s.label}
              </p>
              <p className="mt-2 text-sm text-ink-2 leading-relaxed">{s.assumptions}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-ink-2">
          Each what-if changes only one technology path, and their effects shouldn’t be added together.{" "}
          <Link href="/about" className="text-accent hover:underline">
            Read the full method →
          </Link>
        </p>
      </section>
    </div>
  );
}
