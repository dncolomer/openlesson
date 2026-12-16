/**
 * One product view: three readings from stored service fields.
 * Distance comes only from POST /v1/problems/{id}/distance copies.
 */

import {
  formatStoredDistance,
  productDistanceReading,
  storedServiceDistanceFromUnknown,
  type DistanceReading,
  type StoredServiceDistanceResult,
} from "@/lib/readings/service-distance";
import {
  storedTaxonomiesFromUnknown,
  type StoredTaxonomyReading,
  type StoredTypeReading,
} from "@/lib/readings/stored-taxonomies";
import type { LtiActivityResultsModel } from "@/lib/lti/activity-results";
import type {
  KnowledgeRegionDetails,
  KnowledgeRegionDetailsSample,
} from "@/lib/regions/knowledge-region-details";

export type { StoredTaxonomyReading, StoredTypeReading };

export type TaxonomyTypeView = {
  id: string;
  label: string;
  score: number | null;
  confidence: number | null;
  uncertain: boolean;
};

export type TaxonomyFamilyView = {
  id: string;
  label: string;
  nearest: TaxonomyTypeView | null;
  types: TaxonomyTypeView[];
  uncertain: boolean;
};

export type ThreeReadingsPerson = {
  id: string;
  displayName: string;
  origin: "simulated" | "human" | null;
  lastActivityAt: string | null;
  sessionCount: number;
  distance: DistanceReading;
  workDevelops: TaxonomyFamilyView[];
  aiUse: TaxonomyFamilyView[];
};

export type ThreeReadingsModel = {
  title: string;
  subtitle: string | null;
  previewHref: string | null;
  people: ThreeReadingsPerson[];
  selectedId: string | null;
  simulated: boolean;
};

const FAMILY_LABELS: Record<string, string> = {
  solo: "SOLO",
  bloom: "Bloom",
  dok: "Webb DOK",
  webb: "Webb DOK",
  webb_dok: "Webb DOK",
  dreyfus: "Dreyfus",
  content: "How AI was used",
  agency: "When AI entered the work",
  critique: "How the learner treated AI output",
};

const TYPE_LABELS: Record<string, string> = {
  prestructural: "Prestructural",
  unistructural: "Unistructural",
  multistructural: "Multistructural",
  relational: "Relational",
  extended_abstract: "Extended abstract",
  remember: "Remember",
  understand: "Understand",
  apply: "Apply",
  analyse: "Analyse",
  analyze: "Analyse",
  evaluate: "Evaluate",
  create: "Create",
  recall: "Recall helper",
  skills_and_concepts: "Skills and concepts",
  strategic_thinking: "Strategic thinking",
  extended_thinking: "Extended thinking",
  novice: "Novice",
  advanced_beginner: "Advanced beginner",
  competent: "Competent",
  proficient: "Proficient",
  expert: "Expert",
  none: "No AI helper",
  operate: "Operational helper",
  outsource: "Full outsourcing",
  pre: "Before writing",
  mid: "During writing",
  post: "After writing",
  skim: "Skim",
  verify: "Verify",
  reconstruct: "Reconstruct",
};

function humanize(id: string): string {
  if (TYPE_LABELS[id]) return TYPE_LABELS[id];
  if (FAMILY_LABELS[id]) return FAMILY_LABELS[id];
  return id
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function typeView(row: StoredTypeReading): TaxonomyTypeView {
  return {
    id: row.id,
    label: humanize(row.id),
    score: row.score,
    confidence: row.confidence,
    uncertain: row.uncertain || row.score == null,
  };
}

export function presentTaxonomyFamily(row: StoredTaxonomyReading): TaxonomyFamilyView {
  const types = row.types.map(typeView);
  const ranked = types
    .slice()
    .sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) || a.id.localeCompare(b.id),
    );
  const nearest = ranked[0] ?? null;
  const uncertain =
    !types.length || types.every((item) => item.uncertain) || Boolean(nearest?.uncertain);
  return {
    id: row.id,
    label: humanize(row.id),
    nearest,
    types,
    uncertain,
  };
}

export function emptyTaxonomyFamily(id: string): TaxonomyFamilyView {
  return {
    id,
    label: humanize(id),
    nearest: null,
    types: [],
    uncertain: true,
  };
}

const DEFAULT_WORK = ["solo", "bloom", "dok", "dreyfus"] as const;
const DEFAULT_AI = ["content", "agency", "critique"] as const;

function fillFamilies(
  stored: StoredTaxonomyReading[],
  defaults: readonly string[],
): TaxonomyFamilyView[] {
  const byId = new Map(stored.map((row) => [row.id, presentTaxonomyFamily(row)]));
  if (!stored.length) return defaults.map((id) => emptyTaxonomyFamily(id));
  const ordered = defaults.map((id) => byId.get(id) ?? emptyTaxonomyFamily(id));
  for (const row of stored) {
    if (!defaults.includes(row.id) && !ordered.some((item) => item.id === row.id)) {
      ordered.push(presentTaxonomyFamily(row));
    }
  }
  return ordered;
}

