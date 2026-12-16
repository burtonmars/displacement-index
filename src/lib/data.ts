import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema as s } from "@/db";
import type { Job, ScenarioId, SiteData } from "./types";

/**
 * Everything the site needs for the current dataset edition, in one cached
 * read. The dataset is small (133 jobs × 3 scenarios), so pages share this
 * rather than issuing their own queries. Re-seeding + revalidateTag("dataset")
 * refreshes it.
 */
export async function getSiteData(): Promise<SiteData> {
  "use cache";
  cacheLife("days");
  cacheTag("dataset");

  const [dataset] = await db.select().from(s.datasets).where(eq(s.datasets.isCurrent, true)).limit(1);
  if (!dataset) throw new Error("No current dataset. Run `npm run db:seed`.");

  const [scenarios, families, settings, barriers, jobRows, forecastRows, sources] = await Promise.all([
    db.select().from(s.scenarios).orderBy(asc(s.scenarios.sortOrder)),
    db.select().from(s.families).orderBy(asc(s.families.sortOrder)),
    db.select().from(s.workSettings).orderBy(asc(s.workSettings.sortOrder)),
    db.select().from(s.barriers).orderBy(asc(s.barriers.sortOrder)),
    db.select().from(s.jobs).orderBy(asc(s.jobs.id)),
    db.select().from(s.forecasts).where(eq(s.forecasts.datasetId, dataset.id)),
    db.select().from(s.sources).where(eq(s.sources.datasetId, dataset.id)).orderBy(asc(s.sources.id)),
  ]);

  const byJob = new Map<string, Partial<Job["f"]>>();
  for (const f of forecastRows) {
    const entry = byJob.get(f.jobId) ?? {};
    entry[f.scenarioId as ScenarioId] = {
      year: f.rolloutYear,
      label: f.rolloutLabel,
      pct: f.likelihoodPct,
      deltaPp: f.deltaPp,
      yearsEarlier: f.yearsEarlier,
      explanation: f.explanation,
    };
    byJob.set(f.jobId, entry);
  }

  const jobs: Job[] = jobRows
    .filter((j) => byJob.has(j.id))
    .map((j) => ({
      id: j.id,
      slug: j.slug,
      title: j.title,
      aliases: j.aliases,
      cohort: j.cohort,
      family: j.familyId,
      setting: j.workSettingId,
      barrier: j.primaryBarrierId,
      f: byJob.get(j.id) as Job["f"],
    }));

  const lookup = (rows: { id: string; label: string }[]) => rows.map(({ id, label }) => ({ id, label }));

  return {
    dataset: {
      slug: dataset.slug,
      version: dataset.version,
      title: dataset.title,
      asOf: dataset.asOf,
      horizonYear: dataset.horizonYear,
      thresholdPct: dataset.thresholdPct,
      region: dataset.region,
      event: dataset.event,
      interpretation: dataset.interpretation,
      evidenceStatus: dataset.evidenceStatus,
      selection: dataset.selection,
      method: dataset.method,
      provenance: dataset.provenance,
      producedBy: dataset.producedBy,
    },
    scenarios: scenarios.map((sc) => ({ id: sc.id as ScenarioId, label: sc.label, assumptions: sc.assumptions })),
    families: lookup(families),
    settings: lookup(settings),
    barriers: lookup(barriers),
    jobs,
    sources: sources.map(({ publisher, title, url, use }) => ({ publisher, title, url, use })),
  };
}

export async function getJobBySlug(slug: string) {
  const data = await getSiteData();
  return { data, job: data.jobs.find((j) => j.slug === slug) ?? null };
}
