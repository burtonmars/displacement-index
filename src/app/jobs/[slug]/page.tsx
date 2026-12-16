import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Scatter } from "@/components/Scatter";
import { DotKey } from "@/components/Tooltip";
import { getJobBySlug, getSiteData } from "@/lib/data";
import { SCENARIO_META, likelihoodWord, signed, withArticle, yearsEarlierText } from "@/lib/format";
import { SCENARIO_IDS } from "@/lib/types";

export async function generateStaticParams() {
  const { jobs } = await getSiteData();
  return jobs.map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({ params }: PageProps<"/jobs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { job, data } = await getJobBySlug(slug);
  if (!job) return {};
  const b = job.f.baseline;
  return {
    title: job.title,
    description: `${job.title}: ${withArticle(b.pct)} chance that a typical employer can do the same work with ${data.dataset.thresholdPct}% fewer people by ${data.dataset.horizonYear}, under the baseline scenario.`,
  };
}

/**
 * The shell (container + skeleton) is shared across every job link, so
 * client navigations are instant; the role-specific content reads `params`
 * inside Suspense. Every slug is still prerendered at build time.
 */
export default function JobPage({ params }: PageProps<"/jobs/[slug]">) {
  return (
    <Suspense fallback={<JobSkeleton />}>
      <JobContent params={params} />
    </Suspense>
  );
}

function JobSkeleton() {
  const bar = "rounded-md bg-surface-2 animate-pulse";
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8" aria-busy="true" aria-label="Loading role">
      <div className={`mt-10 h-4 w-40 ${bar}`} />
      <div className={`mt-8 h-12 w-2/3 ${bar}`} />
      <div className={`mt-6 h-5 w-full max-w-3xl ${bar}`} />
      <div className={`mt-2 h-5 w-3/4 max-w-2xl ${bar}`} />
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card h-64" />
        ))}
      </div>
    </div>
  );
}

async function JobContent({ params }: { params: PageProps<"/jobs/[slug]">["params"] }) {
  const { slug } = await params;
  const { job, data } = await getJobBySlug(slug);
  if (!job) notFound();

  const { dataset, scenarios } = data;
  const label = (id: string, list: { id: string; label: string }[]) => list.find((l) => l.id === id)?.label ?? id;
  const b = job.f.baseline;
  const similar = data.jobs
    .filter((j) => j.family === job.family && j.id !== job.id)
    .sort((a, z) => z.f.baseline.pct - a.f.baseline.pct || a.title.localeCompare(z.title));

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <nav aria-label="Breadcrumb" className="pt-10 text-sm text-ink-2">
        <Link href="/#roles" className="hover:text-ink">
          All roles
        </Link>{" "}
        / <span>{label(job.family, data.families)}</span>
      </nav>

      <header className="pt-6 pb-10 max-w-3xl">
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight leading-tight">{job.title}</h1>
        {job.aliases.length > 0 && <p className="mt-3 text-ink-2">Also known as {job.aliases.join(", ")}</p>}
        <p className="mt-6 text-lg leading-relaxed">
          On today’s trajectory, there’s{" "}
          <strong className="tabular">{withArticle(b.pct)}</strong> chance a typical employer could do this work with at least{" "}
          {dataset.thresholdPct}% fewer people by {dataset.horizonYear} —{" "}
          <span className="text-ink-2">{likelihoodWord(b.pct).toLowerCase()}</span>. The earliest credible adopters
          could get there around <span className="tabular">{b.label}</span>.
        </p>
        <ul className="mt-5 flex flex-wrap gap-2 text-xs">
          {[
            ["Family", label(job.family, data.families)],
            ["Setting", label(job.setting, data.settings)],
            ["Main barrier", label(job.barrier, data.barriers)],
          ].map(([k, v]) => (
            <li key={k} className="rounded-full bg-surface-2 px-3 py-1.5 text-ink-2">
              <span className="text-ink-3">{k}:</span> {v}
            </li>
          ))}
        </ul>
      </header>

      <section aria-labelledby="scen-h">
        <h2 id="scen-h" className="sr-only">
          Outlook under each scenario
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {SCENARIO_IDS.map((s) => {
            const f = job.f[s];
            const sc = scenarios.find((x) => x.id === s)!;
            return (
              <article key={s} className="card p-5 flex flex-col">
                <p className="text-sm text-ink-2 inline-flex items-center gap-2">
                  <DotKey color={SCENARIO_META[s].color} size={8} />
                  {sc.label}
                </p>
                <p className="mt-3 flex items-baseline gap-2">
                  <span className="text-5xl font-semibold tabular">{f.pct}%</span>
                  <span className="text-sm text-ink-2">{likelihoodWord(f.pct).toLowerCase()}</span>
                </p>
                <div aria-hidden className="mt-3 h-1.5 rounded-full bg-[var(--hairline)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${f.pct}%`, background: SCENARIO_META[s].color }} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-ink-3 text-xs">Earliest rollout</dt>
                    <dd className="tabular">{f.label}</dd>
                  </div>
                  {s !== "baseline" && (
                    <div>
                      <dt className="text-ink-3 text-xs">vs baseline</dt>
                      <dd className="tabular">
                        {f.deltaPp === 0 && f.yearsEarlier === 0
                          ? "No change"
                          : `${signed(f.deltaPp, " pts")}${f.yearsEarlier ? `, ${yearsEarlierText(f.yearsEarlier)}` : ""}`}
                      </dd>
                    </div>
                  )}
                </dl>
                <p className="mt-4 text-sm leading-relaxed text-ink-2">{f.explanation}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="ctx-h" className="pt-16">
        <h2 id="ctx-h" className="font-serif text-2xl tracking-tight">
          Where it sits among all {data.jobs.length} roles
        </h2>
        <p className="mt-2 text-sm text-ink-2 max-w-2xl">
          Other roles are shown at their baseline positions. This role’s three scenarios are outlined.
        </p>
        <div className="mt-5 card p-4 sm:p-6">
          <Scatter
            jobs={data.jobs}
            scenarios={["baseline"]}
            highlightId={job.id}
            highlightScenarios={[...SCENARIO_IDS]}
            linkJobs
          />
        </div>
      </section>

      {similar.length > 0 && (
        <section aria-labelledby="sim-h" className="pt-16">
          <h2 id="sim-h" className="font-serif text-2xl tracking-tight">
            Other roles in {label(job.family, data.families).toLowerCase()}
          </h2>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((j) => (
              <li key={j.id}>
                <Link
                  href={`/jobs/${j.slug}`}
                  className="card px-4 py-3 flex items-center justify-between gap-3 hover:border-[var(--axis)]"
                >
                  <span className="text-sm">{j.title}</span>
                  <span className="text-sm text-ink-2 tabular shrink-0">{j.f.baseline.pct}%</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="pt-12 text-xs text-ink-3 max-w-2xl leading-relaxed">
        {dataset.producedBy && <>Estimates generated by {dataset.producedBy}. </>}
        {dataset.interpretation} {dataset.evidenceStatus}{" "}
        <Link href="/about" className="text-accent hover:underline">
          About the data
        </Link>
      </p>
    </div>
  );
}
