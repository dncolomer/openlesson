import { getAgentProtocol } from "@/lib/pow-api/agent-flow-management";
import { listFlowEmbeddingsForOwner } from "@/lib/flow-embedding-store";
import { productFlowEmbeddingKind } from "@/lib/product-flow";
import { ltiParticipantIdentity } from "@/lib/lti/identity";
import {
  ltiActivityScoreGiven,
  ltiAgsComment,
  ltiUnsysScores,
  unsysDistanceFromEmbeddingRaw,
} from "@/lib/lti/unsys-score";
import { signedIssuer } from "@/lib/signed-launch/urls";

export type PullSignedLaunchResult =
  | { ok: true; result: Record<string, unknown> }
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
  const activityId = field(input.query, "activity_id", "activityId", "protocol_id");
  const externalUserId = field(input.query, "external_user_id", "externalUserId");
  if (!activityId) return { ok: false, status: 400, message: "activity_id is required" };
  if (!externalUserId) return { ok: false, status: 400, message: "external_user_id is required" };

  const protocol = await getAgentProtocol(null, activityId, undefined, input.organizationId);
  if (!protocol) return { ok: false, status: 404, message: "Activity not found in this organization" };
  const ownerUserId = String(protocol.owner_user_id || "").trim();
  if (!ownerUserId) return { ok: false, status: 404, message: "Activity has no owner" };

  const identity = ltiParticipantIdentity(signedIssuer(input.organizationId), externalUserId);
  const listed = await listFlowEmbeddingsForOwner({
    ownerUserId,
    flowKind: productFlowEmbeddingKind(),
    flowId: protocol.id,
  });
  const forUser = listed
    .filter((row) => String(row.identity || "").trim() === identity)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  if (!forUser.length) {
    return { ok: false, status: 404, message: "No result yet for this person" };
  }
  const latest = forUser[0]!;
  const distances = forUser
    .map((row) => unsysDistanceFromEmbeddingRaw(row.raw))
    .filter((value): value is number => value != null);
  const scores = ltiUnsysScores({ latestRaw: latest.raw, distances });
  return {
    ok: true,
    result: {
      activity_id: protocol.id,
      public_token: protocol.public_token,
      external_user_id: externalUserId,
      identity,
      path_alignment: ltiActivityScoreGiven(scores.latest),
      feedback_text: ltiAgsComment(scores, "signed"),
      created_at: latest.created_at,
    },
  };
}
