/**
 * Public verification-flow entry: identity claim and every pooled question as a
 * starting topic. Does not mint a knowledge link.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { claimPublicFlowBodySchema } from "@/lib/schemas/verify-session";
import {
  acceptParticipantIdentity,
  verificationQuestionStartingPrompt,
} from "@/lib/protocols/verification-flow";
import { normalizeStudyCode } from "@/lib/study-code";
import {
  claimPublicIdentity,
  getVerificationFlowByToken,
} from "@/lib/protocols/verification-flow-repository";
import { resolveSidebarStyleForProtocol } from "@/lib/organization/protocol-settings-store";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const flow = await getVerificationFlowByToken(token);
  if (!flow) return jsonError(404, "Verification flow not found");
  const sidebarStyle = await resolveSidebarStyleForProtocol(
    createAdminClient(),
    flow.organizationId,
    flow.protocolSettingId,
  );
  return NextResponse.json({
    name: flow.name,
    topic: flow.topic,
    exactProblemOnCanvas: flow.exactProblemOnCanvas,
    openingCanvasScene: flow.openingCanvasScene,
    enforcedChannels: flow.enforcedChannels,
    canvasCapture: flow.canvasCapture,
    sidebarStyle,
    protocolSettingId: flow.protocolSettingId ?? null,
    requireStudyCode: flow.requireStudyCode === true,
    questionCount: flow.questions.length,
    durationMinutes: flow.durationMinutes,
    actionCatalog: flow.actionCatalog,
    flowId: flow.id,
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const parsed = await parseJsonBody(req, claimPublicFlowBodySchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  try {
  const studyCode = normalizeStudyCode(
    (body as { study_code?: unknown; studyCode?: unknown }).study_code ??
      (body as { studyCode?: unknown }).studyCode,
  );
  const identityDecision = acceptParticipantIdentity(
    String(body.identity || studyCode || ""),
  );
  if (!identityDecision.ok) return jsonError(400, identityDecision.reason);
  const claimed = await claimPublicIdentity(token, identityDecision.identity, {
    studyCode: studyCode || identityDecision.identity,
  });
  if (!claimed.ok) {
    const status = claimed.reason === "not_found" ? 404 : 400;
    return jsonError(status, claimed.reason);
  }
  const question = claimed.choices.question;
  return NextResponse.json({
    identity: claimed.identity,
    studyCode: claimed.studyCode || studyCode || identityDecision.identity,
    sessionId: claimed.sessionId ?? null,
    privateToken: claimed.privateToken ?? null,
    durationMinutes: claimed.flow.durationMinutes,
    actionCatalog: claimed.flow.actionCatalog,
    emptyPool: claimed.choices.emptyPool,
    practice: claimed.choices.practice,
    question: question
      ? {
          id: question.id,
          title: question.text,
          openingQuestion: verificationQuestionStartingPrompt(question),
        }
      : null,
    topics: claimed.choices.topics,
    name: claimed.flow.name,
    topic: claimed.flow.topic,
    exactProblemOnCanvas: claimed.flow.exactProblemOnCanvas,
    openingCanvasScene: claimed.flow.openingCanvasScene,
    enforcedChannels: claimed.flow.enforcedChannels,
    canvasCapture: claimed.flow.canvasCapture,
    sidebarStyle: await resolveSidebarStyleForProtocol(
      createAdminClient(),
      claimed.flow.organizationId,
      claimed.flow.protocolSettingId,
    ),
    protocolSettingId: claimed.flow.protocolSettingId ?? null,
    requireStudyCode: claimed.flow.requireStudyCode === true,
  });
  } catch (error) {
    return jsonError(500, error instanceof Error ? error.message : "Could not start");
  }
}
