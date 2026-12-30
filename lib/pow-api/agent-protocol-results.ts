/**
 * Partner reads for one activity/protocol: one person's runs, simulated
 * samples, and the external user ids on that flow. Does not go through
 * knowledge regions.
 */

import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { listFlowEmbeddingsForOwner, type StoredFlowEmbedding } from "@/lib/flow-embedding-store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import { knowledgeRegionPointKind } from "@/lib/regions/knowledge-region-figure";
import {
  isSimulatedEmbedding,
  studioEmbeddingOrigin,
} from "@/lib/regions/region-simulation";
import {
  ltiActivityScoreGiven,
  ltiAgsComment,
  ltiUnsysScores,
  unsysDistanceFromEmbeddingRaw,
} from "@/lib/lti/unsys-score";
import {
  externalUserIdFromStoredIdentity,
  signedLaunchParticipantIdentity,
} from "@/lib/signed-launch/person-identity";
import { storedServiceDistanceFromUnknown } from "@/lib/readings/service-distance";
import {
  storedReadingsBySessionEmbeddingId,
  type StoredSessionReading,
} from "@/lib/readings/stored-session-readings";
import { storedTaxonomiesFromUnknown } from "@/lib/readings/stored-taxonomies";
import {
  jsonProductReadings,
  presentPersonReadings,
  type JsonProductReadings,
} from "@/lib/readings/three-readings";
import { resolveSkillsModel } from "@/lib/readings/skills-model";
import type { SkillsInput } from "@/lib/readings/v4-axes";
import { activityRevisionFromStoredRaw } from "@/lib/activity-editor/revision";
import {
  parseProblemVersion,
  parseResultsVersionFilter,
  problemVersionFromStoredRaw,
  type ResultsVersionFilter,
} from "@/lib/problems/session-pin";

export type ProtocolActivityRun = {
  run_id: string | null;
  embedding_id: string;
  activity_id: string;
  public_token: string | null;
  external_user_id: string;
  identity: string;
  origin: "simulated" | "human";
  path_alignment: number | null;
  feedback_text: string;
  created_at: string;
  activity_revision: number;
  problem_version: number | null;
};

function text(value: unknown): string {
  return String(value || "").trim();
}

