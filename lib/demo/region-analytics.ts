/**
 * Pure analytical summaries for the public `/demo/region/[slug]` dashboard.
 * Derives headline figures, approach groups, AI-use proximity distributions,
 * and individual learner timelines strictly from `KnowledgeRegionDetails`.
 */

import type {
  KnowledgeRegionDetails,
  KnowledgeRegionDetailsSample,
} from "@/lib/regions/knowledge-region-details";
import { presentClassDriftView, type ClassDriftView } from "@/lib/demo/class-drift";
import {
  DEFAULT_AI_USE_THRESHOLD,
  knowledgeRegionIdentityKey,
} from "@/lib/regions/knowledge-region-figure";

export type DemoTabId =
  | "overview"
  | "drift"
  | "approaches"
  | "ai_use"
  | "paths"
  | "map";

export const DEMO_TABS: ReadonlyArray<{ id: DemoTabId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "drift", label: "Class drift" },
  { id: "approaches", label: "Approaches" },
  { id: "ai_use", label: "AI use" },
  { id: "paths", label: "Learner paths" },
  { id: "map", label: "Region map" },
];

export function parseDemoTab(input: {
  view?: string | null;
  space?: string | null;
  track?: string | null;
  identity?: string | null;
  hasClassDrift?: boolean;
}): DemoTabId {
  const view = String(input.view || "")
    .trim()
    .toLowerCase();
  if (view === "overview") return "overview";
  if (view === "drift" && input.hasClassDrift !== false) return "drift";
  if (view === "approaches") return "approaches";
  if (view === "ai_use" || view === "ai-use") return "ai_use";
  if (view === "paths" || view === "path") return "paths";
  if (view === "map" || view === "region") return "map";

  const space = String(input.space || "")
    .trim()
    .toLowerCase();
  const track = String(input.track || "")
    .trim()
    .toLowerCase();
  if (space === "ai_use") return "ai_use";
  if (track === "path" || String(input.identity || "").trim()) return "paths";
  if (space === "quadrant") return "map";
  return "overview";
}

export function publicDemoRegionTitle(
  regionPathOrSlug: string | null | undefined,
  fallbackName?: string | null,
): string {
  const key = String(regionPathOrSlug || "").toLowerCase();
  const name = String(fallbackName || "").trim();
  if (key.includes("rookmere") || name.toLowerCase().includes("rookmere")) {
    return "University of Rookmere · Class overview";
  }
  return name || "Class overview";
}

