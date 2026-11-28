import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/observability/logger";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { tracePowBodySchema } from "@/lib/schemas/verify-session";
import { authContextFromTapAccess, resolveTapSessionAccess, tapProofSessionId } from "@/lib/verify-session/verify-session-auth";
import {
  buildTapThoughtTracePayload,
  TAP_TRACE_TOOL_NAME,
  type TapSystem1Action,
  type TapSystem2Action,
  type TapTraceType,
} from "@/lib/verify-session/verify-session-traces";
import { uploadWorkspaceProofOfWork } from "@/lib/pow-api/upload-proof-of-work";
import { stampSourceLinkMetadata, entryQueryParamsFromBody } from "@/lib/guest-link-access";
import { isTapPracticeRequest, stampPoWPracticeFlag } from "@/lib/verify-session/verify-session-practice";
import { storedTraceFamily, storedTraceToolAction } from "@/lib/pow-trace-family";
import { billingWorkspaceFromTapAccess } from "@/lib/pow-api/billing-scope";

export const runtime = "nodejs";
export const maxDuration = 30;

const SYSTEM1_ACTIONS = new Set<TapSystem1Action>([
  "crystallize",
  "pause_finalize",
  "auto_stash",
]);
const SYSTEM2_ACTIONS = new Set<TapSystem2Action>([
  "send",
  "skip",
  "select",
  "deselect",
  "resend",
  "edit",
  "remove",
  "end_of_chain_of_thought",
]);

export async function POST(req: NextRequest) {
  try {
    const parsed = await parseJsonBody(req, tracePowBodySchema);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const privateToken = body.privateToken ? String(body.privateToken) : "";
    const workspaceId = body.workspaceId ? String(body.workspaceId) : "";
    const blockId = body.blockId ? String(body.blockId) : null;
    const focusSessionId = body.sessionId ? String(body.sessionId) : null;
    const tapSessionId = String(body.tapSessionId || "");
    const practice = isTapPracticeRequest(body.practice);
    const traceType = String(body.traceType || "") as TapTraceType;
    const action = String(body.action || "");
    const thoughtId = body.thoughtId ? String(body.thoughtId) : undefined;
    const thoughtIds = Array.isArray(body.thoughtIds) ? body.thoughtIds.map(String).filter(Boolean) : undefined;
    const chainId = body.chainId ? String(body.chainId) : undefined;
    const text = body.text ? String(body.text).trim() : undefined;
    const originalText = body.originalText ? String(body.originalText).trim() : undefined;
    const combined = Boolean(body.combined);
    const timestampMs = typeof body.timestampMs === "number" ? body.timestampMs : Date.now();

    if (!tapSessionId) {
      return jsonError(400, "tapSessionId is required");
    }
    if (traceType !== "system1" && traceType !== "system2") {
      return jsonError(400, "traceType must be system1 or system2");
    }
    if (traceType === "system1" && !SYSTEM1_ACTIONS.has(action as TapSystem1Action)) {
      return jsonError(400, "Invalid system1 action");
    }
    if (traceType === "system2" && !SYSTEM2_ACTIONS.has(action as TapSystem2Action)) {
      return jsonError(400, "Invalid system2 action");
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
      buildTapThoughtTracePayload({
        traceType,
        action: action as TapSystem1Action | TapSystem2Action,
        tapSessionId: access.tapSessionId,
        workspaceId: access.workspaceId,
        blockId: blockId || access.blockId,
        focusSessionId: focusSessionId || access.focusSessionId,
        thoughtId,
        thoughtIds,
        chainId,
        text,
        originalText,
        combined,
        timestampMs,
      }),
      practice,
    );

    const fileName = `tap-trace-${traceType}-${action}-${thoughtId || timestampMs}.json`;
    const base64 = Buffer.from(JSON.stringify(payload, null, 2), "utf8").toString("base64");

    const metadata = stampPoWPracticeFlag(
      stampSourceLinkMetadata(
        {
          tap_session_id: access.tapSessionId,
          trace_type: storedTraceFamily(traceType),
          action,
          thought_id: thoughtId || null,
          thought_ids: thoughtIds || null,
          chain_id: chainId || null,
          text: text || null,
          original_text: originalText || null,
          combined,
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
      authContextFromTapAccess(access, "tap-trace"),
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
        tool_name: TAP_TRACE_TOOL_NAME,
        tool_action: storedTraceToolAction(traceType, action),
        metadata,
      },
    );

    return NextResponse.json({ trace: row, interruption: null }, { status: 201 });
  } catch (error) {
    logger.error("verify.session.trace.error", { error });
    const message = error instanceof Error ? error.message : "Internal server error";
    return jsonError(500, message);
  }
}