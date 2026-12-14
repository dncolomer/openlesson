/**
 * Class-level summaries for the LTI instructor results view.
 * Distances only — no embeddings leave this module.
 */

import {
  CLASS_DRIFT_WEEK_COUNT,
  type ClassDriftSeries,
  type ClassDriftStudentSeries,
} from "@/lib/demo/class-drift";
import { presentVisualRegionDetails } from "@/lib/demo/public-region-visual";
import {
  isRookmereOrganizationId,
  isRookmerePi201DemoToken,
} from "@/lib/demo/rookmere-brand";
import { l2Distance } from "@/lib/knowledge-config/math";
import {
  isOrgScopedLtiLearner,
  type LtiActivityLearnerRow,
  type LtiActivityObservation,
  type LtiActivitySessionRow,
} from "@/lib/lti/activity-results";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";

export const LTI_COHORT_MIN_LEARNERS = 3;
export const LTI_COHORT_MIN_PERIODS = 2;

export type LtiCohortDataState = "ready" | "low" | "empty";
export type LtiClassDriftSource = "observed" | "demo-illustration";

export type LtiTeacherTabId =
  | "overview"
  | "learners"
  | "drift"
  | "approaches"
  | "ai_use"
  | "paths"
  | "map";

export const LTI_TEACHER_TABS: ReadonlyArray<{ id: LtiTeacherTabId; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "learners", label: "Learners" },
  { id: "drift", label: "Class drift" },
  { id: "approaches", label: "Approaches" },
  { id: "ai_use", label: "AI use" },
  { id: "paths", label: "Learner paths" },
  { id: "map", label: "Class map" },
];

export type LtiLearnerSession = {
  id: string;
  createdAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
};

export type LtiLearnerTimelinePoint = {
  at: string;
  unsysDistance: number | null;
  nearestClusterId: string | null;
};

export type LtiActivityCohort = {
  learnerCount: number;
  dataState: LtiCohortDataState;
  classDrift: ClassDriftSeries | null;
  classDriftSource: LtiClassDriftSource | null;
  details: KnowledgeRegionDetails | null;
};

export type LtiClassDriftObservation = {
  identity: string;
  createdAt: string;
  unsysDistance: number | null;
  vector?: readonly number[] | null;
};

const MS_PER_DAY = 86_400_000;

function text(value: unknown): string {
  return String(value || "").trim();
}

function meanVector(rows: readonly (readonly number[])[]): number[] | null {
  if (!rows.length) return null;
  const dim = rows[0]?.length ?? 0;
  if (dim < 2) return null;
  const acc = new Array(dim).fill(0);
  let count = 0;
  for (const row of rows) {
    if (row.length !== dim) continue;
    for (let i = 0; i < dim; i += 1) acc[i] += row[i] ?? 0;
    count += 1;
  }
  if (!count) return null;
  return acc.map((value) => value / count);
}

function weekIndex(createdAt: string, originMs: number): number {
  const ms = Date.parse(createdAt);
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.floor((ms - originMs) / (7 * MS_PER_DAY)));
}

export function ltiCohortDataState(learnerCount: number, periodCount: number): LtiCohortDataState {
  if (learnerCount <= 0 || periodCount <= 0) return "empty";
  if (learnerCount < LTI_COHORT_MIN_LEARNERS || periodCount < LTI_COHORT_MIN_PERIODS) return "low";
  return "ready";
}

export function ltiCohortLowDataCopy(state: LtiCohortDataState): string {
  if (state === "empty") {
    return "No learner observations yet for this activity. The class overview fills in as people complete sessions.";
  }
  return "Too few learners to chart class drift. With one or two people, distances over time still appear on each learner's path.";
}

export function shouldAttachRookmereClassIllustration(input: {
  organizationId?: string | null;
  flowToken?: string | null;
  learnerCount: number;
}): boolean {
  if (input.learnerCount >= LTI_COHORT_MIN_LEARNERS) return false;
  return (
    isRookmereOrganizationId(input.organizationId) || isRookmerePi201DemoToken(input.flowToken)
  );
}