function median(values: readonly number[]): number | null {
  const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? null;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

function isRealLearnerSample(sample: KnowledgeRegionDetailsSample): boolean {
  return sample.pointKind === "analysis" || sample.pointKind === "cohort";
}

function nearestClusterDistance(
  sample: KnowledgeRegionDetailsSample,
  group: "strategy" | "ai_use",
): { clusterId: string; label: string; distance: number } | null {
  const rows = (sample.clusterDistances ?? [])
    .filter((row) => row.group === group && Number.isFinite(row.distance))
    .sort((a, b) => a.distance - b.distance);
  return rows[0] ?? null;
}

export type DemoApproachRow = {
  id: string;
  name: string;
  simulatedCount: number;
  learnerCount: number;
  learnerShare: number;
  medianDistance: number | null;
  closestLearner: string | null;
  closestDistance: number | null;
};

export type DemoDivergenceRow = {
  id: string;
  identity: string;
  nearestApproach: string | null;
  nearestApproachDistance: number | null;
  unsysDistance: number | null;
  createdAt: string | null;
};

export type DemoApproachesSummary = {
  rows: DemoApproachRow[];
  totalLearnerRuns: number;
  uniqueLearners: number;
  primaryApproach: DemoApproachRow | null;
  divergenceRows: DemoDivergenceRow[];
};

export function presentDemoApproachesSummary(
  details: KnowledgeRegionDetails,
): DemoApproachesSummary {
  const learnerSamples = details.samples.filter(isRealLearnerSample);
  const uniqueLearnerKeys = new Set(
    learnerSamples.map((sample) => knowledgeRegionIdentityKey(sample)).filter(Boolean),
  );

  const byCluster = new Map<
    string,
    {
      distances: number[];
      nearestSamples: Array<{ identity: string; distance: number }>;
    }
  >();

  for (const cluster of details.clusters) {
    byCluster.set(cluster.id, { distances: [], nearestSamples: [] });
  }

  const divergenceRows: DemoDivergenceRow[] = [];

  for (const sample of learnerSamples) {
    const identity = sample.identity || sample.id;
    const strategyDists = (sample.clusterDistances ?? []).filter(
      (row) => row.group === "strategy" && Number.isFinite(row.distance),
    );
    for (const row of strategyDists) {
      const bucket = byCluster.get(row.clusterId);
      if (bucket) bucket.distances.push(row.distance);
    }
    const nearest = nearestClusterDistance(sample, "strategy");
    if (nearest) {
      const bucket = byCluster.get(nearest.clusterId);
      if (bucket) {
        bucket.nearestSamples.push({ identity, distance: nearest.distance });
      }
    }
    divergenceRows.push({
      id: sample.id,
      identity,
      nearestApproach: nearest?.label ?? sample.strategyName ?? null,
      nearestApproachDistance: nearest?.distance ?? null,
      unsysDistance:
        typeof sample.unsysDistance === "number" && Number.isFinite(sample.unsysDistance)
          ? sample.unsysDistance
          : null,
      createdAt: sample.embedding.created_at ?? null,
    });
  }

  const totalLearnerRuns = learnerSamples.length;
  const rows: DemoApproachRow[] = details.clusters
    .map((cluster) => {
      const bucket = byCluster.get(cluster.id);
      const nearestSorted = [...(bucket?.nearestSamples ?? [])].sort(
        (a, b) => a.distance - b.distance,
      );
      const learnerCount = nearestSorted.length;
      return {
        id: cluster.id,
        name: cluster.strategyName,
        simulatedCount: cluster.sampleCount,
        learnerCount,
        learnerShare: totalLearnerRuns > 0 ? learnerCount / totalLearnerRuns : 0,
        medianDistance: median(bucket?.distances ?? []),
        closestLearner: nearestSorted[0]?.identity ?? null,
        closestDistance: nearestSorted[0]?.distance ?? null,
      };
    })
    .sort((a, b) => {
      if (b.learnerCount !== a.learnerCount) return b.learnerCount - a.learnerCount;
      const aMed = a.medianDistance ?? Number.POSITIVE_INFINITY;
      const bMed = b.medianDistance ?? Number.POSITIVE_INFINITY;
      return aMed - bMed;
    });

  divergenceRows.sort((a, b) => {
    const aScore = a.unsysDistance ?? a.nearestApproachDistance ?? -1;
    const bScore = b.unsysDistance ?? b.nearestApproachDistance ?? -1;
    return bScore - aScore;
  });

  return {
    rows,
    totalLearnerRuns,
    uniqueLearners: uniqueLearnerKeys.size,
    primaryApproach: rows[0] ?? null,
    divergenceRows,
  };
}

export type DemoAiUsePoint = {
  id: string;
  identity: string;
  pointKind: KnowledgeRegionDetailsSample["pointKind"];
  nearestModelId: string | null;
  nearestModelLabel: string | null;
  distance: number;
  withinThreshold: boolean;
};

export type DemoAiUseModelRow = {
  id: string;
  label: string;
  withinCount: number;
  nearestCount: number;
  medianDistance: number | null;
  closestDistance: number | null;
  closestIdentity: string | null;
};

export type DemoAiUseSummary = {
  threshold: number;
  maxDistance: number;
  models: DemoAiUseModelRow[];
  points: DemoAiUsePoint[];
  learnerPoints: DemoAiUsePoint[];
  withinCount: number;
  farCount: number;
  learnerWithinCount: number;
};

export function presentDemoAiUseSummary(
  details: KnowledgeRegionDetails,
  threshold = DEFAULT_AI_USE_THRESHOLD,
): DemoAiUseSummary {
  const safeThreshold = Number.isFinite(threshold) ? Math.max(0, threshold) : DEFAULT_AI_USE_THRESHOLD;
  const nonAiSamples = details.samples.filter((sample) => sample.pointKind !== "ai_use");

  const points: DemoAiUsePoint[] = [];
  for (const sample of nonAiSamples) {
    const preNearest = nearestClusterDistance(sample, "ai_use");
    const distance =
      typeof sample.nearestAiUseDistance === "number" && Number.isFinite(sample.nearestAiUseDistance)
        ? sample.nearestAiUseDistance
        : preNearest?.distance ?? null;
    if (distance == null) continue;
    const nearestModelId = sample.nearestAiUseClusterId ?? preNearest?.clusterId ?? null;
    const nearestModelLabel = sample.nearestAiUseLabel ?? preNearest?.label ?? null;
    points.push({
      id: sample.id,
      identity: sample.identity || sample.id,
      pointKind: sample.pointKind,
      nearestModelId,
      nearestModelLabel,
      distance,
      withinThreshold: distance <= safeThreshold,
    });
  }

  points.sort((a, b) => a.distance - b.distance);
  const learnerPoints = points.filter(
    (point) => point.pointKind === "analysis" || point.pointKind === "cohort",
  );

  const maxDistance = Math.max(
    safeThreshold + 0.1,
    1.0,
    ...points.map((point) => point.distance),
  );

  const models: DemoAiUseModelRow[] = details.aiUseClusters.map((cluster) => {
    const members = points.filter(
      (point) =>
        point.nearestModelId === cluster.id ||
        point.nearestModelLabel === cluster.strategyName,
    );
    const sorted = [...members].sort((a, b) => a.distance - b.distance);
    return {
      id: cluster.id,
      label: cluster.strategyName,
      withinCount: members.filter((point) => point.withinThreshold).length,
      nearestCount: members.length,
      medianDistance: median(members.map((point) => point.distance)),
      closestDistance: sorted[0]?.distance ?? null,
      closestIdentity: sorted[0]?.identity ?? null,
    };
  });

  const withinCount = points.filter((point) => point.withinThreshold).length;
  const learnerWithinCount = learnerPoints.filter((point) => point.withinThreshold).length;

  return {
    threshold: safeThreshold,
    maxDistance,
    models,
    points,
    learnerPoints,
    withinCount,
    farCount: points.length - withinCount,
    learnerWithinCount,
  };
}

export type DemoLearnerPathStep = {
  id: string;
  index: number;
  createdAt: string | null;
  nearestApproach: string | null;
  nearestApproachDistance: number | null;
  nearestAiModel: string | null;
  nearestAiDistance: number | null;
  unsysDistance: number | null;
  stepDelta: number | null;
};

export type DemoLearnerPath = {
  key: string;
  identity: string;
  pointKind: KnowledgeRegionDetailsSample["pointKind"];
  steps: DemoLearnerPathStep[];
  latestApproach: string | null;
  latestApproachDistance: number | null;
  latestAiModel: string | null;
  latestAiDistance: number | null;
};

function createdAtMs(value: string | null | undefined): number {
  const ms = Date.parse(String(value || "").trim());
  return Number.isFinite(ms) ? ms : Number.POSITIVE_INFINITY;
}

export function presentDemoLearnerPaths(
  details: KnowledgeRegionDetails,
): DemoLearnerPath[] {
  const real = details.samples.filter(isRealLearnerSample);
  const pool = real.length ? real : details.samples.filter((s) => s.pointKind !== "ai_use");

  const coordById = new Map(
    (details.visualProjection?.coords ?? []).map((coord) => [coord.id, coord] as const),
  );

  const grouped = new Map<string, KnowledgeRegionDetailsSample[]>();
  for (const sample of pool) {
    const key = knowledgeRegionIdentityKey(sample);
    if (!key) continue;
    const list = grouped.get(key) ?? [];
    list.push(sample);
    grouped.set(key, list);
  }

  const paths: DemoLearnerPath[] = [];
  for (const [key, list] of grouped.entries()) {
    const sorted = [...list].sort((a, b) => {
      const byTime = createdAtMs(a.embedding.created_at) - createdAtMs(b.embedding.created_at);
      return byTime !== 0 ? byTime : a.id.localeCompare(b.id);
    });
    const steps: DemoLearnerPathStep[] = sorted.map((sample, index) => {
      const approach = nearestClusterDistance(sample, "strategy");
      const ai = nearestClusterDistance(sample, "ai_use");
      let stepDelta: number | null = null;
      if (index > 0) {
        const prev = sorted[index - 1]!;
        const v1 = prev.embedding.vector;
        const v2 = sample.embedding.vector;
        if (Array.isArray(v1) && Array.isArray(v2) && v1.length > 0 && v1.length === v2.length) {
          let sumSq = 0;
          for (let i = 0; i < v1.length; i += 1) {
            const diff = (v2[i] ?? 0) - (v1[i] ?? 0);
            sumSq += diff * diff;
          }
          stepDelta = Math.sqrt(sumSq);
        } else {
          const c1 = coordById.get(prev.id);
          const c2 = coordById.get(sample.id);
          if (c1 && c2) {
            stepDelta = Math.hypot(c2.screenX - c1.screenX, c2.screenY - c1.screenY) / 100;
          }
        }
      }
      return {
        id: sample.id,
        index: index + 1,
        createdAt: sample.embedding.created_at ?? null,
        nearestApproach: approach?.label ?? sample.strategyName ?? null,
        nearestApproachDistance: approach?.distance ?? null,
        nearestAiModel: sample.nearestAiUseLabel ?? ai?.label ?? null,
        nearestAiDistance:
          typeof sample.nearestAiUseDistance === "number" &&
          Number.isFinite(sample.nearestAiUseDistance)
            ? sample.nearestAiUseDistance
            : ai?.distance ?? null,
        unsysDistance:
          typeof sample.unsysDistance === "number" && Number.isFinite(sample.unsysDistance)
            ? sample.unsysDistance
            : null,
        stepDelta,
      };
    });
    const latest = steps[steps.length - 1];
    paths.push({
      key,
      identity: sorted[0]?.identity || key,
      pointKind: sorted[0]?.pointKind ?? "analysis",
      steps,
      latestApproach: latest?.nearestApproach ?? null,
      latestApproachDistance: latest?.nearestApproachDistance ?? null,
      latestAiModel: latest?.nearestAiModel ?? null,
      latestAiDistance: latest?.nearestAiDistance ?? null,
    });
  }

  return paths.sort((a, b) => {
    if (b.steps.length !== a.steps.length) return b.steps.length - a.steps.length;
    return a.identity.localeCompare(b.identity);
  });
}

export type DemoOverviewSummary = {
  cohortCount: number;
  weekCount: number;
  flaggedCount: number;
  recoveredCount: number;
  midtermUpperPeak: number | null;
  driftView: ClassDriftView | null;
  approaches: DemoApproachesSummary;
  aiUse: DemoAiUseSummary;
  learnerPaths: DemoLearnerPath[];
};

export function presentDemoOverviewSummary(
  details: KnowledgeRegionDetails,
  aiUseThreshold = DEFAULT_AI_USE_THRESHOLD,
): DemoOverviewSummary {
  const driftView = details.classDrift
    ? presentClassDriftView({ series: details.classDrift })
    : null;
  const approaches = presentDemoApproachesSummary(details);
  const aiUse = presentDemoAiUseSummary(details, aiUseThreshold);
  const learnerPaths = presentDemoLearnerPaths(details);

  const flaggedCount = driftView
    ? driftView.students.filter((row) => row.role === "flagged").length
    : 0;
  const recoveredCount = driftView
    ? driftView.students.filter((row) => row.role === "recovered").length
    : 0;
  const midtermUpperPeak =
    driftView?.midterm && driftView.band.upper.length
      ? Math.max(...driftView.band.upper)
      : null;

  return {
    cohortCount: driftView ? driftView.students.length : approaches.uniqueLearners,
    weekCount: driftView ? driftView.weekCount : 0,
    flaggedCount,
    recoveredCount,
    midtermUpperPeak,
    driftView,
    approaches,
    aiUse,
    learnerPaths,
  };
}