export function presentPersonReadings(input: {
  id: string;
  displayName: string;
  origin?: "simulated" | "human" | null;
  lastActivityAt?: string | null;
  sessionCount?: number;
  stored?: unknown;
  distanceResult?: StoredServiceDistanceResult | null;
  taxonomies?: StoredTaxonomyReading[] | null;
  aiUseTaxonomies?: StoredTaxonomyReading[] | null;
}): ThreeReadingsPerson {
  const fromUnknown = storedTaxonomiesFromUnknown(input.stored);
  const distance =
    input.distanceResult ?? storedServiceDistanceFromUnknown(input.stored);
  const work = input.taxonomies?.length ? input.taxonomies : fromUnknown.workDevelops;
  const ai = input.aiUseTaxonomies?.length ? input.aiUseTaxonomies : fromUnknown.aiUse;
  return {
    id: input.id,
    displayName: input.displayName || "Learner",
    origin: input.origin ?? null,
    lastActivityAt: input.lastActivityAt ?? null,
    sessionCount: input.sessionCount ?? 0,
    distance: productDistanceReading(distance),
    workDevelops: fillFamilies(work, DEFAULT_WORK),
    aiUse: fillFamilies(ai, DEFAULT_AI),
  };
}

function isReadingsSample(sample: KnowledgeRegionDetailsSample): boolean {
  if (sample.pointKind === "ai_use") return false;
  return (
    sample.origin === "human" ||
    sample.origin === "simulated" ||
    sample.pointKind === "analysis" ||
    sample.pointKind === "cohort"
  );
}

function identityKey(sample: KnowledgeRegionDetailsSample): string {
  return String(sample.identity || sample.id || "").trim();
}

export function presentThreeReadingsFromRegion(
  details: KnowledgeRegionDetails,
  selectedId?: string | null,
): ThreeReadingsModel {
  const grouped = new Map<string, KnowledgeRegionDetailsSample[]>();
  for (const sample of details.samples) {
    if (!isReadingsSample(sample)) continue;
    const key = identityKey(sample);
    if (!key) continue;
    const list = grouped.get(key) ?? [];
    list.push(sample);
    grouped.set(key, list);
  }
  const people: ThreeReadingsPerson[] = [];
  for (const [key, samples] of grouped) {
    const latest = samples
      .slice()
      .sort((a, b) =>
        String(a.embedding.created_at || "").localeCompare(String(b.embedding.created_at || "")),
      )
      .at(-1);
    if (!latest) continue;
    people.push(
      presentPersonReadings({
        id: key,
        displayName: key,
        origin: latest.origin === "simulated" ? "simulated" : "human",
        lastActivityAt: latest.embedding.created_at ?? null,
        sessionCount: samples.length,
        stored: latest,
        distanceResult: latest.distanceResult ?? null,
        taxonomies: latest.taxonomies ?? null,
        aiUseTaxonomies: latest.aiUseTaxonomies ?? null,
      }),
    );
  }
  people.sort((a, b) => a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id));
  const wanted = String(selectedId || "").trim();
  const selected =
    people.find((row) => row.id === wanted || row.displayName === wanted)?.id ??
    people[0]?.id ??
    null;
  const name = String(details.name || "").trim();
  return {
    title: name && !/rookmere/i.test(name) ? name : "Three readings",
    subtitle: null,
    previewHref: null,
    people,
    selectedId: selected,
    simulated: details.samples.some((sample) => sample.origin === "simulated"),
  };
}

export function presentThreeReadingsFromLti(
  model: LtiActivityResultsModel,
  selectedId?: string | null,
): ThreeReadingsModel {
  const people = model.learners.map((learner) =>
    presentPersonReadings({
      id: learner.identity,
      displayName: learner.displayName,
      origin: "human",
      lastActivityAt: learner.lastActivityAt,
      sessionCount: learner.sessionCount,
      stored: learner,
      distanceResult: learner.distanceResult ?? null,
      taxonomies: learner.taxonomies ?? null,
      aiUseTaxonomies: learner.aiUseTaxonomies ?? null,
    }),
  );
  const wanted = String(selectedId || "").trim();
  const selected =
    people.find(
      (row) =>
        row.id === wanted ||
        row.displayName === wanted ||
        row.id.endsWith(`:${wanted}`),
    )?.id ?? people[0]?.id ?? null;
  return {
    title: String(model.protocolName || "").trim() || "Three readings",
    subtitle: null,
    previewHref: model.previewHref || null,
    people,
    selectedId: selected,
    simulated: false,
  };
}

export function distanceStatusCopy(reading: DistanceReading): string {
  if (reading.status === "empty") {
    return "No stored distance to reference embeddings yet for this session.";
  }
  if (reading.status === "uncertain") {
    return "Distance is stored against a generated reference embedding until a professor reference embedding replaces it.";
  }
  if (reading.source === "professor") {
    return "Stored distance to the professor's reference embedding.";
  }
  return "Stored distance to the average of the reference embeddings.";
}

export function uncertaintyTreeStatusCopy(reading: DistanceReading): string {
  if (!reading.uncertaintyTree) return "No stored uncertainty-tree distance yet for this session.";
  return "Stored distance on the professor's uncertainty tree.";
}

export function taxonomyStatusCopy(family: TaxonomyFamilyView): string {
  if (!family.nearest) return "Not yet";
  if (family.uncertain) return `${family.nearest.label} (uncertain)`;
  return family.nearest.label;
}

export { formatStoredDistance };
