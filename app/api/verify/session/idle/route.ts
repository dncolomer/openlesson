import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/observability/logger";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { idlePowBodySchema } from "@/lib/schemas/verify-session";
import { authContextFromTapAccess, resolveTapSessionAccess, tapProofSessionId } from "@/lib/verify-session/verify-session-auth";
import { uploadWorkspaceProofOfWork } from "@/lib/pow-api/upload-proof-of-work";
import { TAP_IDLE_TOOL_NAME } from "@/lib/verify-session/verify-session-idle-pow";
import {
  buildTutoringIdleOutcome,
  resolveTutoringContext,
} from "@/lib/tutoring-runtime";
import { stampSourceLinkMetadata, entryQueryParamsFromBody } from "@/lib/guest-link-access";
import { isTapPracticeRequest, stampPoWPracticeFlag } from "@/lib/verify-session/verify-session-practice";
import { billingWorkspaceFromTapAccess } from "@/lib/pow-api/billing-scope";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const parsed = await parseJsonBody(req, idlePowBodySchema);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const privateToken = body.privateToken ? String(body.privateToken) : "";
    const workspaceId = body.workspaceId ? String(body.workspaceId) : "";
    const blockId = body.blockId ? String(body.blockId) : null;
    const focusSessionId = body.sessionId ? String(body.sessionId) : null;
    const tapSessionId = String(body.tapSessionId || "");
    const practice = isTapPracticeRequest(body.practice);
    const idleDurationMs =
      typeof body.idleDurationMs === "number" ? Math.max(0, Math.trunc(body.idleDurationMs)) : 60_000;
    const hasPendingTranscription = Boolean(body.hasPendingTranscription);
    const timestampMs = typeof body.timestampMs === "number" ? body.timestampMs : Date.now();

    if (!tapSessionId) {
      return jsonError(400, "tapSessionId is required");
    }

    const access = await resolveTapSessionAccess({
      privateToken,
      workspaceId,
      tapSessionId,
      blockId,
      focusSessionId,
      entryQueryParams: entryQueryParamsFromBody(body as Record<string, unknown>),
    });
    if ("error" in access) {
      return jsonError(access.status, access.error);
    }

    const payload = stampPoWPracticeFlag(
      buildTutoringIdleOutcome(
        resolveTutoringContext({
          product: "tap",
          modality: practice ? "solo" : "dialog",
          authKind: "tap",
          workspaceId: access.workspaceId,
          sessionId: access.tapSessionId,
          blockId: blockId || access.blockId,
        }),
        {
          idleDurationMs,
          hasPendingTranscription,
          timestampMs,
        },
      ).payload,
      practice,
    );

    const fileName = `tap-idle-${access.tapSessionId}-${timestampMs}.json`;
    const base64 = Buffer.from(JSON.stringify(payload, null, 2), "utf8").toString("base64");

    const metadata = stampPoWPracticeFlag(
      stampSourceLinkMetadata(
        {
          tap_session_id: access.tapSessionId,
          idle_duration_ms: idleDurationMs,
          has_pending_transcription: hasPendingTranscription,
        },
        {
          kind: access.sessionTable.includes("calibrate") ? "calibrate" : "verify",
          linkId: access.tapSessionId,
        },
      ),
      practice,
    );

    const workspace = await billingWorkspaceFromTapAccess(access);
    const row = await uploadWorkspaceProofOfWork(
      access.supabase,
      authContextFromTapAccess(access, "tap-idle"),
      workspace,
      {
        workspaceId: access.workspaceId,
        type: "tool",
        mime_type: "application/json",
        data: base64,
        block_id: blockId || access.blockId,
        session_id: tapProofSessionId(access, focusSessionId),
        file_name: fileName,
        timestamp_ms: timestampMs,
        tool_name: TAP_IDLE_TOOL_NAME,
        tool_action: "idle_heartbeat",
        metadata,
      },
    );

    return NextResponse.json({ idle: row, interruption: null }, { status: 201 });
  } catch (error) {
    logger.error("verify.session.idle.error", { error });
    const message = error instanceof Error ? error.message : "Internal server error";
    return jsonError(500, message);
  }
}