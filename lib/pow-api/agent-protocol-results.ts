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
  };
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
  return forUser.map((row) =>
    presentRun({
      row,
      protocolId: input.protocolId,
      publicToken: input.publicToken,
      organizationId: input.organizationId,
      externalUserId: input.externalUserId,
    }),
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

export async function listAgentProtocolSimulation(input: {
  organizationId: string;
  protocolId: string;
  ownerUserId?: string;
}) {
  const loaded = await loadOwnedProtocolEmbeddings(input);
  if (!loaded.ok) return loaded;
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
