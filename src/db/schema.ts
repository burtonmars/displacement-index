import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

/**
 * A published edition of the forecasts. Every forecast row belongs to one
 * dataset version, so future editions can sit beside this one and be compared
 * ("how has the outlook for paralegals changed since v1?").
 */
export const datasets = pgTable(
  "datasets",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(), // e.g. "ai-job-transition-outlook"
    version: text("version").notNull(), // e.g. "1.0.0"
    title: text("title").notNull(),
    asOf: date("as_of").notNull(),
    horizonYear: integer("horizon_year").notNull(),
    thresholdPct: integer("threshold_pct").notNull(),
    region: text("region").notNull(),
    /** The definition being forecast, and the caveats that must travel with it. */
    event: text("event").notNull(),
    interpretation: text("interpretation").notNull(),
    evidenceStatus: text("evidence_status").notNull(),
    selection: text("selection").notNull(),
    method: jsonb("method").$type<string[]>().notNull(),
    provenance: text("provenance"),
    /** Who or what produced the estimates, e.g. the model that generated them. */
    producedBy: text("produced_by"),
    /** Raw source metadata, kept whole so nothing is lost on import. */
    raw: jsonb("raw").notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    importedAt: timestamp("imported_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.slug, t.version)],
);

export const scenarios = pgTable("scenarios", {
  id: text("id").primaryKey(), // baseline | agi_2029 | robotics_2029
  label: text("label").notNull(),
  assumptions: text("assumptions").notNull(),
  /** Colour suggested by the source. The UI uses its own validated palette. */
  sourceColor: text("source_color"),
  sortOrder: integer("sort_order").notNull(),
});

/* ---------- Lookups (editorial tags) ---------- */

export const families = pgTable("families", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const workSettings = pgTable("work_settings", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const barriers = pgTable("barriers", {
  id: text("id").primaryKey(),
  label: text("label").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const riskGroups = pgTable("risk_groups", {
  id: integer("id").primaryKey(),
  label: text("label").notNull(),
});

/* ---------- Occupations ---------- */

export const jobs = pgTable(
  "jobs",
  {
    id: text("id").primaryKey(), // j001 … stable across dataset versions
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    aliases: text("aliases").array().notNull().default([]),
    cohort: text("cohort").notNull(), // original | added
    familyId: text("family_id")
      .notNull()
      .references(() => families.id),
    workSettingId: text("work_setting_id")
      .notNull()
      .references(() => workSettings.id),
    primaryBarrierId: text("primary_barrier_id")
      .notNull()
      .references(() => barriers.id),
    initialGroupIds: integer("initial_group_ids").array().notNull().default([]),
    /**
     * Standard Occupational Classification code, for joining BLS / StatCan
     * employment data later. Null until mapped.
     */
    socCode: text("soc_code"),
  },
  (t) => [index("jobs_family_idx").on(t.familyId)],
);

/* ---------- Forecasts ---------- */

export const forecasts = pgTable(
  "forecasts",
  {
    datasetId: integer("dataset_id")
      .notNull()
      .references(() => datasets.id, { onDelete: "cascade" }),
    jobId: text("job_id")
      .notNull()
      .references(() => jobs.id),
    scenarioId: text("scenario_id")
      .notNull()
      .references(() => scenarios.id),
    /** Half-year plotting position, 2026–2036. */
    rolloutYear: real("rollout_year").notNull(),
    rolloutLabel: text("rollout_label").notNull(),
    /** Subjective chance (0–100, steps of 5) of crossing the staffing threshold by the horizon. */
    likelihoodPct: integer("likelihood_pct").notNull(),
    /** Change vs baseline, percentage points. 0 for baseline. */
    deltaPp: integer("delta_pp").notNull(),
    /** Years earlier than baseline. 0 for baseline. */
    yearsEarlier: real("years_earlier").notNull(),
    explanation: text("explanation").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.datasetId, t.jobId, t.scenarioId] }),
    index("forecasts_dataset_scenario_idx").on(t.datasetId, t.scenarioId),
  ],
);

export const sources = pgTable("sources", {
  id: serial("id").primaryKey(),
  datasetId: integer("dataset_id")
    .notNull()
    .references(() => datasets.id, { onDelete: "cascade" }),
  publisher: text("publisher").notNull(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  use: text("use").notNull(),
});
