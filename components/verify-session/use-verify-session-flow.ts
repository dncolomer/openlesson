import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { releaseSessionLocalMemory } from "@/lib/session-local-memory";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { getIlePostSessionPath } from "@/lib/domain/types";
import { errorMessageFromBody } from "@/lib/api-error-envelope";
import {
  postTutoringSessionComplete,
  postTutoringSessionStart,
} from "@/lib/tutoring-client";
import { tapHookFormingText } from "@/lib/verify-session/verify-session-runtime";
import { resolveTapLiveMinutes } from "@/lib/verify-session/verify-session-practice";
import { TAP_SESSION_PURITY_MAX } from "@/lib/verify-session/verify-session-purity";
import {
  OPENING_MESSAGE_ID,
  clearDialogueMessages,
  normalize,
  type Phase,
  type Thought,
  type TapChatMessage as ChatMessage,
  type TapSystem1Action,
  type TapSystem2Action,
  type TapTraceType,
} from "@/lib/verify-session/verify-session-client-helpers";
import type { TapStartingTopic } from "@/lib/verify-session/verify-session-brief";
import type { TapPostSessionMode } from "@/lib/pow-api/tap-link-config";
import type { HeliosTurnMode } from "@/components/thought-ui/ThoughtUi";
import { postIleSessionChat } from "@/lib/session-chat-client";
import {
  ileWorkCanvasAskFromSessionChat,
  type IleWorkCanvasElement,
  type IleWorkCanvasScene as TapWorkCanvasScene,
  type IleWorkCanvasSkeleton,
} from "@/lib/work-canvas/work-canvas";
import { parseTapXaiCanvasTurn, serializeTapWorkCanvasScene } from "@/lib/verify-session/verify-session-canvas";
import type { SessionPolicySnapshot } from "@/components/session-view/session-policy-context";
import { emitSessionPowHudEvents } from "@/lib/session-pow-log";
import { loadSessionBranchField, sessionClockMayStart } from "@/lib/session-branch-field-load";
import { verificationFieldPrepareInput } from "@/lib/session-branch-prepare";
import { localVerificationOpening } from "@/lib/protocols/verification-flow";
import { tapSessionRuntimePaths, type TapProductKind } from "@/lib/verify-session/verify-session-runtime";

/** Live TAP dialog session — data + one apply, not a setter-host bag. */
export type TapScoreSession = {
  isSending: boolean;
  sentThoughtIds: Set<string>;
  messages: ChatMessage[];
  sessionId?: string;
  privateToken?: string;
  conversationLanguage: string;
  liveMinutes: number;
  minutes: number;
  startedAt: number | null;
  postSession: TapPostSessionMode;
  configuredRedirectUrl: string | null;
  dialogueStorageKey: string;
  phase: Phase;
  router: AppRouterInstance;
  entryQueryParamsRef: MutableRefObject<Record<string, string | string[]>>;
  tapSessionIdRef: MutableRefObject<string | null>;
  isEndingRef: MutableRefObject<boolean>;
  autoStashInFlightRef: MutableRefObject<boolean>;
  tapThoughtSpeech: {
    retryMicrophone: () => void;
    getFormingText?: () => string;
    pauseLiveSpeech: () => void;
  };
  workCanvasSceneRef: MutableRefObject<TapWorkCanvasScene | null>;
  /** Skip tutoring start/complete and open the canvas from the pooled question. Canvas asks still call xAI. */
  localOpening?: boolean;
  /** Final session transcript PoW is saved only when audio/voice is on for the run. */
  audioEnforced?: boolean;
  localQuestionIdRef?: MutableRefObject<string | null>;
  onLocalProof?: (input: {
    prompt: string;
    practice: boolean;
    questionId: string | null;
    policy?: {
      model: NonNullable<SessionPolicySnapshot["model"]>;
      sequence: SessionPolicySnapshot["sequence"];
    } | null;
  }) => Promise<void> | void;
  policyRef?: MutableRefObject<SessionPolicySnapshot>;
  /** Verify waits for the field. Scored TAP does not. */
  kind: TapProductKind;
  workspaceTitle?: string;
  verificationToken?: string | null;
  startingTopics?: readonly TapStartingTopic[];
  logTapTrace: (input: {
    traceType: TapTraceType;
    action: TapSystem1Action | TapSystem2Action;
    thoughtId?: string;
    thoughtIds?: string[];
    chainId?: string;
    text?: string;
    originalText?: string;
    combined?: boolean;
    timestampMs?: number;
  }) => void;
  bumpUserActivity: () => void;
  resetIdleTracking: () => void;
  resetSpeechTracking: () => void;
  flushSpeechSegment: () => void;
  flushFinalBuffer: () => void;
  /** Drain batched canvas PoW and wait for in-flight uploads before embedding. */
  flushPendingPow?: () => Promise<void>;
  clearTranscriptionDisplay: () => void;
  apply: (patch: TapScoreSessionPatch) => void;
};

