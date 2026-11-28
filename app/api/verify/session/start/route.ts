import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import {
  loadTapScoreBriefForAccess,
  resolveTapSessionAccess,
} from "@/lib/verify-session/verify-session-auth";
import { generateTapOpeningQuestion } from "@/lib/verify-session/verify-session-brief";
import { entryQueryParamsFromBody } from "@/lib/guest-link-access";
import {
  isTapPracticeRequest,
  resolveTapLiveMinutes,
  TAP_PRACTICE_DURATION_SECONDS,
} from "@/lib/verify-session/verify-session-practice";
import {
  resolveTapInteractionKindFromBody,
  tapSessionInsertRetryKind,
  type TapInteractionKind,
} from "@/lib/pow-api/tap-link-config";
import { insertGuestSession, storedCalibrateVerifyWrite, updateGuestSession } from "@/lib/guest-session-tables";
import { looksLikeConversationalOpening, tapStartInteractionKind } from "@/lib/exercise-tap";
import { generateTapExercisePrompt } from "@/lib/pow-api/tapbench-exercise-generate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const privateToken = body.privateToken ? String(body.privateToken) : "";
    const workspaceId = body.workspaceId ? String(body.workspaceId) : "";
    const blockId = body.blockId ? String(body.blockId) : null;
    const focusSessionId = body.sessionId ? String(body.sessionId) : null;
    const practice = isTapPracticeRequest(body.practice);
    const minutes = resolveTapLiveMinutes({
      practice,
      minutes: Number(body.minutes || 15),
    });
    const requestedDurationSeconds = practice ? TAP_PRACTICE_DURATION_SECONDS : minutes * 60;
    const tapSessionId = body.tapSessionId ? String(body.tapSessionId) : "";
    const bodyInteractionKind = resolveTapInteractionKindFromBody(body as Record<string, unknown>);
    const conversationLanguage =
      body.conversationLanguage != null
        ? String(body.conversationLanguage)
        : body.tutoringLanguage != null
          ? String(body.tutoringLanguage)
          : body.language != null
            ? String(body.language)
            : "";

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

    const focusNodeIds = blockId ? [blockId] : access.blockId ? [access.blockId] : [];
    const resolvedFocusSessionId = focusSessionId || access.focusSessionId;
    // Brief as workspace owner; insert/PoW keep access.userId for participant attribution.
    const { brief } = await loadTapScoreBriefForAccess(
      access,
      focusNodeIds,
      resolvedFocusSessionId
    );

    // Prefer kind already stored on the link row; body can set it for owner starts.
    // Stored Verify uses interaction_kind=verify plus session_shell; reopen reads both.
    const existingRow = access.existingSession as
      | {
          id?: unknown;
          interaction_kind?: unknown;
          session_shell?: unknown;
          entry_query_params?: unknown;
        }
      | null
      | undefined;
    const interactionKind: TapInteractionKind = tapStartInteractionKind({
      existingSession: existingRow,
      bodyKind: bodyInteractionKind,
    });

    const requestedOpeningQuestion = body.openingQuestion ? String(body.openingQuestion).trim() : "";
    let openingQuestion: string;
    const focusedForSeed =
      brief.nodes.length === 1
        ? brief.nodes[0]
        : brief.nodes.find((n) => n.id === (blockId || access.blockId)) ||
          brief.nodes.find((n) => n.is_start) ||
          brief.nodes[0] ||
          null;
    const seedTitle = String(focusedForSeed?.title || brief.plan.title || "Topic").trim();
    const seedDescription = String(focusedForSeed?.description || "").trim();

    if (interactionKind === "scout") {
      // Scout does not think aloud — no TAP opening question generation.
      openingQuestion = seedTitle;
    } else if (interactionKind === "exercise") {
      // Solo exercise: LLM-authored concrete problem (same quality bar as TAPBench).
      // Not conversational "Teach me…" and not a topic-list template wrap.
      const focused = brief.nodes.length === 1 ? brief.nodes[0] : null;
      const explicitExercise =
        requestedOpeningQuestion && !looksLikeConversationalOpening(requestedOpeningQuestion)
          ? requestedOpeningQuestion
          : null;
      const generated = await generateTapExercisePrompt({
        exerciseText: explicitExercise,
        blockTitle: focused?.title,
        blockDescription: focused?.description,
        workspaceTitle: brief.plan.title,
        workspaceGoal: brief.plan.workspace_goal || brief.plan.description,
        workspaceDescription: brief.plan.description,
        notes: brief.plan.notes,
        rootTopic: brief.plan.root_topic,
        files: (brief.files || []).map((f) => ({
          name: f.name,
          mime_type: f.mime_type,
        })),
        blocks: (brief.nodes || []).map((node) => ({
          id: node.id,
          title: node.title,
          description: node.description,
          status: node.status,
          is_start: node.is_start,
          position_x: node.position_x,
          position_y: node.position_y,
          span_w: node.span_w,
          span_h: node.span_h,
          shape_cells: node.shape_cells,
          next_block_ids: node.next_block_ids,
          lock_until_block_ids: node.lock_until_block_ids,
          local_context: node.local_context,
        })),
        focusedBlockId: focused?.id ?? null,
        blockLocalContext: focused?.local_context ?? null,
        unusableCells: brief.unusableCells,
        durationSeconds: requestedDurationSeconds,
        conversationLanguage,
      });
      openingQuestion = generated.exercise;
    } else {
      // Conversational TAP already uses LLM opening generation.
      openingQuestion =
        requestedOpeningQuestion ||
        (await generateTapOpeningQuestion(brief, minutes, {
          practice,
          conversationLanguage,
        }));
    }

    // Private TAP links are multi-use: reopening a completed link restarts a run
    // on the same row, preserving guest_user_id / assigned_user_id for identity.
    if (access.existingSession?.id) {
      await updateGuestSession(access.supabase, access.sessionTable, String(access.existingSession.id), {
        status: "in_progress",
        started_at: new Date().toISOString(),
        completed_at: null,
        duration_seconds: 0,
        requested_duration_seconds: requestedDurationSeconds,
        transcript: [],
        summary: null,
        analysis: {},
        overall_score: null,
        marker_scores: [],
        block_id: blockId || access.blockId,
        session_id: focusSessionId || access.focusSessionId,
      });

      return NextResponse.json({
        tapSessionId: access.existingSession.id,
        openingQuestion,
        practice,
        minutes,
        interactionKind,
        seedTitle,
        seedDescription,
      });
    }

    if (privateToken) {
      return jsonError(500, "Verify session missing for private link");
    }

    const insertRow = (kind: TapInteractionKind) => {
      const write = storedCalibrateVerifyWrite(kind);
      return insertGuestSession(
        access.supabase,
        write.table,
        {
          workspace_id: access.workspaceId || null,
          user_id: access.userId,
          block_id: blockId,
          session_id: focusSessionId,
          requested_duration_seconds: requestedDurationSeconds,
          status: "in_progress",
          started_at: new Date().toISOString(),
          mode: "curious",
          interaction_kind: write.interaction_kind,
          session_shell: write.session_shell,
        },
        "id",
      );
    };

    let { data: row, error } = await insertRow(interactionKind);
    const retryKind = tapSessionInsertRetryKind(interactionKind, error?.message);
    if ((!row || error) && retryKind) {
      const retried = await insertRow(retryKind);
      row = retried.data;
      error = retried.error;
    }

    if (error || !row) {
      return jsonError(500, error?.message || "Could not start Verify session");
    }

    return NextResponse.json({
      tapSessionId: row.id,
      openingQuestion,
      practice,
      minutes,
      interactionKind,
      seedTitle,
      seedDescription,
    });
  } catch (error) {
    console.error("[workspace-tap-score/start] Error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return jsonError(500, message);
  }
}