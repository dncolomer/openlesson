import {
  explorationStrategyById,
  EXPLORATION_STRATEGIES,
  type ExplorationStrategy,
} from "@/lib/regions/region-simulation";
import {
  AI_USE_CATALOG,
  REGION_SIMULATION_MIN_SAMPLES_PER_AI_USE,
} from "@/lib/regions/region-simulation-ai-use-catalog";

export const RESULTS_SIMULATION_SAMPLE_CHOICES = [3, 5, 10] as const;
export type ResultsSimulationSampleChoice = (typeof RESULTS_SIMULATION_SAMPLE_CHOICES)[number];
export const RESULTS_SIMULATION_DEFAULT_SAMPLES: ResultsSimulationSampleChoice = 5;
export const RESULTS_SIMULATION_AI_USE_SAMPLES = REGION_SIMULATION_MIN_SAMPLES_PER_AI_USE;

export type ResultsSimulationArchetype = {
  id: string;
  name: string;
  strategyId: string;
};

/** Built-in host personas, with group-facing names. */
export const RESULTS_SIMULATION_ARCHETYPES: readonly ResultsSimulationArchetype[] = [
  { id: "balanced", name: "Balanced", strategyId: "balanced" },
  { id: "methodical", name: "Methodical", strategyId: "information-seeking" },
  { id: "exploratory", name: "Exploratory", strategyId: "novelty-seeking" },
  { id: "shortcut", name: "Commits early", strategyId: "exploit-heavy" },
  { id: "focused", name: "Stays with one path", strategyId: "narrow-and-deep" },
];

export const RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS: readonly string[] =
  RESULTS_SIMULATION_ARCHETYPES.map((row) => row.id);

export function resultsSimulationPath(token: string): string {
  return `/api/results/${encodeURIComponent(String(token || "").trim())}/simulate`;
}

export function resultsSimulationJobsPath(token: string): string {
  return `${resultsSimulationPath(token)}/jobs`;
}

export function clampResultsSimulationSamples(value: unknown): ResultsSimulationSampleChoice {
  const n = Math.round(Number(value));
  if (n >= 10) return 10;
  if (n >= 5) return 5;
  return 3;
}

export function parseResultsSimulationArchetypeIds(value: unknown): string[] {
  const listed = Array.isArray(value) ? value : [];
  const allowed = new Set(RESULTS_SIMULATION_ARCHETYPES.map((row) => row.id));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of listed) {
    const id = String(item || "").trim();
    if (!id || !allowed.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out.length ? out : [...RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS];
}

export function strategiesFromResultsArchetypes(
  archetypeIds: readonly string[],
): ExplorationStrategy[] {
  const ids = parseResultsSimulationArchetypeIds(archetypeIds);
  const out: ExplorationStrategy[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const archetype = RESULTS_SIMULATION_ARCHETYPES.find((row) => row.id === id);
    const strategy = explorationStrategyById(archetype?.strategyId);
    if (!strategy || seen.has(strategy.id)) continue;
    seen.add(strategy.id);
    out.push(strategy);
  }
  return out.length ? out : [...EXPLORATION_STRATEGIES];
}

export function resultsSimulationRunTotal(input: {
  archetypeCount: number;
  samplesPerStrategy: number;
  aiUse: boolean;
}): number {
  const archetypes = Math.max(0, Math.floor(input.archetypeCount) || 0);
  const samples = clampResultsSimulationSamples(input.samplesPerStrategy);
  const exploration = archetypes * samples;
  const aiUse = input.aiUse ? AI_USE_CATALOG.length * RESULTS_SIMULATION_AI_USE_SAMPLES : 0;
  return exploration + aiUse;
}

export function interpretResultsSimulationJob(payload: Record<string, unknown> | null | undefined): {
  phase: "pending" | "done" | "failed";
  jobId: string;
  followUpJobId: string;
  done: number;
  total: number;
  status: string;
  error: string;
} {
  const jobId = String(payload?.jobId || "").trim();
  const followUpJobId = String(payload?.followUpJobId || "").trim();
  const status = String(payload?.status || "").trim();
  const done = Math.max(0, Math.floor(Number(payload?.done) || 0));
  const total = Math.max(0, Math.floor(Number(payload?.total) || 0));
  const error =
    typeof payload?.error === "string" && payload.error.trim() ? payload.error.trim() : "";
  if (status === "failed") {
    return {
      phase: "failed",
      jobId,
      followUpJobId,
      done,
      total,
      status: "failed",
      error: error || "Simulation failed",
    };
  }
  if (status === "done") {
    return { phase: "done", jobId, followUpJobId, done, total, status, error: "" };
  }
  return { phase: "pending", jobId, followUpJobId, done, total, status: status || "queued", error: "" };
}