export type TapScoreSessionPatch = {
  isSending?: boolean;
  heliosTurnMode?: HeliosTurnMode;
  error?: string;
  messages?: ChatMessage[] | ((current: ChatMessage[]) => ChatMessage[]);
  sentThoughtIds?: Set<string> | ((current: Set<string>) => Set<string>);
  memoryThoughtIds?: Set<string> | ((current: Set<string>) => Set<string>);
  isStartingSession?: boolean;
  startingTopicId?: string | null;
  liveMinutes?: number;
  speechError?: string | null;
  thoughts?: Thought[];
  sessionPurity?: number;
  transcriptSilenceMs?: number;
  sessionEndedImpure?: boolean;
  tapSessionId?: string;
  startedAt?: number | null;
  remainingSeconds?: number;
  phase?: Phase;
  resultsError?: string;
  interimText?: string;
  crystallizableText?: string;
  editingTranscription?: { draft: string; originalText: string } | null;
};

async function postVerificationCanvasAsk(
  s: TapScoreSession,
  input: {
    prompt: string;
    workCanvasScene: ReturnType<typeof serializeTapWorkCanvasScene>;
    scene: TapWorkCanvasScene;
    canvasAskKind?: string | null;
  },
): Promise<{
  ok: boolean;
  data: Record<string, unknown>;
  errorMessage: string;
}> {
  if (s.verificationToken) {
    const response = await fetch(
      `/api/verification-flow/public/${encodeURIComponent(s.verificationToken)}/chat`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: s.sessionId,
          privateToken: s.privateToken,
          tapSessionId: s.tapSessionIdRef.current,
          entryQueryParams: s.entryQueryParamsRef.current,
          thought: input.prompt,
          messages: s.messages,
          conversationLanguage: s.conversationLanguage,
          workCanvasScene: input.workCanvasScene,
          canvasAsk: true,
          canvasAskKind: input.canvasAskKind ?? "ask",
        }),
      },
    );
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      ok: response.ok,
      data,
      errorMessage: errorMessageFromBody(data, "Could not get Verify response"),
    };
  }
  if (s.localOpening) {
    const problem =
      String(s.workspaceTitle || "").trim() ||
      String(s.messages.find((message) => message.role === "assistant")?.content || "").trim() ||
      "Verification";
    return postIleSessionChat({
      problem,
      sessionId: s.sessionId,
      tutoringLanguage: s.conversationLanguage || null,
      workCanvasScene: input.scene,
      canvasAskKind: input.canvasAskKind ?? "ask",
      workspaceContext: s.workspaceTitle ? { workspaceTitle: s.workspaceTitle } : null,
      messages: [
        ...s.messages.map((message) => ({ role: message.role, content: message.content })),
        { role: "user", content: input.prompt },
      ],
    });
  }
  const response = await fetch(tapSessionRuntimePaths(s.kind).chat, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: s.sessionId,
      privateToken: s.privateToken,
      entryQueryParams: s.entryQueryParamsRef.current,
      tapSessionId: s.tapSessionIdRef.current,
      minutes: s.liveMinutes,
      thought: input.prompt,
      messages: s.messages,
      conversationLanguage: s.conversationLanguage,
      workCanvasScene: input.workCanvasScene,
      canvasAsk: true,
      canvasAskKind: input.canvasAskKind ?? "ask",
    }),
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return {
    ok: response.ok,
    data,
    errorMessage: errorMessageFromBody(data, "Could not get Verify response"),
  };
}

