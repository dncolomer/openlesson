import { isLtiParticipantIdentity, ltiSubjectFromIdentity } from "@/lib/lti/identity";
import type {
  LtiActivityCohort,
  LtiLearnerSession,
  LtiLearnerTimelinePoint,
} from "@/lib/lti/activity-cohort";
import type { StoredServiceDistanceResult } from "@/lib/readings/service-distance";
import type { StoredTaxonomyReading } from "@/lib/readings/stored-taxonomies";
import type { ThreeReadingsPerson } from "@/lib/readings/three-readings";
import type {
  MentalModelMaturityReading,
  ReferenceProximityReading,
  SkillsInput,
  SkillsModelReading,
} from "@/lib/readings/v4-axes";
import type { HostedResultsActivityOption } from "@/lib/lti/hosted-results-activities";
import type { HostedResultsDoor } from "@/lib/lti/session";

export type LtiActivityCluster = {
  id: string;
  strategyName: string;
  sampleCount: number;
};

export type LtiActivityObservation = {
  id: string;
  identity: string;
  createdAt: string;
  unsysDistance: number | null;
  nearestClusterId: string | null;
};

export type LtiActivitySessionRow = {
  id: string;
  identity: string;
  organizationId: string | null;
  createdAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
};

export type LtiActivityLearnerRow = {
  identity: string;
  lmsUserId: string;
  displayName: string;
  sessionCount: number;
  latestDistance: number | null;
  averageDistance: number | null;
  nearestClusterId: string | null;
  nearestClusterName: string | null;
  lastActivityAt: string | null;
  origin?: "human" | "simulated";
  deliveryNote?: string | null;
  /** Stored copy of POST /v1/problems/{id}/distance. Never computed in the app. */
  distanceResult?: StoredServiceDistanceResult | null;
  taxonomies?: StoredTaxonomyReading[] | null;
  aiUseTaxonomies?: StoredTaxonomyReading[] | null;
  mentalModelMaturity?: MentalModelMaturityReading | null;
  skillsInput?: SkillsInput | null;
  referenceProximity?: ReferenceProximityReading | null;
  skillsModel?: SkillsModelReading | null;
};

export type LtiActivityHistogramBin = {
  start: number;
  end: number;
  count: number;
  label: string;
};

export type LtiCommandReviewRow = {
  seq: number;
  invocation_id: string;
  participant_id: string;
  actor_label: string;
  command: string;
  command_label: string;
  status: string;
  server_time: string;
  duration_ms: number;
  inputs: { id: string; label: string; unit?: string; value: unknown }[];
  output: unknown;
};

export type LtiActivityResultsModel = {
  protocolName: string;
  previewHref: string;
  /** Public protocol token. Demo tokens may overlay labelled simulated class readings. */
  publicToken?: string | null;
  activityId?: string | null;
  canEdit?: boolean;
  resultsBasePath?: string;
  door?: HostedResultsDoor;
  /** Hosted (signed) org activities the reviewer may open. Empty for LTI. */
  orgActivities?: HostedResultsActivityOption[];
  learners: LtiActivityLearnerRow[];
  clusters: LtiActivityCluster[];
  histogram: LtiActivityHistogramBin[];
  cohort: LtiActivityCohort;
  learnerSessions: Record<string, LtiLearnerSession[]>;
  learnerTimelines: Record<string, LtiLearnerTimelinePoint[]>;
  commandInvocations?: LtiCommandReviewRow[];
  commandCohort?: { participant_id: string; runs: number; last_command: string; last_time: string }[];
  problemVersions?: number[];
  selectedVersion?: number | "all";
  latestVersion?: number | null;
};

export type LtiActivityPersonRun = {
  runId: string | null;
  embeddingId: string;
  createdAt: string;
  origin: "human" | "simulated";
  person: ThreeReadingsPerson;
};

export type LtiActivityPersonLink = {
  id: string;
  displayName: string;
};