function sortNewest(rows: readonly StoredFlowEmbedding[]): StoredFlowEmbedding[] {
  return [...rows].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

function presentRun(input: {
  row: StoredFlowEmbedding;
  protocolId: string;
  publicToken: string | null;
  organizationId: string;
  externalUserId: string;
}): ProtocolActivityRun {
  const distance = unsysDistanceFromEmbeddingRaw(input.row.raw);
  const scores = ltiUnsysScores({
    latestRaw: input.row.raw,
    distances: distance != null ? [distance] : [],
  });
  return {
    run_id: input.row.run_id,
    embedding_id: input.row.id,
    activity_id: input.protocolId,
    public_token: input.publicToken,
    external_user_id: input.externalUserId,
    identity: text(input.row.identity),
    origin: isSimulatedEmbedding(input.row) ? "simulated" : "human",
    path_alignment: ltiActivityScoreGiven(scores.latest),
    feedback_text: ltiAgsComment(scores, "signed"),
    created_at: input.row.created_at,
    activity_revision: activityRevisionFromStoredRaw(input.row.raw),
    problem_version: problemVersionFromStoredRaw(input.row.raw),
  };
}

export function filterRunsByProblemVersion(
  runs: ProtocolActivityRun[],
  filter: ResultsVersionFilter,
  latestPublished: number | null,
): ProtocolActivityRun[] {
  if (filter.kind === "all") return runs;
  if (filter.kind === "latest") {
    const latest = latestPublished ?? runs.find((run) => run.problem_version != null)?.problem_version;
    if (latest == null) return runs;
    return runs.filter((run) => run.problem_version === latest);
  }
  return runs.filter((run) => run.problem_version === filter.version);
}

export function readingsForEmbedding(
  row: StoredFlowEmbedding,
  stored: Map<string, StoredSessionReading>,
  extras?: { sessionCount?: number; skillsModel?: JsonProductReadings["skills_model"] },
): JsonProductReadings {
  const fromJobs = stored.get(row.id);
  const taxonomies = storedTaxonomiesFromUnknown(row);
  return jsonProductReadings(
    presentPersonReadings({
      id: row.id,
      displayName: text(row.identity) || "Learner",
      origin: isSimulatedEmbedding(row) ? "simulated" : "human",
      lastActivityAt: row.created_at,
      sessionCount: extras?.sessionCount ?? 1,
      stored: row,
      distanceResult: fromJobs?.distanceResult ?? storedServiceDistanceFromUnknown(row),
      taxonomies: fromJobs?.taxonomies.length ? fromJobs.taxonomies : taxonomies.workDevelops,
      aiUseTaxonomies: fromJobs?.aiUseTaxonomies.length
        ? fromJobs.aiUseTaxonomies
        : taxonomies.aiUse,
      mentalModelMaturity: fromJobs?.mentalModelMaturity ?? null,
      skillsInput: fromJobs?.skillsInput ?? null,
      referenceProximity: fromJobs?.referenceProximity ?? null,
      skillsModel: extras?.skillsModel,
    }),
  );
}

export async function loadOwnedProtocolEmbeddings(input: {
  organizationId: string;
  protocolId: string;
  ownerUserId?: string;
}) {
  const protocol = await getAgentProtocol(
    null,
    input.protocolId,
    input.ownerUserId,
    input.organizationId,
  );
  if (!protocol) return { ok: false as const, status: 404 as const, message: "Activity not found in this organization" };
  const ownerUserId = text(protocol.owner_user_id);
  if (!ownerUserId) {
    return { ok: false as const, status: 404 as const, message: "Activity has no owner" };
  }
  const embeddings = await listFlowEmbeddingsForOwner({
    ownerUserId,
    flowKind: productFlowEmbeddingKind(),
    flowId: protocol.id,
  });
  return {
    ok: true as const,
    protocol,
    embeddings,
  };
}

export function presentProtocolActivityRuns(input: {
  embeddings: readonly StoredFlowEmbedding[];
  protocolId: string;
  publicToken: string | null;
  organizationId: string;
  externalUserId: string;
  version?: unknown;
  latestPublishedVersion?: number | null;
}): ProtocolActivityRun[] {
  const identity = signedLaunchParticipantIdentity(input.organizationId, input.externalUserId);
  const forUser = sortNewest(
    input.embeddings.filter((row) => {
      if (isSimulatedEmbedding(row)) return false;
      const stored = text(row.identity);
      if (stored === identity) return true;
      return (
        externalUserIdFromStoredIdentity(stored, input.organizationId) === input.externalUserId
      );
    }),
  );
  const runs = forUser.map((row) =>
    presentRun({
      row,
      protocolId: input.protocolId,
      publicToken: input.publicToken,
      organizationId: input.organizationId,
      externalUserId: input.externalUserId,
    }),
  );
  return filterRunsByProblemVersion(
    runs,
    parseResultsVersionFilter(input.version),
    parseProblemVersion(input.latestPublishedVersion),
  );
}

export async function listAgentProtocolPeople(input: {
  organizationId: string;
  protocolId: string;
  ownerUserId?: string;
}) {
  const loaded = await loadOwnedProtocolEmbeddings(input);
  if (!loaded.ok) return loaded;
  const seen = new Map<string, { external_user_id: string; identity: string; run_count: number }>();
  for (const row of loaded.embeddings) {
    if (isSimulatedEmbedding(row)) continue;
    const identity = text(row.identity);
    if (!identity) continue;
    const externalUserId = externalUserIdFromStoredIdentity(identity, input.organizationId);
    if (!externalUserId) continue;
    const existing = seen.get(externalUserId);
    if (existing) existing.run_count += 1;
    else {
      seen.set(externalUserId, {
        external_user_id: externalUserId,
        identity,
        run_count: 1,
      });
    }
  }
  return {
    ok: true as const,
    body: {
      activity_id: loaded.protocol.id,
      protocol_id: loaded.protocol.id,
      external_user_ids: [...seen.values()].map((row) => row.external_user_id),
      people: [...seen.values()].sort((a, b) =>
        a.external_user_id.localeCompare(b.external_user_id),
      ),
    },
  };
}

export async function getAgentProtocolPerson(input: {
  organizationId: string;
  protocolId: string;
  externalUserId: string;
  ownerUserId?: string;
  version?: unknown;
}) {
  const loaded = await loadOwnedProtocolEmbeddings(input);
  if (!loaded.ok) return loaded;
  const externalUserId = text(input.externalUserId);
  if (!externalUserId) {
    return { ok: false as const, status: 404 as const, message: "Person not found on this activity" };
  }
  const stored = await storedReadingsBySessionEmbeddingId(loaded.embeddings.map((row) => row.id));
  const listed = presentProtocolActivityRuns({
    embeddings: loaded.embeddings,
    protocolId: loaded.protocol.id,
    publicToken: loaded.protocol.public_token ? String(loaded.protocol.public_token) : null,
    organizationId: input.organizationId,
    externalUserId,
    version: input.version,
    latestPublishedVersion: loaded.protocol.embeddings_problem_version,
  });
  const probabilities: SkillsInput[] = [];
  for (const run of listed) {
    const row = loaded.embeddings.find((item) => item.id === run.embedding_id);
    const skillsInput = row ? stored.get(row.id)?.skillsInput : null;
    if (skillsInput) probabilities.push(skillsInput);
  }
  const skillsModel = await resolveSkillsModel({
    sessionCount: listed.length,
    probabilities,
  });
  const runs = listed.map((run) => {
    const row = loaded.embeddings.find((item) => item.id === run.embedding_id);
    return {
      ...run,
      readings: row
        ? readingsForEmbedding(row, stored, { sessionCount: listed.length, skillsModel })
        : jsonProductReadings(
            presentPersonReadings({
              id: run.embedding_id,
              displayName: run.identity,
              origin: run.origin,
              lastActivityAt: run.created_at,
              sessionCount: listed.length,
              skillsModel,
            }),
          ),
    };
  });
  if (!runs.length) {
    return { ok: false as const, status: 404 as const, message: "Person not found on this activity" };
  }
  return {
    ok: true as const,
    body: {
      activity_id: loaded.protocol.id,
      protocol_id: loaded.protocol.id,
      external_user_id: externalUserId,
      identity: runs[0]?.identity || "",
      skills_model: skillsModel,
      runs,
    },
  };
}

export async function listAgentProtocolSimulation(input: {
  organizationId: string;
  protocolId: string;
  ownerUserId?: string;
}) {
  const loaded = await loadOwnedProtocolEmbeddings(input);
  if (!loaded.ok) return loaded;
  const stored = await storedReadingsBySessionEmbeddingId(loaded.embeddings.map((row) => row.id));
  const samples = loaded.embeddings
    .filter((row) => isSimulatedEmbedding(row))
    .map((row) => {
      const origin = studioEmbeddingOrigin(row);
      return {
        id: row.id,
        identity: row.identity,
        origin,
        point_kind: knowledgeRegionPointKind({
          origin,
          id: row.id,
          identity: row.identity,
          linkLabel: row.link_label,
        }),
        activity_id: row.flow_id,
        flow_id: row.flow_id,
        run_id: row.run_id,
        source: row.source,
        created_at: row.created_at,
        readings: readingsForEmbedding(row, stored),
      };
    });
  return {
    ok: true as const,
    body: {
      activity_id: loaded.protocol.id,
      protocol_id: loaded.protocol.id,
      sample_count: samples.length,
      samples,
    },
  };
}

export async function presentProtocolReadingsPeople(input: {
  embeddings: readonly StoredFlowEmbedding[];
  organizationId: string;
}) {
  const stored = await storedReadingsBySessionEmbeddingId(input.embeddings.map((row) => row.id));
  const grouped = new Map<
    string,
    {
      external_user_id: string;
      identity: string;
      origin: "human";
      run_count: number;
      last_activity_at: string | null;
      latest: StoredFlowEmbedding;
    }
  >();
  for (const row of sortNewest(input.embeddings)) {
    if (isSimulatedEmbedding(row)) continue;
    const identity = text(row.identity);
    if (!identity) continue;
    const externalUserId = externalUserIdFromStoredIdentity(identity, input.organizationId);
    if (!externalUserId) continue;
    const existing = grouped.get(externalUserId);
    if (existing) {
      existing.run_count += 1;
      continue;
    }
    grouped.set(externalUserId, {
      external_user_id: externalUserId,
      identity,
      origin: "human",
      run_count: 1,
      last_activity_at: row.created_at,
      latest: row,
    });
  }
  const people = [...grouped.values()].sort((a, b) =>
    a.external_user_id.localeCompare(b.external_user_id),
  );
  const skillsModels = await Promise.all(
    people.map((row) => {
      const probabilities: SkillsInput[] = [];
      for (const embedding of input.embeddings) {
        if (isSimulatedEmbedding(embedding)) continue;
        if (text(embedding.identity) !== row.identity) continue;
        const skillsInput = stored.get(embedding.id)?.skillsInput;
        if (skillsInput) probabilities.push(skillsInput);
      }
      return resolveSkillsModel({
        sessionCount: row.run_count,
        probabilities,
      });
    }),
  );
  return people.map((row, index) => ({
    external_user_id: row.external_user_id,
    identity: row.identity,
    origin: row.origin,
    run_count: row.run_count,
    last_activity_at: row.last_activity_at,
    readings: readingsForEmbedding(row.latest, stored, {
      sessionCount: row.run_count,
      skillsModel: skillsModels[index],
    }),
  }));
}
