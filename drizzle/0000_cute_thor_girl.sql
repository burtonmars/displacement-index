CREATE TABLE "barriers" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "datasets" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"version" text NOT NULL,
	"title" text NOT NULL,
	"as_of" date NOT NULL,
	"horizon_year" integer NOT NULL,
	"threshold_pct" integer NOT NULL,
	"region" text NOT NULL,
	"event" text NOT NULL,
	"interpretation" text NOT NULL,
	"evidence_status" text NOT NULL,
	"selection" text NOT NULL,
	"method" jsonb NOT NULL,
	"provenance" text,
	"raw" jsonb NOT NULL,
	"is_current" boolean DEFAULT false NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "datasets_slug_version_unique" UNIQUE("slug","version")
);
--> statement-breakpoint
CREATE TABLE "families" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "forecasts" (
	"dataset_id" integer NOT NULL,
	"job_id" text NOT NULL,
	"scenario_id" text NOT NULL,
	"rollout_year" real NOT NULL,
	"rollout_label" text NOT NULL,
	"likelihood_pct" integer NOT NULL,
	"delta_pp" integer NOT NULL,
	"years_earlier" real NOT NULL,
	"explanation" text NOT NULL,
	CONSTRAINT "forecasts_dataset_id_job_id_scenario_id_pk" PRIMARY KEY("dataset_id","job_id","scenario_id")
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"aliases" text[] DEFAULT '{}' NOT NULL,
	"cohort" text NOT NULL,
	"family_id" text NOT NULL,
	"work_setting_id" text NOT NULL,
	"primary_barrier_id" text NOT NULL,
	"initial_group_ids" integer[] DEFAULT '{}' NOT NULL,
	"soc_code" text,
	CONSTRAINT "jobs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "risk_groups" (
	"id" integer PRIMARY KEY NOT NULL,
	"label" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scenarios" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"assumptions" text NOT NULL,
	"source_color" text,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" serial PRIMARY KEY NOT NULL,
	"dataset_id" integer NOT NULL,
	"publisher" text NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"use" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "work_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_dataset_id_datasets_id_fk" FOREIGN KEY ("dataset_id") REFERENCES "public"."datasets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_job_id_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "forecasts" ADD CONSTRAINT "forecasts_scenario_id_scenarios_id_fk" FOREIGN KEY ("scenario_id") REFERENCES "public"."scenarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_work_setting_id_work_settings_id_fk" FOREIGN KEY ("work_setting_id") REFERENCES "public"."work_settings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_primary_barrier_id_barriers_id_fk" FOREIGN KEY ("primary_barrier_id") REFERENCES "public"."barriers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_dataset_id_datasets_id_fk" FOREIGN KEY ("dataset_id") REFERENCES "public"."datasets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "forecasts_dataset_scenario_idx" ON "forecasts" USING btree ("dataset_id","scenario_id");--> statement-breakpoint
CREATE INDEX "jobs_family_idx" ON "jobs" USING btree ("family_id");