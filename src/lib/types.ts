export const SCENARIO_IDS = ["baseline", "agi_2029", "robotics_2029"] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];
export type AltScenarioId = Exclude<ScenarioId, "baseline">;

export type Forecast = {
  year: number; // half-year plotting position
  label: string; // "2027–2028"
  pct: number; // likelihood 0–100
  deltaPp: number;
  yearsEarlier: number;
  explanation: string;
};

export type Job = {
  id: string;
  slug: string;
  title: string;
  aliases: string[];
  cohort: string;
  family: string;
  setting: string;
  barrier: string;
  f: Record<ScenarioId, Forecast>;
};

export type Lookup = { id: string; label: string };

export type Scenario = { id: ScenarioId; label: string; assumptions: string };

export type DatasetInfo = {
  slug: string;
  version: string;
  title: string;
  asOf: string;
  horizonYear: number;
  thresholdPct: number;
  region: string;
  event: string;
  interpretation: string;
  evidenceStatus: string;
  selection: string;
  method: string[];
  provenance: string | null;
  producedBy: string | null;
};

export type SiteData = {
  dataset: DatasetInfo;
  scenarios: Scenario[];
  families: Lookup[];
  settings: Lookup[];
  barriers: Lookup[];
  jobs: Job[];
  sources: { publisher: string; title: string; url: string; use: string }[];
};

export type GroupKey = "family" | "barrier" | "setting";
