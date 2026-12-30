/**
 * Store runner or skill proof of work on the verification flow that owns this public token.
 * Persists a recoverable flow embedding (gen model + projected policy + PoW). Not a snapshot.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { publicFlowResultsBodySchema } from "@/lib/schemas/verify-session";
import {
  buildFlowEmbeddingRaw,
  buildPublicVerificationEmbeddingPow,
  FLOW_EMBEDDING_MODEL_ID,
} from "@/lib/flow-embedding";
import { persistCompletedFlowEmbedding, type StoredFlowEmbedding } from "@/lib/flow-embedding-store";
import { logger } from "@/lib/observability/logger";
import {
  isPowCatalogRejectedError,
  POW_CATALOG_REJECTED_MESSAGE,
  POW_CATALOG_VERSION,
} from "@/lib/pow-catalog";
import { addPublicFlowResult, getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";
import { getFlowLinkByToken } from "@/lib/protocols/flow-links";
import { listProofOfWorkForRun } from "@/lib/regions/region-simulation-persist";
import { policyScoreFromUnknown } from "@/lib/session-policy-score";
import { normalizeStudyCode, withStudyCodeMetadata } from "@/lib/study-code";
import { enforcePublicResultsLimit } from "@/lib/api/public-rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Cap the embeddings host so a hang cannot kill the function before the result is saved. */
const RESULTS_EMBED_TIMEOUT_MS = 15_000;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const limited = await enforcePublicResultsLimit(req, token);
  if (limited) return limited;
  const parsed = await parseJsonBody(req, publicFlowResultsBodySchema, { allowEmpty: true });
  if (!parsed.ok) return parsed.response;
  const body = parsed.data as Record<string, unknown>;
  const source = body.source === "skill" ? "skill" : body.source === "runner" ? "runner" : null;
  if (!source) return jsonError(400, "source must be runner or skill");
  const prompt = String(body.prompt || "");
  const policy = policyScoreFromUnknown(body.policy);
  const flow = await getVerificationFlowByToken(token);
  if (!flow) return jsonError(404, "not_found");
  const link = await getFlowLinkByToken(token);
  const runId =
    typeof body.runId === "string" && body.runId.trim() ? body.runId.trim() : null;
  const storedPow = runId ? await listProofOfWorkForRun(runId) : [];
  const studyCode = normalizeStudyCode(
    body.study_code ?? body.studyCode ?? body.identity,
  );
  const stampedPow = storedPow.map((row) => ({
    ...row,
    metadata: withStudyCodeMetadata(row.metadata ?? {}, studyCode),
  }));
  const raw = buildFlowEmbeddingRaw({
    flowKind: "verify",
    model: policy?.model ?? null,
    sequence: policy?.sequence ?? null,
    audioEnforced: flow.enforcedChannels.audio,
    pow: buildPublicVerificationEmbeddingPow({
      source,
      prompt,
      sequence: policy?.sequence ?? null,
      storedPow: stampedPow,
      studyCode,
    }),
  });
  let stored: StoredFlowEmbedding | null = null;
  try {
    stored = await persistCompletedFlowEmbedding({
      ownerUserId: flow.ownerUserId,
      flowKind: "verify",
      flowId: flow.id,
      runId,
      identity: String(body.identity || ""),
      studyCode,
      source,
      linkLabel: link?.label ?? null,
      raw,
      audioEnforced: flow.enforcedChannels.audio,
      embeddingsProblemId: flow.embeddingsProblemId,
      embeddingsProblemVersion: flow.embeddingsProblemVersion,
      embedTimeoutMs: RESULTS_EMBED_TIMEOUT_MS,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (isPowCatalogRejectedError(error)) {
      logger.error("Embeddings host refused PoW catalog; keeping the session result", {
        pow_catalog_version: POW_CATALOG_VERSION,
        runId,
        message,
      });
    } else {
      logger.error("Could not persist flow embedding; keeping the session result", {
        runId,
        message,
      });
    }
  }
  if (stored) {
    const { maybePostLtiUnsysGrades } = await import("@/lib/lti/maybe-post-grades");
    await maybePostLtiUnsysGrades({ stored });
    const { maybeDeliverSignedLaunchResult } = await import("@/lib/signed-launch/result");
    await maybeDeliverSignedLaunchResult({ stored });
  }
  const saved = await addPublicFlowResult({
    token,
    identity: String(body.identity || ""),
    source,
    prompt,
    questionId: typeof body.questionId === "string" ? body.questionId : null,
    // Flow results are compared in the default Path model only.
    embedding: stored && stored.embedding_model_id === FLOW_EMBEDDING_MODEL_ID ? stored.vector : null,
  });
  if (!saved.ok) {
    const status = saved.reason === "not_found" ? 404 : 400;
    return jsonError(status, saved.reason);
  }
  return NextResponse.json({
    result: saved.result,
    embedding_model_id: stored?.embedding_model_id ?? null,
    raw: stored?.raw ?? raw,
    ...(stored
      ? {}
      : {
          embedding_skipped: true,
          warning: POW_CATALOG_REJECTED_MESSAGE,
        }),
  });
}
