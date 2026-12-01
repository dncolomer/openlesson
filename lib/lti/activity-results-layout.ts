import {
  normalizeUnsysRadius,
  type LtiActivityCluster,
  type LtiActivityLearnerRow,
} from "@/lib/lti/activity-results";

export type LtiClusterWheelSection = {
  clusterId: string;
  label: string;
  sampleCount: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  path: string;
  index: number;
};

export type LtiClusterWheelMark = {
  identity: string;
  label: string;
  letter: string;
  clusterId: string | null;
  clusterName: string | null;
  distance: number | null;
  x: number;
  y: number;
  radius: number;
  angle: number;
};

export type LtiClusterWheelLayout = {
  cx: number;
  cy: number;
  radius: number;
  inner: number;
  outer: number;
  sections: LtiClusterWheelSection[];
  marks: LtiClusterWheelMark[];
  maxDistance: number;
};

function unitHash(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

function pieSlicePath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
): string {
  const sweep = endAngle - startAngle;
  if (sweep >= Math.PI * 2 - 1e-6) {
    return `M ${cx - radius} ${cy} a ${radius} ${radius} 0 1 1 ${radius * 2} 0 a ${radius} ${radius} 0 1 1 ${-radius * 2} 0 Z`;
  }
  const x0 = cx + Math.cos(startAngle) * radius;
  const y0 = cy + Math.sin(startAngle) * radius;
  const x1 = cx + Math.cos(endAngle) * radius;
  const y1 = cy + Math.sin(endAngle) * radius;
  const large = sweep > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x0} ${y0} A ${radius} ${radius} 0 ${large} 1 ${x1} ${y1} Z`;
}

function markLetter(index: number): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (index < alphabet.length) return alphabet[index]!;
  return String(index + 1);
}

export function placeLtiClusterWheel(input: {
  clusters: readonly LtiActivityCluster[];
  learners: readonly LtiActivityLearnerRow[];
  map?: { cx?: number; cy?: number; radius?: number };
}): LtiClusterWheelLayout {
  const cx = input.map?.cx ?? 180;
  const cy = input.map?.cy ?? 180;
  const radius = input.map?.radius ?? 160;
  const n = input.clusters.length;
  const start = -Math.PI / 2;
  const sweep = n > 0 ? (Math.PI * 2) / n : Math.PI * 2;
  const sections: LtiClusterWheelSection[] = input.clusters.map((cluster, index) => {
    const startAngle = start + index * sweep;
    const endAngle = start + (index + 1) * sweep;
    return {
      clusterId: cluster.id,
      label: cluster.strategyName,
      sampleCount: cluster.sampleCount,
      startAngle,
      endAngle,
      midAngle: startAngle + sweep / 2,
      path: pieSlicePath(cx, cy, radius, startAngle, endAngle),
      index,
    };
  });
  const scored = input.learners
    .map((row) => row.latestDistance)
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0);
  const maxDistance = scored.length ? Math.max(...scored) : 0;
  const inner = radius * 0.12;
  const outer = radius * 0.86;
  const marks: LtiClusterWheelMark[] = input.learners.flatMap((learner) => {
    const section = learner.nearestClusterId
      ? sections.find((row) => row.clusterId === learner.nearestClusterId) ?? null
      : null;
    if (!section) return [];
    const t = normalizeUnsysRadius(learner.latestDistance, maxDistance);
    const r = inner + t * (outer - inner);
    const jitter = (unitHash(learner.identity) - 0.5) * sweep * 0.55;
    const angle = section.midAngle + jitter;
    return [
      {
        identity: learner.identity,
        label: learner.displayName,
        letter: "",
        clusterId: section.clusterId,
        clusterName: section.label,
        distance: learner.latestDistance,
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        radius: r,
        angle,
      },
    ];
  });
  marks.forEach((mark, index) => {
    mark.letter = markLetter(index);
  });
  return { cx, cy, radius, inner, outer, sections, marks, maxDistance };
}