export function classDriftSeriesFromObservations(input: {
  learners: readonly Pick<LtiActivityLearnerRow, "identity" | "displayName">[];
  observations: readonly LtiClassDriftObservation[];
}): { series: ClassDriftSeries | null; dataState: LtiCohortDataState; periodCount: number } {
  const byIdentity = new Map<string, LtiClassDriftObservation[]>();
  for (const row of input.observations) {
    const identity = text(row.identity);
    const createdAt = text(row.createdAt);
    if (!identity || !createdAt || !Number.isFinite(Date.parse(createdAt))) continue;
    const list = byIdentity.get(identity) ?? [];
    list.push(row);
    byIdentity.set(identity, list);
  }

  const learners = input.learners.filter((row) => byIdentity.has(row.identity));
  const timestamps: number[] = [];
  for (const rows of byIdentity.values()) {
    for (const row of rows) {
      const ms = Date.parse(row.createdAt);
      if (Number.isFinite(ms)) timestamps.push(ms);
    }
  }
  timestamps.sort((a, b) => a - b);
  const originMs = timestamps[0] ?? 0;
  const lastMs = timestamps[timestamps.length - 1] ?? originMs;
  const spanWeeks = originMs ? Math.floor((lastMs - originMs) / (7 * MS_PER_DAY)) + 1 : 0;
  const weekCount = Math.min(CLASS_DRIFT_WEEK_COUNT, Math.max(spanWeeks, 1));
  const dataState = ltiCohortDataState(learners.length, weekCount);

  if (dataState !== "ready") {
    return { series: null, dataState, periodCount: weekCount };
  }

  const filledByLearner: Array<Array<LtiClassDriftObservation | null>> = [];
  const studentMeta: Array<{ id: string; label: string }> = [];
  for (const learner of learners) {
    const rows = [...(byIdentity.get(learner.identity) ?? [])].sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.identity.localeCompare(b.identity),
    );
    const lastByWeek: Array<LtiClassDriftObservation | null> = Array.from(
      { length: weekCount },
      () => null,
    );
    for (const row of rows) {
      const index = Math.min(weekCount - 1, weekIndex(row.createdAt, originMs));
      lastByWeek[index] = row;
    }
    let carry: LtiClassDriftObservation | null = null;
    const filled: Array<LtiClassDriftObservation | null> = [];
    for (let week = 0; week < weekCount; week += 1) {
      if (lastByWeek[week]) carry = lastByWeek[week];
      filled.push(carry);
    }
    filledByLearner.push(filled);
    studentMeta.push({
      id: learner.identity,
      label: learner.displayName || learner.identity,
    });
  }

  const distances: number[][] = studentMeta.map(() => Array.from({ length: weekCount }, () => 0));
  for (let week = 0; week < weekCount; week += 1) {
    const filledRows = filledByLearner.map((row) => row[week] ?? null);
    const vectors: number[][] = [];
    const unsys: number[] = [];
    for (const row of filledRows) {
      if (row?.vector && row.vector.length > 1) vectors.push([...row.vector]);
      if (typeof row?.unsysDistance === "number" && Number.isFinite(row.unsysDistance)) {
        unsys.push(row.unsysDistance);
      }
    }
    const centroid = meanVector(vectors);
    const meanUnsys = unsys.length
      ? unsys.reduce((sum, value) => sum + value, 0) / unsys.length
      : 0;
    filledRows.forEach((row, studentIndex) => {
      if (!row) {
        distances[studentIndex]![week] = 0;
        return;
      }
      if (centroid && row.vector && row.vector.length === centroid.length) {
        const d = l2Distance([...row.vector], centroid);
        distances[studentIndex]![week] = Number.isFinite(d) ? d : 0;
        return;
      }
      const value =
        typeof row.unsysDistance === "number" && Number.isFinite(row.unsysDistance)
          ? Math.abs(row.unsysDistance - meanUnsys)
          : 0;
      distances[studentIndex]![week] = value;
    });
  }

  const seriesStudents: ClassDriftStudentSeries[] = studentMeta.map((row, index) => ({
    id: row.id,
    label: row.label,
    distances: distances[index]!.map((value) => Number(value.toFixed(4))),
  }));

  return {
    series: {
      weekCount,
      students: seriesStudents,
      midterm: null,
    },
    dataState,
    periodCount: weekCount,
  };
}

