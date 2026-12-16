import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/observability/logger";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { canvasPowBodySchema } from "@/lib/schemas/verify-session";
import { authContextFromTapAccess, resolveTapSessionAccess, tapProofSessionId } from "@/lib/verify-session/verify-session-auth";
import {
  mapUploadWorkspaceProofOfWorkError,
  uploadWorkspaceProofOfWork,
} from "@/lib/pow-api/upload-proof-of-work";
import { stampSourceLinkMetadata, entryQueryParamsFromBody } from "@/lib/guest-link-access";
import { isTapPracticeRequest, stampPoWPracticeFlag } from "@/lib/verify-session/verify-session-practice";
import { billingWorkspaceFromTapAccess } from "@/lib/pow-api/billing-scope";
import { stampPowModelMetadata } from "@/lib/pow-models/registry";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const parsed = await parseJsonBody(req, canvasPowBodySchema);
    if (!parsed.ok) return parsed.response;
    const body = parsed.data;
    const privateToken = body.privateToken ? String(body.privateToken) : "";
    const focusSessionId = body.sessionId ? String(body.sessionId) : null;
    const tapSessionId = String(body.tapSessionId || "");
    const practice = isTapPracticeRequest(body.practice);
    const timestampMs = typeof body.timestampMs === "number" ? body.timestampMs : Date.now();
    const toolName = typeof body.tool_name === "string" ? body.tool_name : "canvas";
    const toolAction = typeof body.tool_action === "string" ? body.tool_action : "canvas_draw";
    const fileName =
      typeof body.file_name === "string" && body.file_name.trim()
        ? body.file_name
        : `tap-canvas-${toolName}-${toolAction}-${timestampMs}.json`;
    const payloadText =
      typeof body.payload === "string"
        ? body.payload
        : typeof body.data === "string"
          ? body.data
          : "";

    if (!tapSessionId) {
      return jsonError(400, "tapSessionId is required");
    }
    if (!payloadText) {
      return jsonError(400, "payload is required");
    }

    const access = await resolveTapSessionAccess({
      privateToken,
      tapSessionId,
      focusSessionId,
      entryQueryParams: entryQueryParamsFromBody(body as Record<string, unknown>),
    });
    if ("error" in access) {
      return jsonError(access.status, access.error);
    }

    const looksBase64 = /^[A-Za-z0-9+/]+=*$/.test(payloadText.replace(/\s/g, "")) && payloadText.length > 24;
    const base64 = looksBase64
      ? payloadText
      : Buffer.from(payloadText, "utf8").toString("base64");

    const metadata = stampPowModelMetadata(
      stampPoWPracticeFlag(
        stampSourceLinkMetadata(
          {
            tap_session_id: access.tapSessionId,
            via: "excalidraw",
            ...(body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
              ? (body.metadata as Record<string, unknown>)
              : {}),
          },
          {
            kind: "verify",
            linkId: access.tapSessionId,
          },
        ),
        practice,
      ),
    );

    const workspace = await billingWorkspaceFromTapAccess(access);

    const row = await uploadWorkspaceProofOfWork(
      access.supabase,
      authContextFromTapAccess(access, "tap-canvas"),
      workspace,
      {
        type: "tool",
        mime_type: typeof body.mime_type === "string" ? body.mime_type : "application/json",
        data: base64,
        session_id: tapProofSessionId(access, focusSessionId),
        file_name: fileName,
        timestamp_ms: timestampMs,
        tool_name: toolName,
        tool_action: toolAction,
        metadata,
      },
    );

    return NextResponse.json({ canvas: row, interruption: null }, { status: 201 });
  } catch (error) {
    const mapped = mapUploadWorkspaceProofOfWorkError(error);
    if (mapped.code === "pow_catalog_invalid") {
      return jsonError(mapped.status, mapped.message, mapped.code, mapped.details);
    }
    logger.error("verify.session.canvas.error", { error });
    const message = error instanceof Error ? error.message : "Internal server error";
    return jsonError(500, message);
  }
}
