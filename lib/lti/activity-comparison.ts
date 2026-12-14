/**
 * Professor-facing class mix for LTI create, mapped onto existing
 * exploration strategies and region-simulation sample counts.
 */

import {
  AI_USE_CATALOG,
  REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE,
} from "@/lib/regions/region-simulation-ai-use-catalog";
import {
  clampSamplesPerStrategy,
  parseSimulationStrategies,
  REGION_SIMULATION_MAX_SAMPLES,
  REGION_SIMULATION_MIN_SAMPLES,
  type ExplorationStrategy,
} from "@/lib/regions/region-simulation";

export const CLASS_APPROACH_IDS = [
  "methodical",
  "trial_and_error",
  "shortcut_seeking",
  "gets_stuck_early",
] as const;

export type ClassApproachId = (typeof CLASS_APPROACH_IDS)[number];

export type ClassApproach = {
  id: ClassApproachId;
  name: string;
  description: string;
  strategyId: string;
};

export const CLASS_APPROACHES: readonly ClassApproach[] = [
  {
    id: "methodical",
    name: "Methodical",
    description: "Works through the problem in order and checks uncertainty as they go.",
    strategyId: "information-seeking",
  },
  {
    id: "trial_and_error",
    name: "Trial-and-error",
    description: "Tries unfamiliar paths and switches when something looks new.",
    strategyId: "novelty-seeking",
  },
  {
    id: "shortcut_seeking",
    name: "Shortcut-seeking",
    description: "Commits early to the cheapest path they already like.",
    strategyId: "exploit-heavy",
  },
  {
    id: "gets_stuck_early",
    name: "Gets stuck early",
    description: "Picks one approach and stays with it, even when it stalls.",
    strategyId: "narrow-and-deep",
  },
];

export const DEFAULT_SIMULATED_CLASS_SIZE = 24;
export const MIN_SIMULATED_CLASS_SIZE = REGION_SIMULATION_MIN_SAMPLES;
export const MAX_SIMULATED_CLASS_SIZE =
  REGION_SIMULATION_MAX_SAMPLES * CLASS_APPROACH_IDS.length;

const APPROACH_BY_ID = new Map(CLASS_APPROACHES.map((row) => [row.id, row]));

export function parseClassApproachIds(value: unknown): ClassApproachId[] {
  const listed = Array.isArray(value)
    ? value
    : String(value ?? "")
        .split(/[,\s]+/)
        .map((item) => item.trim())
        .filter(Boolean);
  const seen = new Set<ClassApproachId>();
  const out: ClassApproachId[] = [];
  for (const item of listed) {
    const id = String(item || "").trim() as ClassApproachId;
    if (!APPROACH_BY_ID.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function clampSimulatedClassSize(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return DEFAULT_SIMULATED_CLASS_SIZE;
  return Math.max(MIN_SIMULATED_CLASS_SIZE, Math.min(MAX_SIMULATED_CLASS_SIZE, n));
}

export function samplesPerStrategyForClassSize(input: {
  classSize: unknown;
  approachCount: number;
}): number {
  const count = Math.max(1, Math.floor(input.approachCount) || 1);
  const size = clampSimulatedClassSize(input.classSize);
  return clampSamplesPerStrategy(Math.max(1, Math.round(size / count)));
}

export function strategiesFromClassApproaches(
  approachIds: readonly string[],
): ExplorationStrategy[] {
  const ids = parseClassApproachIds(approachIds);
  const strategyIds = ids
    .map((id) => APPROACH_BY_ID.get(id)?.strategyId)
    .filter((id): id is string => Boolean(id));
  return parseSimulationStrategies({ strategyIds });
}

export function truthyFormFlag(value: unknown): boolean {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase();
  return raw === "1" || raw === "true" || raw === "on" || raw === "yes";
}

export type ActivityComparisonPlan = {
  simulate: boolean;
  classSize: number;
  approachIds: ClassApproachId[];
  strategies: ExplorationStrategy[];
  samplesPerStrategy: number;
  includeAiUse: boolean;
  aiUseCatalogIds: string[];
  samplesPerAiUse: number;
  createReference: boolean;
  durationMinutes: number | null;
  regionName: string;
};

export function parseActivityComparisonFields(
  body: Record<string, string>,
  activityTitle?: string,
): ActivityComparisonPlan {
  const selected = parseClassApproachIds(body.approaches || body.approachIds);
  const strategies = strategiesFromClassApproaches(selected);
  const classSize = clampSimulatedClassSize(body.classSize);
  const title = String(activityTitle || body.name || "").trim() || "Activity";
  const durationRaw = String(body.durationMinutes || "").trim();
  const durationMinutes = durationRaw ? Number(durationRaw) : null;
  return {
    simulate: truthyFormFlag(body.simulateClass),
    classSize,
    approachIds: selected,
    strategies,
    samplesPerStrategy: samplesPerStrategyForClassSize({
      classSize,
      approachCount: Math.max(1, strategies.length),
    }),
    includeAiUse: truthyFormFlag(body.includeAiUse),
    aiUseCatalogIds: truthyFormFlag(body.includeAiUse)
      ? AI_USE_CATALOG.map((row) => row.id)
      : [],
    samplesPerAiUse: REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE,
    createReference: truthyFormFlag(body.createReference),
    durationMinutes: Number.isFinite(durationMinutes) ? durationMinutes : null,
    regionName: `${title} class map`,
  };
}