export function useTapScoreSession(session: TapScoreSession) {
  const sessionRef = useRef(session);
  sessionRef.current = session;
  useEffect(() => {
    return () => {
      releaseSessionLocalMemory(sessionRef.current.sessionId);
    };
  }, []);
  return useMemo(() => createTapScoreSessionActions(() => sessionRef.current), []);
}

function createTapScoreSessionActions(current: () => TapScoreSession) {
  async function sendThought(text: string, thoughtIds: string[] = []) {
    const s = current();
    const clean = normalize(text);
    if (!clean || s.isSending) return;
    const isResend = thoughtIds.length > 0 && thoughtIds.every((id) => s.sentThoughtIds.has(id));
    s.logTapTrace({
      traceType: "system2",
      action: isResend ? "resend" : "send",
      thoughtIds,
      thoughtId: thoughtIds.length === 1 ? thoughtIds[0] : undefined,
      text: clean,
      combined: thoughtIds.length > 1,
    });
    s.bumpUserActivity();
    s.apply({ isSending: true });
    s.apply({ heliosTurnMode: "idle" });
    s.apply({ error: "" });
    const userMessage: ChatMessage = { id: `u_${Date.now()}`, role: "user", content: clean, at: new Date().toISOString() };
    const nextMessages = [...s.messages, userMessage];
    s.apply({ messages: nextMessages });
    s.apply({ sentThoughtIds: (current) => new Set([...current, ...thoughtIds]) });
    s.apply({
      memoryThoughtIds: (current) => {
        const next = new Set(current);
        thoughtIds.forEach((id) => next.delete(id));
        return next;
      },
    });
    if (s.localOpening) {
      s.apply({ isSending: false });
      return;
    }
    try {
      const workCanvasScene = serializeTapWorkCanvasScene(s.workCanvasSceneRef.current);
      const response = await fetch(tapSessionRuntimePaths(s.kind).chat, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: s.sessionId,
          privateToken: s.privateToken,
          entryQueryParams: s.entryQueryParamsRef.current,
          tapSessionId: s.tapSessionIdRef.current,
          minutes: s.liveMinutes,
          thought: clean,
          messages: nextMessages,
          conversationLanguage: s.conversationLanguage,
          workCanvasScene,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(errorMessageFromBody(payload, "Could not get Verify response"));
      emitSessionPowHudEvents([{ toolName: "session-chat", toolAction: "chat_exchange" }]);
      const assistant: ChatMessage = { id: `a_${Date.now()}`, role: "assistant", content: payload.message, at: new Date().toISOString() };
      s.apply({ messages: (current) => [...current, assistant] });
    } catch (err) {
      s.apply({ error: err instanceof Error ? err.message : "Could not get Verify response" });
    } finally {
      s.apply({ isSending: false });
    }
  }

  async function sendCanvasAsk(input: {
    prompt: string;
    selectedElements?: readonly IleWorkCanvasElement[] | null;
    scene: TapWorkCanvasScene;
    kind?: string | null;
  }): Promise<{
    text: string;
    elements?: IleWorkCanvasSkeleton[] | null;
    origin?: { x?: number; y?: number } | null;
    raw?: string | null;
  }> {
    const s = current();
    const workCanvasScene = serializeTapWorkCanvasScene(input.scene);
    const chat = await postVerificationCanvasAsk(s, {
      prompt: input.prompt,
      workCanvasScene,
      scene: input.scene,
      canvasAskKind: input.kind ?? "ask",
    });
    const asked = ileWorkCanvasAskFromSessionChat({
      ok: chat.ok,
      message: chat.data.message,
      canvasElements: chat.data.canvasElements,
      raw: chat.data.raw,
      errorMessage: chat.errorMessage,
    });
    if (!chat.ok) throw new Error(asked.text || chat.errorMessage || "Could not get Verify response");
    emitSessionPowHudEvents([{ toolName: "session-chat", toolAction: "chat_exchange" }]);
    const content = asked.text.trim() || String(chat.data.message || "").trim() || "No reply";
    const parsed = parseTapXaiCanvasTurn(asked.raw || content);
    return {
      text: parsed.text || content,
      elements: asked.elements ?? parsed.elements,
      origin: asked.origin ?? parsed.origin,
      raw: asked.raw || content,
    };
  }

  async function sendCurrentTranscription() {
    const s = current();
    const text = tapHookFormingText(s.tapThoughtSpeech);
    if (!text) return;
    s.clearTranscriptionDisplay();
    await sendThought(text, []);
  }

  function retryMicrophone() {
    const s = current();
    if (s.phase !== "live") return;
    s.apply({ speechError: null });
    s.tapThoughtSpeech.retryMicrophone();
  }

  async function startSession(topic?: TapStartingTopic) {
    const s = current();

    s.isEndingRef.current = false;
    s.resetIdleTracking();
    s.resetSpeechTracking();
    s.apply({ heliosTurnMode: "idle" });
    s.apply({ isStartingSession: true });
    s.apply({ startingTopicId: topic?.id ?? null });
    const sessionMinutes = resolveTapLiveMinutes({ minutes: s.minutes });
    s.apply({ liveMinutes: sessionMinutes });
    s.apply({ error: "" });
    s.apply({ speechError: null });
    s.apply({ thoughts: [] });
    s.apply({ memoryThoughtIds: new Set() });
    s.apply({ sentThoughtIds: new Set() });
    s.apply({ sessionPurity: TAP_SESSION_PURITY_MAX });
    s.apply({ transcriptSilenceMs: 0 });
    s.apply({ sessionEndedImpure: false });
    s.autoStashInFlightRef.current = false;
    clearDialogueMessages(s.dialogueStorageKey);

    let started = false;
    try {
      if (s.localOpening) {
        const opening = localVerificationOpening({
          openingQuestion: topic?.openingQuestion,
        });
        if (!opening) throw new Error("Could not generate opening question");
        const existingId = String(s.tapSessionIdRef.current || s.sessionId || "").trim();
        const localId = existingId || `verification-${topic?.id || "question"}`;
        s.tapSessionIdRef.current = localId;
        if (s.localQuestionIdRef) {
          s.localQuestionIdRef.current = topic?.id ?? null;
        }
        s.apply({ tapSessionId: localId });
        if (s.kind === "verify") {
          const field = await loadSessionBranchField(
            verificationFieldPrepareInput({
              workspaceTitle: s.workspaceTitle,
              topics: s.startingTopics,
              topicId: topic?.id ?? null,
              sessionId: s.sessionId,
              tapSessionId: s.tapSessionIdRef.current,
              privateToken: s.privateToken,
              verificationToken: s.verificationToken,
              entryQueryParams: s.entryQueryParamsRef.current,
            }),
          );
          if (!sessionClockMayStart({ mode: "verification", fieldReady: field.ok })) {
            throw new Error(field.ok ? "The field could not be prepared." : field.error);
          }
        }
        const startedAtMs = Date.now();
        s.apply({ startedAt: startedAtMs });
        s.apply({ remainingSeconds: sessionMinutes * 60 });
        s.apply({
          messages: [
            {
              id: OPENING_MESSAGE_ID,
              role: "assistant",
              content: opening,
              at: new Date().toISOString(),
            },
          ],
        });
        s.resetIdleTracking();
        s.resetSpeechTracking();
        s.apply({ phase: "live" });
        started = true;
      } else {
      const { ok, payload } = await postTutoringSessionStart({
        sessionId: s.sessionId,
        privateToken: s.privateToken,
        entryQueryParams: s.entryQueryParamsRef.current,
        minutes: sessionMinutes,
        tapSessionId: s.tapSessionIdRef.current,
        openingQuestion: topic?.openingQuestion,
        topicId: topic?.id,
        topicTitle: topic?.title,
        conversationLanguage: s.conversationLanguage,
      }, s.kind);
      if (!ok) throw new Error(errorMessageFromBody(payload, "Could not start Verify session"));
      if (payload.tapSessionId) {
        s.tapSessionIdRef.current = String(payload.tapSessionId);
        s.apply({ tapSessionId: String(payload.tapSessionId) });
      }

      const openingQuestion = String(payload.openingQuestion || "").trim();
      if (!openingQuestion) throw new Error("Could not generate opening question");

      if (s.kind === "verify") {
        const field = await loadSessionBranchField(
          verificationFieldPrepareInput({
            workspaceTitle: s.workspaceTitle,
            topics: s.startingTopics,
            topicId: topic?.id ?? null,
            sessionId: s.sessionId,
            tapSessionId: s.tapSessionIdRef.current,
            privateToken: s.privateToken,
            verificationToken: s.verificationToken,
            entryQueryParams: s.entryQueryParamsRef.current,
          }),
        );
        if (!sessionClockMayStart({ mode: "verification", fieldReady: field.ok })) {
          throw new Error(field.ok ? "The field could not be prepared." : field.error);
        }
      }
      const startedAtMs = Date.now();
      s.apply({ startedAt: startedAtMs });
      s.apply({ remainingSeconds: sessionMinutes * 60 });
      s.apply({
        messages: [
          {
            id: OPENING_MESSAGE_ID,
            role: "assistant",
            content: openingQuestion,
            at: new Date().toISOString(),
          },
        ],
      });
      s.resetIdleTracking();
      s.resetSpeechTracking();
      s.apply({ phase: "live" });
      started = true;
      }
    } catch (err) {
      s.tapThoughtSpeech.pauseLiveSpeech();
      s.apply({ error: err instanceof Error ? err.message : "Could not start Verify session" });
    } finally {
      s.apply({ isStartingSession: false });
    }
    return { ok: started };
  }

  function restartBriefingFlow() {
    const s = current();
    s.isEndingRef.current = false;
    s.apply({ sessionEndedImpure: false });
    s.apply({ resultsError: "" });
    s.apply({ error: "" });
    s.apply({ messages: [] });
    s.apply({ thoughts: [] });
    s.apply({ interimText: "" });
    s.apply({ crystallizableText: "" });
    s.apply({ memoryThoughtIds: new Set() });
    s.apply({ sentThoughtIds: new Set() });
    s.apply({ editingTranscription: null });
    s.apply({ heliosTurnMode: "idle" });
    s.apply({ sessionPurity: TAP_SESSION_PURITY_MAX });
    s.apply({ transcriptSilenceMs: 0 });
    s.apply({ startedAt: null });
    s.apply({ remainingSeconds: 0 });
    s.apply({ liveMinutes: s.minutes });
    s.autoStashInFlightRef.current = false;
    s.resetIdleTracking();
    s.resetSpeechTracking();
    clearDialogueMessages(s.dialogueStorageKey);
    s.apply({ startingTopicId: null });
    s.apply({ phase: "briefing" });
  }

  async function endSession(options?: { impure?: boolean }) {
    const s = current();
    if (s.isEndingRef.current) return;
    s.isEndingRef.current = true;
    const impure = options?.impure === true;
    s.apply({ sessionEndedImpure: impure });
    s.flushSpeechSegment();
    s.resetIdleTracking();
    s.resetSpeechTracking();
    s.apply({ heliosTurnMode: "idle" });
    if (!impure) {
      s.flushFinalBuffer();
    } else {
      s.clearTranscriptionDisplay();
    }
    await s.flushPendingPow?.();
    s.apply({ phase: "saving" });
    s.tapThoughtSpeech.pauseLiveSpeech();
    const snapshot = s.policyRef?.current;
    const policy = snapshot?.model ? { model: snapshot.model, sequence: snapshot.sequence } : null;
    if (s.localOpening) {
      try {
        const prompt = s.messages
          .map((message) => String(message.content || "").trim())
          .filter(Boolean)
          .join("\n\n");
        let sessionSaved = false;
        if (s.tapSessionIdRef.current && s.privateToken) {
          const elapsedSeconds = s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1000) : 0;
          const saveTranscript = s.audioEnforced === true;
          const transcript = saveTranscript
            ? s.messages.map((message) => ({
                role: message.role,
                text: message.content,
                at: message.at,
              }))
            : [];
          const complete = await postTutoringSessionComplete(
            {
              sessionId: s.sessionId,
              privateToken: s.privateToken,
              entryQueryParams: s.entryQueryParamsRef.current,
              tapSessionId: s.tapSessionIdRef.current,
              transcript,
              saveTranscript,
              durationSeconds: elapsedSeconds,
              requestedDurationSeconds: s.liveMinutes * 60,
              sessionQuality: impure ? "impure" : "pure",
              impure,
            },
            s.kind,
          ).catch(() => null);
          sessionSaved = Boolean(complete?.ok);
          if (saveTranscript) {
            emitSessionPowHudEvents([
              {
                toolName: "transcript",
                toolAction: impure ? "complete_impure" : "complete",
                metadata: {
                  duration_seconds: elapsedSeconds,
                  session_quality: impure ? "impure" : "pure",
                },
              },
            ]);
          }
        }
        try {
          await s.onLocalProof?.({
            prompt,
            practice: false,
            questionId: s.localQuestionIdRef?.current ?? null,
            policy,
          });
        } catch (err) {
          // Complete already marked the session done. A Failed to fetch from the
          // public results upload must not show "Could not end Verify session".
          if (!sessionSaved) throw err;
        }
        releaseSessionLocalMemory(s.sessionId);
            s.apply({ phase: "results" });
      } catch (err) {
        s.isEndingRef.current = false;
        const message = err instanceof Error ? err.message : "Could not store proof of work";
        s.apply({ error: message });
        s.apply({ resultsError: message });
        s.apply({ phase: "error" });
      }
      return;
    }
    try {
      const durationSeconds = s.startedAt ? Math.floor((Date.now() - s.startedAt) / 1000) : 0;
      const transcript = s.messages.map((message) => ({ role: message.role, text: message.content, at: message.at }));
      const safeTranscript =
        transcript.length > 0
          ? transcript
          : [{ role: "assistant", text: "Verify session", at: new Date().toISOString() }];
      const { ok, payload } = await postTutoringSessionComplete({
        sessionId: s.sessionId,
        privateToken: s.privateToken,
        entryQueryParams: s.entryQueryParamsRef.current,
        tapSessionId: s.tapSessionIdRef.current,
        transcript: safeTranscript,
        durationSeconds,
        requestedDurationSeconds: s.liveMinutes * 60,
        sessionQuality: impure ? "impure" : "pure",
        impure,
      }, s.kind);
      if (!ok) throw new Error(errorMessageFromBody(payload, "Could not save Verify session"));
      releaseSessionLocalMemory(s.sessionId);

      if (impure) {
            s.apply({ phase: "results" });
        return;
      }
      // Verify End session and time-up score in place. TAP may still leave the page.
      if (s.kind === "verify") {
            s.apply({ phase: "results" });
        return;
      }
      // Private session links: thank-you only (no redirect / results scorecard).
      // Scores are never auto-run on session end.
      if (s.privateToken) {
            s.apply({ phase: "results" });
        return;
      }

      const resolvedPostSession = (payload.postSession as TapPostSessionMode) || s.postSession;
      const resolvedRedirectUrl =
        typeof payload.redirectUrl === "string" ? payload.redirectUrl : s.configuredRedirectUrl;

      if (resolvedPostSession === "show_results") {
            s.apply({ phase: "results" });
        return;
      }
      if (resolvedPostSession === "redirect_url" && resolvedRedirectUrl) {
        window.location.href = resolvedRedirectUrl;
        return;
      }
      s.router.push(getIlePostSessionPath());
    } catch (err) {
      s.apply({ error: err instanceof Error ? err.message : "Could not save Verify session" });
      s.apply({ phase: "error" });
      s.isEndingRef.current = false;
    }
  }

  return {
    sendThought,
    sendCanvasAsk,
    sendCurrentTranscription,
    retryMicrophone,
    startSession,
    restartBriefingFlow,
    endSession,
  };
}
