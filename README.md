# The Displacement Index

Calm, plain-language visualizations of judgment-based forecasts for how AI and
robotics could change staffing in 133 occupations by 2036 (Canada and the US).

Next.js 16 (App Router, Cache Components) · Tailwind 4 · Postgres + Drizzle ·
D3 scales rendered as React SVG.

## Setup

```bash
npm install
cp .env.example .env.local     # points at the local Docker database
npm run db:setup               # docker compose up + migrate + seed
npm run dev                    # http://localhost:3000
```

Postgres runs in Docker on port **5440** (container `displacement-index-db`).

## Scripts

| Script | What it does |
|---|---|
| `db:up` | Start Postgres in Docker and wait until healthy |
| `db:generate` | Generate a migration from `src/db/schema.ts` |
| `db:migrate` | Apply migrations |
| `db:seed [file]` | Import a forecasts JSON file (default `data/ai-job-forecasts-133.json`). Idempotent; the newest import becomes the current edition |
| `db:studio` | Browse the database in Drizzle Studio |
| `typecheck` | `tsc --noEmit` (run `npx next typegen` first on a fresh clone) |

## How it fits together

- `data/` holds the source JSON. `scripts/seed.ts` loads it into Postgres.
- `src/db/schema.ts` defines the tables: `datasets` (versioned editions),
  `scenarios`, `jobs` (stable `j001` ids, plus a nullable `soc_code` for joining
  employment data later), `forecasts` (one row per dataset × job × scenario),
  `sources`, and lookup tables.
- `src/lib/data.ts` has one cached read (`'use cache'`, tag `dataset`) that
  every page shares. All 133 job pages are prerendered at build time.
- `src/components/` contains the charts: `Scatter` (timeline), `GroupChart`
  (medians by family, barrier or setting), `RolesTable` (the table view),
  `JobSearch` (combobox), and `Explorer` (one filter row scoping all of them).

## Chart colours

Scenario colours are categorical slots 1–3 of a CVD-validated palette (blue,
orange, aqua), checked all-pairs on both surfaces. The source file's suggested
colours were not used because its blue and purple are indistinguishable under
deuteranopia (ΔE 2.1). Orange and aqua fall below 3:1 contrast on the light
surface, so the legend and the full table view are required, not optional.

## Deploying

Point `DATABASE_URL` at a hosted Postgres (for example Neon from the Vercel
Marketplace), then run `db:migrate` and `db:seed` against it. The build reads
from the database to prerender pages.

## Framing rules

The estimates are subjective, unweighted and about *staffing levels*, not
people losing jobs. Every view keeps the threshold, horizon and that caveat
visible. Don't interpolate yearly paths, and don't add the two scenario effects
together.
