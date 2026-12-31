import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { presentProtocolActivityRuns } from "@/lib/pow-api/agent-protocol-results";
import { listFlowEmbeddingsForOwner } from "@/lib/flow-embedding-store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import {
  ltiActivityScoreGiven,
  ltiAgsComment,
  ltiUnsysScores,
  unsysDistanceFromEmbeddingRaw,
} from "@/lib/lti/unsys-score";
import { signedLaunchParticipantIdentity } from "@/lib/signed-launch/person-identity";

export type PullSignedLaunchResult =
  | { ok: true; result: Record<string, unknown>; runs: Record<string, unknown>[] }
  | { ok: false; status: number; message: string };

function field(record: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = String(record[key] || "").trim();
    if (value) return value;
  }
  return "";
}

export async function pullSignedLaunchResult(input: {
  organizationId: string;
  query: Record<string, unknown>;
}): Promise<PullSignedLaunchResult> {
  const activityId = field(input.query, "activity_id", "activityId", "protocol_id", "flow_id");
  const externalUserId = field(input.query, "external_user_id", "externalUserId");
  if (!activityId) return { ok: false, status: 400, message: "activity_id is required" };
  if (!externalUserId) return { ok: false, status: 400, message: "external_user_id is required" };

  const protocol = await getAgentProtocol(null, activityId, undefined, input.organizationId);
  if (!protocol) return { ok: false, status: 404, message: "Activity not found in this organization" };
  const ownerUserId = String(protocol.owner_user_id || "").trim();
  if (!ownerUserId) return { ok: false, status: 404, message: "Activity has no owner" };

  const identity = signedLaunchParticipantIdentity(input.organizationId, externalUserId);
  const listed = await listFlowEmbeddingsForOwner({
    ownerUserId,
    flowKind: productFlowEmbeddingKind(),
    flowId: protocol.id,
  });
  const runs = presentProtocolActivityRuns({
    embeddings: listed,
    protocolId: protocol.id,
    publicToken: protocol.public_token,
    organizationId: input.organizationId,
    externalUserId,
    version: input.query.version,
    latestPublishedVersion: protocol.embeddings_problem_version,
  });
  if (!runs.length) {
    return { ok: false, status: 404, message: "No result yet for this person" };
  }
  const latest = runs[0]!;
  const distances = listed
    .filter((row) => String(row.identity || "").trim() === identity)
    .map((row) => unsysDistanceFromEmbeddingRaw(row.raw))
    .filter((value): value is number => value != null);
  const scores = ltiUnsysScores({
    latestRaw: listed.find((row) => row.id === latest.embedding_id)?.raw,
    distances,
  });
  return {
    ok: true,
    result: {
      activity_id: protocol.id,
      public_token: protocol.public_token,
      external_user_id: externalUserId,
      identity: latest.identity || identity,
      path_alignment: ltiActivityScoreGiven(scores.latest),
      feedback_text: ltiAgsComment(scores, "signed"),
      created_at: latest.created_at,
      activity_revision: latest.activity_revision,
      problem_version: latest.problem_version,
    },
    runs,
  };
}
