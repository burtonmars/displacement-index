/**
 * Import a forecasts JSON file into Postgres. Idempotent: re-running replaces
 * that dataset version's forecasts and refreshes jobs and lookups.
 *
 *   npm run db:seed                      # default file
 *   npm run db:seed -- path/to/file.json
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { eq, ne, sql } from "drizzle-orm";
import { slugify } from "../src/lib/slug";

type Source = {
  metadata: Record<string, unknown> & {
    dataset_id: string;
    version: string;
    title: string;
    as_of: string;
    region: string;
    forecast_horizon_year: number;
    staffing_reduction_threshold_pct: number;
    job_count: number;
    forecast_count: number;
    event: string;
    interpretation: string;
    evidence_status: string;
    selection: string;
    method: string[];
    provenance?: string;
    produced_by?: string;
  };
  scenarios: { scenario_id: string; label: string; color: string; assumptions: string }[];
  lookups: {
    family: Record<string, string>;
    work_setting: Record<string, string>;
    primary_barrier: Record<string, string>;
    initial_group_ids: Record<string, string>;
  };
  jobs: {
    job_id: string;
    title: string;
    aliases: string[];
    cohort: string;
    family: string;
    work_setting: string;
    primary_barrier: string;
    initial_group_ids: number[];
  }[];
  forecasts: {
    job_id: string;
    scenario_id: string;
    rollout_year: number;
    rollout_label: string;
    likelihood_pct: number;
    delta_pp: number;
    years_earlier: number;
    explanation: string;
  }[];
  context_sources: { publisher: string; title: string; url: string; use: string }[];
};

async function main() {
  const file = resolve(process.argv[2] ?? "data/ai-job-forecasts-133.json");
  const src = JSON.parse(readFileSync(file, "utf8")) as Source;
  const m = src.metadata;

  if (src.jobs.length !== m.job_count) throw new Error(`Expected ${m.job_count} jobs, got ${src.jobs.length}`);
  if (src.forecasts.length !== m.forecast_count)
    throw new Error(`Expected ${m.forecast_count} forecasts, got ${src.forecasts.length}`);

  const slugs = new Set(src.jobs.map((j) => slugify(j.title)));
  if (slugs.size !== src.jobs.length) throw new Error("Job titles do not produce unique slugs");

  const { db, schema } = await import("../src/db");
  const s = schema;

  await db.transaction(async (tx) => {
    const order = (o: Record<string, string>) => Object.entries(o).map(([id, label], i) => ({ id, label, sortOrder: i }));
    const upsertLookup = async (table: typeof s.families | typeof s.workSettings | typeof s.barriers, rows: ReturnType<typeof order>) => {
      await tx
        .insert(table)
        .values(rows)
        .onConflictDoUpdate({
          target: table.id,
          set: { label: sql`excluded.label`, sortOrder: sql`excluded.sort_order` },
        });
    };
    await upsertLookup(s.families, order(src.lookups.family));
    await upsertLookup(s.workSettings, order(src.lookups.work_setting));
    await upsertLookup(s.barriers, order(src.lookups.primary_barrier));
    await tx
      .insert(s.riskGroups)
      .values(Object.entries(src.lookups.initial_group_ids).map(([id, label]) => ({ id: Number(id), label })))
      .onConflictDoUpdate({ target: s.riskGroups.id, set: { label: sql`excluded.label` } });

    await tx
      .insert(s.scenarios)
      .values(
        src.scenarios.map((sc, i) => ({
          id: sc.scenario_id,
          label: sc.label,
          assumptions: sc.assumptions,
          sourceColor: sc.color,
          sortOrder: i,
        })),
      )
      .onConflictDoUpdate({
        target: s.scenarios.id,
        set: {
          label: sql`excluded.label`,
          assumptions: sql`excluded.assumptions`,
          sourceColor: sql`excluded.source_color`,
          sortOrder: sql`excluded.sort_order`,
        },
      });

    // soc_code is deliberately left out of the update so manual mappings survive re-imports.
    await tx
      .insert(s.jobs)
      .values(
        src.jobs.map((j) => ({
          id: j.job_id,
          slug: slugify(j.title),
          title: j.title,
          aliases: j.aliases,
          cohort: j.cohort,
          familyId: j.family,
          workSettingId: j.work_setting,
          primaryBarrierId: j.primary_barrier,
          initialGroupIds: j.initial_group_ids,
        })),
      )
      .onConflictDoUpdate({
        target: s.jobs.id,
        set: {
          slug: sql`excluded.slug`,
          title: sql`excluded.title`,
          aliases: sql`excluded.aliases`,
          cohort: sql`excluded.cohort`,
          familyId: sql`excluded.family_id`,
          workSettingId: sql`excluded.work_setting_id`,
          primaryBarrierId: sql`excluded.primary_barrier_id`,
          initialGroupIds: sql`excluded.initial_group_ids`,
        },
      });

    const datasetValues = {
      slug: m.dataset_id,
      version: m.version,
      title: m.title,
      asOf: m.as_of,
      horizonYear: m.forecast_horizon_year,
      thresholdPct: m.staffing_reduction_threshold_pct,
      region: m.region,
      event: m.event,
      interpretation: m.interpretation,
      evidenceStatus: m.evidence_status,
      selection: m.selection,
      method: m.method,
      provenance: m.provenance ?? null,
      producedBy: m.produced_by ?? null,
      raw: m,
      isCurrent: true,
    };
    const [dataset] = await tx
      .insert(s.datasets)
      .values(datasetValues)
      .onConflictDoUpdate({ target: [s.datasets.slug, s.datasets.version], set: { ...datasetValues, importedAt: sql`now()` } })
      .returning({ id: s.datasets.id });

    // The newest import becomes the current edition.
    await tx.update(s.datasets).set({ isCurrent: false }).where(ne(s.datasets.id, dataset.id));

    await tx.delete(s.forecasts).where(eq(s.forecasts.datasetId, dataset.id));
    await tx.insert(s.forecasts).values(
      src.forecasts.map((f) => ({
        datasetId: dataset.id,
        jobId: f.job_id,
        scenarioId: f.scenario_id,
        rolloutYear: f.rollout_year,
        rolloutLabel: f.rollout_label,
        likelihoodPct: f.likelihood_pct,
        deltaPp: f.delta_pp,
        yearsEarlier: f.years_earlier,
        explanation: f.explanation,
      })),
    );

    await tx.delete(s.sources).where(eq(s.sources.datasetId, dataset.id));
    await tx.insert(s.sources).values(src.context_sources.map((c) => ({ datasetId: dataset.id, ...c })));

    console.log(
      `Imported ${m.dataset_id}@${m.version} (dataset ${dataset.id}): ${src.jobs.length} jobs, ${src.forecasts.length} forecasts, ${src.context_sources.length} sources.`,
    );
  });

  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