export function presentLtiTeacherRegionDetails(input: {
  details: KnowledgeRegionDetails;
  regionPath: string;
  issuer: string;
  organizationId: string;
  instructorIdentities: readonly string[];
  learners: readonly LtiActivityLearnerRow[];
  classDrift: ClassDriftSeries | null;
}): KnowledgeRegionDetails {
  const allowed = new Set(input.learners.map((row) => row.identity));
  const displayByIdentity = new Map(input.learners.map((row) => [row.identity, row.displayName]));
  const labelByIdentity = new Map<string, string>();
  const usedLabels = new Map<string, number>();
  function labelForIdentity(identity: string): string {
    const cached = labelByIdentity.get(identity);
    if (cached) return cached;
    const base = displayByIdentity.get(identity) || identity;
    const seen = usedLabels.get(base) ?? 0;
    usedLabels.set(base, seen + 1);
    const label = seen === 0 ? base : `${base} (${seen + 1})`;
    labelByIdentity.set(identity, label);
    return label;
  }

  const filtered: KnowledgeRegionDetails = {
    ...input.details,
    samples: input.details.samples.filter((sample) => {
      if (sample.pointKind === "simulated" || sample.pointKind === "ai_use") return true;
      const identity = text(sample.identity);
      if (!allowed.has(identity)) return false;
      return isOrgScopedLtiLearner({
        identity,
        issuer: input.issuer,
        organizationId: input.organizationId,
        instructorIdentities: input.instructorIdentities,
      });
    }),
    embeddings: input.details.embeddings.filter((row) => {
      const sample = input.details.samples.find((item) => item.id === row.id);
      if (!sample) return false;
      if (sample.pointKind === "simulated" || sample.pointKind === "ai_use") return true;
      return allowed.has(text(sample.identity));
    }),
  };

  return presentVisualRegionDetails(filtered, {
    regionPath: input.regionPath,
    classDrift: input.classDrift ?? undefined,
    mapIdentity: (sample) => {
      if (sample.pointKind === "simulated" || sample.pointKind === "ai_use") {
        return sample.identity;
      }
      return labelForIdentity(text(sample.identity));
    },
  });
}

export function groupLtiLearnerSessions(
  sessions: readonly LtiActivitySessionRow[],
  identities: readonly string[],
): Record<string, LtiLearnerSession[]> {
  const allow = new Set(identities);
  const out: Record<string, LtiLearnerSession[]> = {};
  for (const session of sessions) {
    const identity = text(session.identity);
    if (!allow.has(identity)) continue;
    const list = out[identity] ?? [];
    list.push({
      id: session.id,
      createdAt: session.createdAt,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
    });
    out[identity] = list;
  }
  for (const identity of Object.keys(out)) {
    out[identity]!.sort((a, b) => {
      const aMs = Date.parse(String(a.startedAt || a.createdAt || "")) || 0;
      const bMs = Date.parse(String(b.startedAt || b.createdAt || "")) || 0;
      return aMs - bMs || a.id.localeCompare(b.id);
    });
  }
  return out;
}

export function groupLtiLearnerTimelines(
  observations: readonly LtiActivityObservation[],
  identities: readonly string[],
): Record<string, LtiLearnerTimelinePoint[]> {
  const allow = new Set(identities);
  const out: Record<string, LtiLearnerTimelinePoint[]> = {};
  for (const row of observations) {
    const identity = text(row.identity);
    if (!allow.has(identity)) continue;
    const list = out[identity] ?? [];
    list.push({
      at: row.createdAt,
      unsysDistance: row.unsysDistance,
      nearestClusterId: row.nearestClusterId,
    });
    out[identity] = list;
  }
  for (const identity of Object.keys(out)) {
    out[identity]!.sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.at.localeCompare(b.at));
  }
  return out;
}

export function parseLtiTeacherTab(value: unknown, allowed: readonly LtiTeacherTabId[]): LtiTeacherTabId {
  const raw = String(value || "")
    .trim()
    .toLowerCase()
    .replace("-", "_");
  if (allowed.includes(raw as LtiTeacherTabId)) return raw as LtiTeacherTabId;
  return allowed[0] ?? "learners";
}

export function initialTeacherTab(input: {
  initialTab?: unknown;
  externalUserId?: string | null;
  allowed: readonly LtiTeacherTabId[];
}): LtiTeacherTabId {
  if (String(input.externalUserId || "").trim()) return "paths";
  return parseLtiTeacherTab(input.initialTab, input.allowed);
}
