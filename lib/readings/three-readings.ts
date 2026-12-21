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

export type ClassTypeCount = {
  id: string;
  label: string;
  count: number;
};

export type ClassFamilySummary = {
  id: string;
  label: string;
  types: ClassTypeCount[];
  storedCount: number;
  uncertainCount: number;
};

export type ClassReferenceSummary = {
  sessionCount: number;
  storedDistanceCount: number;
  readyCount: number;
  uncertainCount: number;
  emptyCount: number;
  medianDistance: number | null;
  professorCount: number;
  generatedCount: number;
  treeStoredCount: number;
  medianTreeDistance: number | null;
  medianTreeExcess: number | null;
  medianTreeSteps: number | null;
};

export type ThreeReadingsClassView = {
  reference: ClassReferenceSummary;
  workDevelops: ClassFamilySummary[];
  aiUse: ClassFamilySummary[];
};

export const V3_PROOF_OF_WORK_EMBEDDINGS_ENGINE = "v3 proof-of-work embeddings";

export type ThreeReadingsModel = {
  title: string;
  subtitle: string | null;
  previewHref: string | null;
  people: ThreeReadingsPerson[];
  selectedId: string | null;
  simulated: boolean;
  engineName: typeof V3_PROOF_OF_WORK_EMBEDDINGS_ENGINE;
  classView: ThreeReadingsClassView;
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

export const TAXONOMY_TYPE_ORDER: Record<string, readonly string[]> = {
  solo: ["prestructural", "unistructural", "multistructural", "relational", "extended_abstract"],
  bloom: ["remember", "understand", "apply", "analyse", "evaluate", "create"],
  dok: ["recall", "skills_and_concepts", "strategic_thinking", "extended_thinking"],
  dreyfus: ["novice", "advanced_beginner", "competent", "proficient", "expert"],
  content: ["none", "recall", "operate", "outsource"],
  agency: ["none", "pre", "mid", "post"],
  critique: ["none", "skim", "verify", "reconstruct"],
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
  skills_and_concepts: "Concepts",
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

export function taxonomyTypeLabel(id: string): string {
  return humanize(id);
}

export function orderedFamilyTypeCounts(family: ClassFamilySummary): ClassTypeCount[] {
  const byId = new Map(family.types.map((row) => [row.id, row]));
  const order = TAXONOMY_TYPE_ORDER[family.id];
  if (!order) {
    return family.types.slice();
  }
  const rows: ClassTypeCount[] = order.map((id) => {
    const existing = byId.get(id);
    return existing ?? { id, label: humanize(id), count: 0 };
  });
  for (const row of family.types) {
    if (!order.includes(row.id)) rows.push(row);
  }
  return rows;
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

const NO_AI_TYPE: TaxonomyTypeView = {
  id: "none",
  label: TYPE_LABELS.none,
  score: 1,
  confidence: 1,
  uncertain: false,
};

function hasNoAiHelper(families: readonly TaxonomyFamilyView[]): boolean {
  const critique = families.find((row) => row.id === "critique");
  return critique?.nearest?.id === "none";
}

/** Critique "No AI helper" wins over leftover content/agency argmax (recall / mid). */
export function coerceNoAiUse(families: TaxonomyFamilyView[]): TaxonomyFamilyView[] {
  if (!hasNoAiHelper(families)) return families;
  return families.map((family) => {
    if (family.id === "critique") {
      return { ...family, uncertain: false, nearest: family.nearest ? { ...family.nearest, uncertain: false } : NO_AI_TYPE };
    }
    return {
      ...family,
      nearest: { ...NO_AI_TYPE },
      types: family.types.some((row) => row.id === "none")
        ? family.types.map((row) =>
            row.id === "none" ? { ...row, uncertain: false, score: row.score ?? 1 } : row,
          )
        : [{ ...NO_AI_TYPE }, ...family.types],
      uncertain: false,
    };
  });
}

export type JsonProductReadings = {
  reference: {
    name: "Reference";
    value: number | null;
    status: DistanceReading["status"];
    source: DistanceReading["source"];
    reference_id: string | null;
    reference_source: string | null;
    references: DistanceReading["references"];
    average: DistanceReading["average"];
    uncertainty_tree: DistanceReading["uncertaintyTree"];
  };
  skills: {
    name: "Skills";
    families: TaxonomyFamilyView[];
  };
  ai_use: {
    name: "AI use";
    families: TaxonomyFamilyView[];
  };
};

export function jsonProductReadings(person: ThreeReadingsPerson): JsonProductReadings {
  return {
    reference: {
      name: "Reference",
      value: person.distance.value,
      status: person.distance.status,
      source: person.distance.source,
      reference_id: person.distance.referenceId,
      reference_source: person.distance.referenceSource,
      references: person.distance.references,
      average: person.distance.average,
      uncertainty_tree: person.distance.uncertaintyTree,
    },
    skills: {
      name: "Skills",
      families: person.workDevelops,
    },
    ai_use: {
      name: "AI use",
      families: person.aiUse,
    },
  };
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
    aiUse: coerceNoAiUse(fillFamilies(ai, DEFAULT_AI)),
  };
}

function median(values: number[]): number | null {
  const sorted = values.filter((value) => Number.isFinite(value)).slice().sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? null;
  const high = sorted[mid];
  const low = sorted[mid - 1];
  if (high == null || low == null) return null;
  return (low + high) / 2;
}

function summarizeFamilies(
  people: ThreeReadingsPerson[],
  key: "workDevelops" | "aiUse",
  defaults: readonly string[],
): ClassFamilySummary[] {
  const ids = [...defaults];
  for (const person of people) {
    for (const family of person[key]) {
      if (!ids.includes(family.id)) ids.push(family.id);
    }
  }
  return ids.map((id) => {
    const counts = new Map<string, ClassTypeCount>();
    let storedCount = 0;
    let uncertainCount = 0;
    let label = humanize(id);
    for (const person of people) {
      const family = person[key].find((row) => row.id === id);
      if (!family) continue;
      label = family.label;
      if (!family.nearest) {
        uncertainCount += 1;
        continue;
      }
      storedCount += 1;
      if (family.uncertain) {
        uncertainCount += 1;
        continue;
      }
      const existing = counts.get(family.nearest.id);
      if (existing) existing.count += 1;
      else {
        counts.set(family.nearest.id, {
          id: family.nearest.id,
          label: family.nearest.label,
          count: 1,
        });
      }
    }
    return {
      id,
      label,
      types: [...counts.values()].sort(
        (a, b) => b.count - a.count || a.label.localeCompare(b.label) || a.id.localeCompare(b.id),
      ),
      storedCount,
      uncertainCount,
    };
  });
}

export function presentClassView(people: ThreeReadingsPerson[]): ThreeReadingsClassView {
  const distances = people.map((row) => row.distance);
  const stored = distances.filter((row) => row.value != null);
  const trees = distances
    .map((row) => row.uncertaintyTree)
    .filter((row): row is NonNullable<typeof row> => Boolean(row));
  return {
    reference: {
      sessionCount: people.length,
      storedDistanceCount: stored.length,
      readyCount: distances.filter((row) => row.status === "ready").length,
      uncertainCount: distances.filter((row) => row.status === "uncertain").length,
      emptyCount: distances.filter((row) => row.status === "empty").length,
      medianDistance: median(stored.map((row) => row.value as number)),
      professorCount: distances.filter((row) => row.source === "professor").length,
      generatedCount: distances.filter((row) =>
        row.references.some((item) => item.referenceSource === "generated"),
      ).length,
      treeStoredCount: trees.length,
      medianTreeDistance: median(trees.map((row) => row.distance)),
      medianTreeExcess: median(
        trees.map((row) => row.excess).filter((value): value is number => value != null),
      ),
      medianTreeSteps: median(
        trees.map((row) => row.steps).filter((value): value is number => value != null),
      ),
    },
    workDevelops: summarizeFamilies(people, "workDevelops", DEFAULT_WORK),
    aiUse: summarizeFamilies(people, "aiUse", DEFAULT_AI),
  };
}

function withClassView(
  model: Omit<ThreeReadingsModel, "engineName" | "classView">,
): ThreeReadingsModel {
  return {
    ...model,
    engineName: V3_PROOF_OF_WORK_EMBEDDINGS_ENGINE,
    classView: presentClassView(model.people),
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
  return withClassView({
    title: name && !/rookmere/i.test(name) ? name : "Three readings",
    subtitle: null,
    previewHref: null,
    people,
    selectedId: selected,
    simulated: details.samples.some((sample) => sample.origin === "simulated"),
  });
}

export function presentThreeReadingsFromLti(
  model: LtiActivityResultsModel,
  selectedId?: string | null,
): ThreeReadingsModel {
  const people = model.learners.map((learner) =>
    presentPersonReadings({
      id: learner.identity,
      displayName: learner.displayName,
      origin: learner.origin === "simulated" ? "simulated" : "human",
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
  return withClassView({
    title: String(model.protocolName || "").trim() || "Three readings",
    subtitle: null,
    previewHref: model.previewHref || null,
    people,
    selectedId: selected,
    simulated: model.learners.some((row) => row.origin === "simulated"),
  });
}

export function classDistanceStatusCopy(summary: ClassReferenceSummary): string {
  if (summary.storedDistanceCount === 0) {
    return "No stored distance to the reference embeddings yet.";
  }
  if (summary.readyCount === 0 && summary.uncertainCount > 0) {
    return "Distance is stored against a generated reference embedding until a professor reference embedding replaces it.";
  }
  if (summary.professorCount > 0) {
    return "Stored distance to the reference embeddings.";
  }
  return "Stored distance to the average of the reference embeddings.";
}

export function classUncertaintyTreeStatusCopy(summary: ClassReferenceSummary): string {
  if (summary.treeStoredCount === 0) return "No stored Uncertainty reduction yet.";
  return "Stored Uncertainty reduction compared with the expected path.";
}

export function distanceStatusCopy(reading: DistanceReading): string {
  if (reading.status === "empty") {
    return "No stored distance to the reference embeddings yet.";
  }
  if (reading.status === "uncertain") {
    return "Distance is stored against a generated reference embedding until a professor reference embedding replaces it.";
  }
  if (reading.source === "professor") {
    return "Stored distance to the reference embeddings.";
  }
  return "Stored distance to the average of the reference embeddings.";
}

export function uncertaintyTreeStatusCopy(reading: DistanceReading): string {
  if (!reading.uncertaintyTree) return "No stored Uncertainty reduction yet.";
  return "Stored Uncertainty reduction compared with the expected path.";
}

export function taxonomyStatusCopy(family: TaxonomyFamilyView): string {
  if (!family.nearest) return "Not yet";
  if (family.uncertain) return `${family.nearest.label} (uncertain)`;
  return family.nearest.label;
}

export { formatStoredDistance };
