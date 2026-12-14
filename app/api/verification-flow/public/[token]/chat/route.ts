/**
 * Public Verification canvas command chat. Calls xAI and returns a canvas turn.
 * Does not require a tutoring TAP session. Proof of work is stored at End session.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { callXai, systemMessage, userMessage } from "@/lib/xai-client";
import {
  ileSessionChatCanvasReply,
  ileWorkCanvasXaiFetchTimeout,
  ileWorkCanvasXaiMaxTokens,
  ileWorkCanvasXaiModel,
} from "@/lib/work-canvas/work-canvas";
import { withConversationLanguageInstruction } from "@/lib/tutoring-languages";
import {
  buildVerificationFlowChatSystemPrompt,
  buildVerificationFlowChatUserMessage,
} from "@/lib/protocols/verification-flow-chat";
import { getVerificationFlowByToken } from "@/lib/protocols/verification-flow-repository";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";
import {
  authContextFromTapAccess,
  resolveTapSessionAccess,
  tapProofSessionId,
} from "@/lib/verify-session/verify-session-auth";
import {
  buildTapChatExchangePayload,
  TAP_CHAT_TOOL_NAME,
} from "@/lib/verify-session/verify-session-traces";
import { uploadWorkspaceProofOfWork } from "@/lib/pow-api/upload-proof-of-work";
import { billingWorkspaceFromTapAccess } from "@/lib/pow-api/billing-scope";
import { entryQueryParamsFromBody, stampSourceLinkMetadata } from "@/lib/guest-link-access";
import { stampPowModelMetadata } from "@/lib/pow-models/registry";
import { enforcePublicChatLimit } from "@/lib/api/public-rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    const limited = await enforcePublicChatLimit(req, token);
    if (limited) return limited;
    const flow = await getVerificationFlowByToken(token);
    if (!flow) return jsonError(404, "Verification flow not found");

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const thought = String(body.thought || "").trim();
    if (!thought) return jsonError(400, "thought is required");

    const conversationLanguage =
      body.conversationLanguage != null
        ? String(body.conversationLanguage)
        : body.tutoringLanguage != null
          ? String(body.tutoringLanguage)
          : "";
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const workCanvasScene = (body.workCanvasScene ?? null) as IleWorkCanvasScene | null;
    const canvasAskKind = typeof body.canvasAskKind === "string" ? body.canvasAskKind : "ask";

    const systemPrompt = withConversationLanguageInstruction(
      buildVerificationFlowChatSystemPrompt(flow.topic),
      conversationLanguage,
    );
    const response = await callXai(
      [
        systemMessage(systemPrompt),
        userMessage(
          buildVerificationFlowChatUserMessage({
            thought,
            messages: messages as Array<{ role?: string; content?: string }>,
            workCanvasScene,
            workspaceTitle: flow.topic,
            canvasAskKind,
          }),
        ),
      ],
      {
        model: ileWorkCanvasXaiModel(canvasAskKind),
        maxTokens: ileWorkCanvasXaiMaxTokens(canvasAskKind),
        temperature: 0.55,
        fetchTimeout: ileWorkCanvasXaiFetchTimeout(canvasAskKind),
        retries: 1,
      },
    );

    if (!response.success || !response.data) {
      const detail = String(response.error || "Failed to generate a board reply").trim();
      const statusMatch = detail.match(/API error:\s*(\d{3})/i);
      const apiStatus = statusMatch ? Number(statusMatch[1]) : 0;
      const http =
        apiStatus === 401 || apiStatus === 403 ? 401 : apiStatus === 429 ? 429 : 502;
      return jsonError(http, detail);
    }

    const heliosReply = String(response.data);
    const canvasReply = ileSessionChatCanvasReply(heliosReply);

    const privateToken = typeof body.privateToken === "string" ? body.privateToken : "";
    const tapSessionId = typeof body.tapSessionId === "string" ? body.tapSessionId : "";
    const focusSessionId = typeof body.sessionId === "string" ? body.sessionId : null;
    if (tapSessionId || privateToken) {
      const access = await resolveTapSessionAccess({
        privateToken: privateToken || undefined,
        tapSessionId: tapSessionId || undefined,
        focusSessionId,
        entryQueryParams: entryQueryParamsFromBody(body),
      }).catch(() => null);
      if (access && !("error" in access) && access.tapSessionId) {
        const timestampMs = Date.now();
        const payload = buildTapChatExchangePayload({
          tapSessionId: access.tapSessionId,
          focusSessionId: focusSessionId || access.focusSessionId,
          learnerThought: thought,
          heliosReply,
          timestampMs,
        });
        const fileName = `tap-chat-${access.tapSessionId}-${timestampMs}.json`;
        const base64 = Buffer.from(JSON.stringify(payload, null, 2), "utf8").toString("base64");
        const chatMetadata = stampPowModelMetadata(
          stampSourceLinkMetadata(
            {
              tap_session_id: access.tapSessionId,
              learner_thought: thought,
              helios_reply: heliosReply,
            },
            {
              kind: "verify",
              linkId: access.tapSessionId,
            },
          ),
        );
        const workspace = await billingWorkspaceFromTapAccess(access);
        await uploadWorkspaceProofOfWork(
          access.supabase,
          authContextFromTapAccess(access, "tap-chat"),
          workspace,
          {
            type: "tool",
            mime_type: "application/json",
            data: base64,
            session_id: tapProofSessionId(access, focusSessionId),
            file_name: fileName,
            timestamp_ms: timestampMs,
            tool_name: TAP_CHAT_TOOL_NAME,
            tool_action: "chat_exchange",
            metadata: chatMetadata,
          },
        ).catch((err) => {
          console.error("[verification-flow/public/chat] PoW upload failed:", err);
        });
      }
    }

    return NextResponse.json({
      message: canvasReply.message || heliosReply.trim(),
      canvasElements: canvasReply.canvasElements,
      raw: canvasReply.raw,
    });
  } catch (error) {
    console.error("[verification-flow/public/chat] Error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return jsonError(500, message);
  }
}