export type LtiActivityPersonResultsModel = {
  protocolName: string;
  previewHref: string;
  publicToken: string;
  resultsBasePath: string;
  door: HostedResultsDoor;
  orgActivities?: HostedResultsActivityOption[];
  externalUserId: string;
  identity: string;
  displayName: string;
  people: LtiActivityPersonLink[];
  runs: LtiActivityPersonRun[];
  skillsModel?: SkillsModelReading | null;
  problemVersions?: number[];
  selectedVersion?: number | "all";
  latestVersion?: number | null;
};

export function emptyLtiActivityCohort(): LtiActivityCohort {
  return {
    learnerCount: 0,
    dataState: "empty",
    classDrift: null,
    classDriftSource: null,
    details: null,
  };
}

export function ltiIdentityMatchesIssuer(identity: string, issuer: string): boolean {
  const id = String(identity || "").trim();
  const iss = String(issuer || "").trim();
  if (!id || !iss || !isLtiParticipantIdentity(id)) return false;
  return Boolean(ltiSubjectFromIdentity(id, iss));
}

export function learnerDisplayLabel(input: {
  identity: string;
  issuer: string;
  rosterName?: string | null;
  rosterEmail?: string | null;
}): string {
  const name = String(input.rosterName || "").trim();
  if (name) return name;
  const email = String(input.rosterEmail || "").trim();
  if (email) return email;
  const sub = ltiSubjectFromIdentity(input.identity, input.issuer);
  return sub || String(input.identity || "").trim() || "LMS user";
}

export function isOrgScopedLtiLearner(input: {
  identity: string;
  issuer: string;
  organizationId: string;
  sessionOrganizationId?: string | null;
  instructorIdentities?: ReadonlySet<string> | readonly string[];
}): boolean {
  const identity = String(input.identity || "").trim();
  const org = String(input.organizationId || "").trim();
  if (!identity || !org) return false;
  if (!ltiIdentityMatchesIssuer(identity, input.issuer)) return false;
  const sessionOrg = String(input.sessionOrganizationId || "").trim();
  if (sessionOrg && sessionOrg !== org) return false;
  const instructors = input.instructorIdentities
    ? input.instructorIdentities instanceof Set
      ? input.instructorIdentities
      : new Set([...input.instructorIdentities].map((value) => String(value || "").trim()).filter(Boolean))
    : new Set<string>();
  if (instructors.has(identity)) return false;
  return true;
}

export function nearestClusterIdFromDistances(
  distances: readonly { cluster_id?: string | null; l2?: number | null; nearest?: boolean }[],
): string | null {
  const ranked = distances
    .map((row) => ({
      id: String(row.cluster_id || "").trim(),
      l2: typeof row.l2 === "number" && Number.isFinite(row.l2) ? row.l2 : Number.POSITIVE_INFINITY,
      nearest: row.nearest === true,
    }))
    .filter((row) => row.id);
  ranked.sort((a, b) => a.l2 - b.l2 || a.id.localeCompare(b.id));
  return ranked.find((row) => row.nearest)?.id || ranked[0]?.id || null;
}

export function normalizeUnsysRadius(distance: number | null, maxDistance: number): number {
  if (distance == null || !Number.isFinite(distance)) return 0.5;
  if (!(maxDistance > 1e-9)) return 0;
  return Math.min(1, Math.max(0, distance / maxDistance));
}

export function meanFinite(values: readonly (number | null | undefined)[]): number | null {
  const scored = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));
  if (!scored.length) return null;
  return scored.reduce((sum, value) => sum + value, 0) / scored.length;
}

function laterIso(a: string | null | undefined, b: string | null | undefined): string | null {
  const left = String(a || "").trim();
  const right = String(b || "").trim();
  if (!left) return right || null;
  if (!right) return left;
  return Date.parse(left) >= Date.parse(right) ? left : right;
}

