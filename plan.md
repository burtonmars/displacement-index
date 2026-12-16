# Plan

## Shipped (MVP, 2026-12-16)

- Home: hero with job lookup, "Before you read the numbers", headline counts per scenario
- Explorer, with one filter row (highlight role, compare scenario, family, work setting) that scopes:
  - Timeline scatter: overlapping roles are grouped, click a group to list every role, nearest-point hover, keyboard access, baseline → alternative connectors
  - Dot plot of medians by family, barrier or work setting
  - Sortable table of all roles (the accessible table view)
- Job pages (`/jobs/[slug]`, 133 prerendered): three scenario cards with explanations, position among all roles, similar roles
- About page: definition, caveats, method, scenarios, sources
- Postgres + Drizzle schema with versioned datasets; idempotent seed

## Next ideas (from the brainstorm)

1. **Sensitivity plot**: AGI Δ against robotics Δ, showing which roles respond to which breakthrough
2. **Three-scenario heatmap**: one row per role
3. **Compare pinned roles**: pick 2–4 roles side by side (`/compare?jobs=…`)
4. **Share cards**: an OG image per job page
5. **Scrolling story intro**: a guided walkthrough before the explorer
6. **Employment scale**: map `jobs.soc_code` → BLS / StatCan headcounts (new `employment` table keyed by soc_code + source + year). Framing needs care, because the sample is unweighted.
7. **AI-written summaries**: per family or scenario, generated once from the explanations and stored (new `summaries` table, versioned by dataset)
8. **Edition history**: once v2 data exists, show how each role's estimate moved (the schema already supports multiple `datasets` rows)
9. Light/dark theme toggle (currently follows the OS setting)