export function distanceHistogram(
  values: readonly (number | null | undefined)[],
  binCount = 8,
): LtiActivityHistogramBin[] {
  const scored = values
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0)
    .sort((a, b) => a - b);
  if (!scored.length) return [];
  const count = Math.max(1, Math.min(binCount, scored.length === 1 ? 1 : binCount));
  const min = 0;
  const max = Math.max(scored[scored.length - 1]!, min);
  const span = max - min || 1;
  const bins: LtiActivityHistogramBin[] = [];
  for (let i = 0; i < count; i += 1) {
    const start = min + (span * i) / count;
    const end = i === count - 1 ? max : min + (span * (i + 1)) / count;
    bins.push({
      start,
      end,
      count: 0,
      label: `${start.toFixed(2)}–${end.toFixed(2)}`,
    });
  }
  for (const value of scored) {
    let index = count === 1 ? 0 : Math.floor(((value - min) / span) * count);
    if (index >= count) index = count - 1;
    if (index < 0) index = 0;
    bins[index]!.count += 1;
  }
  return bins;
}

export function presentLtiActivityLearners(input: {
  issuer: string;
  organizationId: string;
  identities: readonly string[];
  sessions: readonly LtiActivitySessionRow[];
  observations: readonly LtiActivityObservation[];
  clusters: readonly LtiActivityCluster[];
  instructorIdentities?: readonly string[];
  rosterNames?: Record<string, string>;
  rosterEmails?: Record<string, string>;
}): LtiActivityLearnerRow[] {
  const instructors = new Set(
    (input.instructorIdentities || []).map((value) => String(value || "").trim()).filter(Boolean),
  );
  const clusterName = new Map(input.clusters.map((cluster) => [cluster.id, cluster.strategyName]));
  const identities = new Set<string>();
  for (const identity of input.identities) {
    if (
      isOrgScopedLtiLearner({
        identity,
        issuer: input.issuer,
        organizationId: input.organizationId,
        instructorIdentities: instructors,
      })
    ) {
      identities.add(String(identity).trim());
    }
  }
  for (const session of input.sessions) {
    if (
      isOrgScopedLtiLearner({
        identity: session.identity,
        issuer: input.issuer,
        organizationId: input.organizationId,
        sessionOrganizationId: session.organizationId,
        instructorIdentities: instructors,
      })
    ) {
      identities.add(String(session.identity).trim());
    }
  }
  for (const observation of input.observations) {
    if (
      isOrgScopedLtiLearner({
        identity: observation.identity,
        issuer: input.issuer,
        organizationId: input.organizationId,
        instructorIdentities: instructors,
      })
    ) {
      identities.add(String(observation.identity).trim());
    }
  }

  const rows: LtiActivityLearnerRow[] = [];
  for (const identity of identities) {
    const sessions = input.sessions.filter((row) => String(row.identity).trim() === identity);
    const observations = input.observations
      .filter((row) => String(row.identity).trim() === identity)
      .slice()
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id));
    const latest = observations[observations.length - 1] ?? null;
    const nearestClusterId = latest?.nearestClusterId || null;
    let lastActivityAt: string | null = latest?.createdAt ?? null;
    for (const session of sessions) {
      lastActivityAt = laterIso(lastActivityAt, session.endedAt);
      lastActivityAt = laterIso(lastActivityAt, session.startedAt);
      lastActivityAt = laterIso(lastActivityAt, session.createdAt);
    }
    rows.push({
      identity,
      lmsUserId: ltiSubjectFromIdentity(identity, input.issuer) || identity,
      displayName: learnerDisplayLabel({
        identity,
        issuer: input.issuer,
        rosterName: input.rosterNames?.[identity],
        rosterEmail: input.rosterEmails?.[identity],
      }),
      sessionCount: sessions.length,
      latestDistance: latest?.unsysDistance ?? null,
      averageDistance: meanFinite(observations.map((row) => row.unsysDistance)),
      nearestClusterId,
      nearestClusterName: nearestClusterId ? clusterName.get(nearestClusterId) ?? null : null,
      lastActivityAt,
      origin: "human",
    });
  }
  rows.sort((a, b) => a.displayName.localeCompare(b.displayName) || a.lmsUserId.localeCompare(b.lmsUserId));
  return rows;
}
