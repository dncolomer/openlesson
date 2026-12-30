"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { type HeliosTurnMode } from "@/components/thought-ui/ThoughtUi";
import { ImDoneAnsweringControl } from "@/components/thought-ui/ImDoneAnsweringButton";

const UnsysCanvasHost = dynamic(
  () => import("@/components/unsys-canvas/unsys-canvas-host").then((mod) => mod.UnsysCanvasHost),
  { ssr: false },
);
import { SessionBranchFieldBoundary } from "@/components/session-view/session-branch-prepare";
import { SessionPolicyBridge, type SessionPolicySnapshot } from "@/components/session-view/session-policy-context";
import { emitSessionPowHudEvents } from "@/lib/session-pow-log";
import { ThoughtMemoryPanel } from "@/components/thought-ui/ThoughtMemoryPanel";
import { ThoughtEditPanel } from "@/components/thought-ui/ThoughtEditPanel";
import {
  TAP_IM_DONE_CONFIRM_BODY,
  TAP_IM_DONE_CONFIRM_CANCEL,
  TAP_IM_DONE_CONFIRM_CONFIRM,
  TAP_IM_DONE_CONFIRM_TITLE,
} from "@/lib/verify-session/verify-session-thought-memory";
import { PracticeVoiceChallenge } from "@/components/PracticeVoiceChallenge";
import { SessionOnboardingGuide } from "@/components/SessionOnboardingGuide";
import {
  releaseVoiceChallengeStartLatch,
  scoredTapBriefingStep,
  voiceChallengeStartSucceeded,
} from "@/lib/practice-voice-challenge";
import { TapStartingTopicCards } from "@/components/TapStartingTopicCards";
import { TapBriefingConfig } from "@/components/TapBriefingConfig";
import { ProductFlowSetupScreen } from "@/components/session-view/product-flow-setup-screen";
import type { AestheticPackage } from "@/lib/aesthetics";
import { SessionFinishedScreen } from "@/components/session-view/session-finished-screen";
import { SessionPolicyScoreResult } from "@/components/session-view/session-policy-score-result";
import { IleStartLoading } from "@/components/session-view/session-start-loading";
import { SessionPageLoading } from "@/components/session-view/session-page-loading";
import { verificationFieldPrepareInput } from "@/lib/session-branch-prepare";
import { policyScoreFromSnapshot } from "@/lib/session-policy-score";
import { SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS } from "@/lib/session-sidebar";
import { sessionCanvasExcalidrawChrome } from "@/lib/session-sidebar-style";
import { useSessionSidebarStyle } from "@/lib/use-session-sidebar-style";

import { TapLiveClock } from "@/components/verify-session/verify-live-clock";
import { TapThoughtButton } from "@/components/verify-session/verify-thought-button";
import { TapAestheticSection } from "@/components/verify-session/verify-aesthetic-section";
import { AssignmentPanel } from "@/components/session-view/assignment-panel";
import { SessionTopicCardTimerProvider, SessionTopicChapter } from "@/components/session-view/work-canvas-dock-bar";
import {
  sessionAssignmentFinishFromCommands,
  sessionAssignmentFrom,
} from "@/lib/session-assignment";
import { TapSessionSignals } from "@/components/session-view/session-signals";
import { SessionStartBackButton } from "@/components/session-view/session-start-back-button";
import { FLOW_END_KICKERS } from "@/lib/session-stage-progress";
import type { TapProductKind } from "@/lib/verify-session/verify-session-runtime";
import type { FlowEnforcedChannels } from "@/lib/flow-channels";
import {
  DIGITAL_CANVAS_POW_MODEL_ID,
  DIGITAL_CANVAS_POW_MODEL_V1,
  isPowActionBatched,
  PowEventBatcher,
} from "@/lib/pow-models";
import {
  buildCanvasMermaidDocumentUploadItem,
  canvasSnapshotContentHash,
  FlowCanvasCaptureClock,
  logDiedBeforeFirstSnapshot,
} from "@/lib/work-canvas/flow-canvas-capture";
import {
  coerceSpokenLocale,
  toSpeechBcp47,
  type SpokenLocale,
} from "@/lib/tutoring-languages";
import type { TapStartingTopic } from "@/lib/verify-session/verify-session-brief";
import {
  studentCanvasCommandActor,
  type PowParticipantIdentity,
} from "@/lib/session-participant-identity";
import {
  type Phase,
  type Thought,
  type TapChatMessage as ChatMessage,
  normalize,
} from "@/lib/verify-session/verify-session-client-helpers";
import {
  applyTapAssistantTurnsToWorkCanvas,
  applyTapHeliosReplyToWorkCanvas,
  tapWorkCanvasOpeningLiveSeed,
  buildTapWorkCanvasActionUploadItem,
  emptyTapWorkCanvasScene,
  serializeTapWorkCanvasScene,
  tapHeliosCanvasBusy,
  tapWorkCanvasBoardId,
  tapWorkCanvasShouldAcceptSceneUpdate,
  beaconTapWorkCanvasPow,
  uploadTapWorkCanvasPow,
} from "@/lib/verify-session/verify-session-canvas";
import type { IleWorkCanvasPowEvent } from "@/lib/work-canvas/work-canvas-pow";
import {
  buildUnsysCanvasCommandUserMessage,
  type UnsysCanvasAskKind,
  type UnsysCanvasElement,
  type UnsysCanvasScene,
} from "unsys-canvas/core";
import {
  ileWorkCanvasLiveApply,
  type IleWorkCanvasAskKind,
  type IleWorkCanvasElement,
  type IleWorkCanvasFiles,
  type IleWorkCanvasScene,
  type IleWorkCanvasSkeleton,
} from "@/lib/work-canvas/work-canvas";
import type { MutableRefObject } from "react";
import type { ProblemCommandsConfig } from "@/lib/extended-commands/types";

type Translate = (key: string, vars?: Record<string, string | number>) => string;

export function TapScorePhases(props: {
  phase: Phase;
  bgImage: string | null;
  t: Translate;
  workspaceTitle: string;
  flowName?: string | null;
  minutes: number;
  setMinutes: (n: number) => void;
  conversationLanguage: SpokenLocale;
  setConversationLanguage: (locale: SpokenLocale) => void;
  privateToken?: string;
  kind?: TapProductKind;
  /** Public verification flow. Workspace verification uses the session instead. */
  verificationToken?: string | null;
  exactProblemOnCanvas?: boolean;
  openingCanvasScene?: IleWorkCanvasScene | null;
  canvasProblem?: string | null;
  commandsConfig?: ProblemCommandsConfig | null;
  restrictBuiltinCatalog?: boolean;
  audioEnforced?: boolean;
  enforcedChannels?: FlowEnforcedChannels;
  getLiveTranscript?: () => string;
  onDictateActive?: (active: boolean) => void;
  policyRef?: MutableRefObject<SessionPolicySnapshot>;
  durationLocked: boolean;
  aestheticPackages: AestheticPackage[];
  aestheticsLoading: boolean;
  selectedAestheticId: string | null;
  selectedAesthetic: AestheticPackage | undefined;
  onSelectAesthetic: (id: string) => void;
  isStartingSession: boolean;
  startingTopics: TapStartingTopic[];
  startingTopicId: string | null;
  topicsError: string;
  error: string;
  startSession: (topic?: TapStartingTopic) => void;
  participantIdentity: PowParticipantIdentity | null;
  learnerActorId?: string | null;
  learnerDisplayName?: string | null;
  lastAssistantTurn: ChatMessage | null;
  messages: ChatMessage[];
  isSending: boolean;
  heliosTurnMode: HeliosTurnMode;
  userInitial: string;
  remainingSeconds: number;
  /** Helios/XAI is answering. The countdown stays put and shows a pause icon. */
  clockPaused?: boolean;
  sessionPurity: number;
  crystallizableText: string;
  showEndSession: boolean;
  endSession: () => void;
  speechError: string | null;
  speechSupported: boolean | null;
  isListening: boolean;
  transcriptSilenceMs: number;
  retryMicrophone: () => void;
  sendCurrentTranscription: () => void;
  stashCurrentTranscription: () => void;
  beginEditTranscription: () => void;
  stashedThoughts: Thought[];
  sendThought: (text: string, thoughtIds: string[]) => void;
  onEditThought: (thought: Thought, nextText: string) => void;
  onDeleteThought: (thought: Thought) => void;
  thoughtHistory: Thought[];
  onBackToWorkspace?: () => void;
  sessionId?: string;
  resultsError: string;
  sessionEndedImpure: boolean;
  setPhase: (phase: Phase) => void;
  editingTranscription: { draft: string; originalText: string } | null;
  setEditingTranscription: (
    next:
      | { draft: string; originalText: string }
      | null
      | ((current: { draft: string; originalText: string } | null) => {
          draft: string;
          originalText: string;
        } | null),
  ) => void;
  clearTranscriptionDisplay: () => void;
  tapSessionId?: string | null;
  entryQueryParams?: Record<string, string | string[]>;
  workCanvasSceneRef: MutableRefObject<IleWorkCanvasScene | null>;
  flushPendingPowRef?: MutableRefObject<() => Promise<void>>;
  sendCanvasAsk: (input: {
    prompt: string;
    selectedElements?: readonly IleWorkCanvasElement[] | null;
    scene: IleWorkCanvasScene;
    kind?: string | null;
  }) => Promise<{
    text: string;
    elements?: IleWorkCanvasSkeleton[] | null;
    origin?: { x?: number; y?: number } | null;
  }>;
  onLearnerWaitChange?: (wait: { canvasLoading: boolean; waitingForXaiReply: boolean }) => void;
  onImDoneBusyChange?: (busy: boolean) => void;
}) {
  const {
    phase,
    bgImage,
    t,
    workspaceTitle,
    flowName = null,
    minutes,
    setMinutes,
    conversationLanguage,
    setConversationLanguage,
    privateToken,
    kind = "scored",
    verificationToken = null,
    exactProblemOnCanvas = false,
    openingCanvasScene = null,
    canvasProblem = null,
    commandsConfig = null,
    restrictBuiltinCatalog = false,
    durationLocked,
    aestheticPackages,
    aestheticsLoading,
    selectedAestheticId,
    selectedAesthetic,
    onSelectAesthetic,
    isStartingSession,
    startingTopics,
    startingTopicId,
    topicsError,
    error,
    startSession,
    participantIdentity,
    learnerActorId = null,
    learnerDisplayName = null,
    lastAssistantTurn,
    messages,
    isSending,
    remainingSeconds,
    clockPaused = false,
    crystallizableText,
    showEndSession,
    endSession,
    speechError: _speechError,
    speechSupported: _speechSupported,
    isListening,
    retryMicrophone: _retryMicrophone,
    stashCurrentTranscription: _stashCurrentTranscription,
    stashedThoughts,
    sendThought,
    onEditThought,
    onDeleteThought,
    thoughtHistory,
    onBackToWorkspace,
    sessionId,
    resultsError,
    sessionEndedImpure,
    setPhase,
    editingTranscription,
    setEditingTranscription,
    clearTranscriptionDisplay,
    tapSessionId,
    entryQueryParams,
    workCanvasSceneRef,
    flushPendingPowRef,
    sendCanvasAsk,
    onLearnerWaitChange,
    onImDoneBusyChange,
    audioEnforced = false,
    enforcedChannels,
    getLiveTranscript,
    onDictateActive,
  } = props;

  const sessionSidebarStyle = useSessionSidebarStyle();
  const openingCanvasChrome = sessionCanvasExcalidrawChrome(sessionSidebarStyle.canvas);
  const liveTopicChapter = (
    <SessionTopicChapter
      id={startingTopicId || "topic"}
      keyword={
        startingTopics.find((topic) => topic.id === startingTopicId)?.title ||
        workspaceTitle ||
        "Topic"
      }
    />
  );
  const assignment = sessionAssignmentFrom({
    title: flowName || workspaceTitle,
    problem:
      canvasProblem ||
      startingTopics.find((topic) => topic.id === startingTopicId)?.openingQuestion ||
      startingTopics.find((topic) => topic.id === startingTopicId)?.title ||
      "",
  });
  const assignmentFinish = sessionAssignmentFinishFromCommands({
    commandsConfig,
    finishAction: "end_session",
  }).hint;

  const [pendingStart, setPendingStart] = useState<{ topic: TapStartingTopic } | null>(null);
  const passGuard = useRef(false);
  const [challengeAttempt, setChallengeAttempt] = useState(0);
  const [workCanvasScene, setWorkCanvasScene] = useState<IleWorkCanvasScene>(() =>
    emptyTapWorkCanvasScene(),
  );
  const [canvasApplyElements, setCanvasApplyElements] = useState<IleWorkCanvasElement[]>([]);
  const [canvasApplyFiles, setCanvasApplyFiles] = useState<IleWorkCanvasFiles>({});
  const [canvasApplyNonce, setCanvasApplyNonce] = useState(0);
  const [canvasSeedNonce, setCanvasSeedNonce] = useState(0);
  const sceneRef = useRef(workCanvasScene);
  const appliedAssistantIdsRef = useRef<Set<string>>(new Set());

  const syncScene = useCallback(
    (next: IleWorkCanvasScene) => {
      sceneRef.current = next;
      workCanvasSceneRef.current = next;
      setWorkCanvasScene(next);
    },
    [workCanvasSceneRef],
  );

  useEffect(() => {
    sceneRef.current = workCanvasScene;
    workCanvasSceneRef.current = workCanvasScene;
  }, [workCanvasScene, workCanvasSceneRef]);

  useEffect(() => {
    if (phase !== "briefing") {
      setPendingStart(null);
      passGuard.current = false;
    }
  }, [phase]);

  function chooseTopic(topic: TapStartingTopic) {
    const step = scoredTapBriefingStep({
      choice: "topic",
      challengePassed: false,
      audioEnforced,
    });
    if (step === "challenge" || step === "live") setPendingStart({ topic });
  }

  function passTapChallenge() {
    if (!pendingStart || passGuard.current) return;
    const step = scoredTapBriefingStep({
      choice: "topic",
      challengePassed: true,
    });
    if (step !== "live") return;
    passGuard.current = true;
    const run = startSession(pendingStart.topic);
    void Promise.resolve(run).then((result) => {
      const release = releaseVoiceChallengeStartLatch({
        startSucceeded: voiceChallengeStartSucceeded(result),
      });
      if (!release.release) return;
      passGuard.current = false;
      setChallengeAttempt((attempt) => attempt + 1);
    });
  }

  const briefingStep = scoredTapBriefingStep({
    choice: pendingStart ? "topic" : null,
    challengePassed: false,
    audioEnforced,
  });

  useEffect(() => {
    if (phase !== "briefing" || briefingStep !== "live" || !pendingStart) return;
    if (passGuard.current) return;
    passGuard.current = true;
    const run = startSession(pendingStart.topic);
    void Promise.resolve(run).then((result) => {
      const release = releaseVoiceChallengeStartLatch({
        startSucceeded: voiceChallengeStartSucceeded(result),
      });
      if (!release.release) return;
      passGuard.current = false;
      setChallengeAttempt((attempt) => attempt + 1);
    });
  }, [briefingStep, pendingStart, phase, startSession]);

  useEffect(() => {
    if (phase !== "live") {
      appliedAssistantIdsRef.current = new Set();
      const empty = emptyTapWorkCanvasScene();
      syncScene(empty);
      setCanvasApplyElements([]);
      setCanvasApplyFiles({});
      setCanvasSeedNonce(0);
    }
  }, [phase, syncScene]);

  useEffect(() => {
    if (phase !== "live" || kind !== "verify") return;
    const boardEmpty = !sceneRef.current.elements.some((el) => !el.isDeleted);
    if (!boardEmpty) return;
    const problem = exactProblemOnCanvas ? String(canvasProblem || "").trim() : "";
    if (!openingCanvasScene && !problem) return;
    const seeded = tapWorkCanvasOpeningLiveSeed(
      emptyTapWorkCanvasScene(),
      [],
      problem || null,
      openingCanvasScene,
      openingCanvasChrome,
    );
    syncScene(seeded.scene);
    setCanvasApplyElements(seeded.applyElements);
    setCanvasApplyFiles(seeded.applyFiles);
    setCanvasApplyNonce((n) => n + 1);
    setCanvasSeedNonce((n) => n + 1);
  }, [
    canvasProblem,
    exactProblemOnCanvas,
    kind,
    openingCanvasChrome,
    openingCanvasScene,
    phase,
    syncScene,
  ]);

  const heliosBusy = tapHeliosCanvasBusy({
    isSending,
    isStartingSession,
    hasAssistantTurn: Boolean(lastAssistantTurn),
  });

  useEffect(() => {
    if (phase !== "live") return;
    const assistantTurns = (messages ?? []).filter(
      (message) => message.role === "assistant" && String(message.content || "").trim(),
    );
    if (!assistantTurns.length) return;
    const missing = assistantTurns.filter((turn) => !appliedAssistantIdsRef.current.has(turn.id));
    if (!missing.length) return;
    const boardEmpty = !sceneRef.current.elements.some((el) => !el.isDeleted);
    const prevIds = new Set(sceneRef.current.elements.map((el) => el.id));
    const firstAssistantId = assistantTurns[0]?.id;
    const openingAlreadyPlaced = !boardEmpty;
    const laterMissing =
      openingAlreadyPlaced && kind === "verify"
        ? missing.filter((turn) => turn.id !== firstAssistantId)
        : missing;
    if (!laterMissing.length) {
      for (const turn of missing) appliedAssistantIdsRef.current.add(turn.id);
      return;
    }
    const next =
      boardEmpty && missing.length === assistantTurns.length
        ? kind === "verify"
          ? tapWorkCanvasOpeningLiveSeed(
              emptyTapWorkCanvasScene(),
              assistantTurns,
              exactProblemOnCanvas ? canvasProblem : null,
              openingCanvasScene,
              openingCanvasChrome,
            ).scene
          : applyTapAssistantTurnsToWorkCanvas(emptyTapWorkCanvasScene(), assistantTurns)
        : openingAlreadyPlaced && kind === "verify"
          ? laterMissing.reduce(
              (scene, turn) =>
                applyTapHeliosReplyToWorkCanvas(scene, turn.content, null, turn.id),
              sceneRef.current,
            )
          : applyTapHeliosReplyToWorkCanvas(
              sceneRef.current,
              lastAssistantTurn?.content,
              null,
              lastAssistantTurn?.id,
            );
    for (const turn of assistantTurns) appliedAssistantIdsRef.current.add(turn.id);
    const added = next.elements.filter((el) => !prevIds.has(el.id));
    if (!added.length && !boardEmpty) return;
    const apply = ileWorkCanvasLiveApply(next);
    syncScene(next);
    setCanvasApplyElements(added.length ? added : apply.elements);
    setCanvasApplyFiles(apply.files);
    setCanvasApplyNonce((n) => n + 1);
    if (boardEmpty) setCanvasSeedNonce((n) => n + 1);
  }, [
    canvasProblem,
    exactProblemOnCanvas,
    openingCanvasScene,
    openingCanvasChrome,
    kind,
    lastAssistantTurn?.id,
    lastAssistantTurn?.content,
    messages,
    phase,
    syncScene,
  ]);

  const snapshotClockRef = useRef(new FlowCanvasCaptureClock());
  const snapshotInFlightRef = useRef(false);

  const uploadPowContextRef = useRef({
    sessionId,
    privateToken,
    tapSessionId,
    entryQueryParams,
    kind,
  });
  uploadPowContextRef.current = {
    sessionId,
    privateToken,
    tapSessionId,
    entryQueryParams,
    kind,
  };

  const powBatcherRef = useRef<PowEventBatcher | null>(null);
  const pendingPowUploadsRef = useRef<Set<Promise<unknown>>>(new Set());
  const activeBatchSessionKey = String(tapSessionId || sessionId || "").trim();

  const trackPowUpload = useCallback((upload: Promise<unknown>) => {
    pendingPowUploadsRef.current.add(upload);
    void upload.finally(() => {
      pendingPowUploadsRef.current.delete(upload);
    });
  }, []);

  const captureBoardSnapshot = useCallback(
    async (trigger: "first" | "periodic" | "end", options?: { beacon?: boolean }) => {
      const sessionKey = String(tapSessionId || sessionId || "").trim();
      if (!sessionKey) return;
      const clock = snapshotClockRef.current;
      if (trigger !== "end" && snapshotInFlightRef.current) return;
      if (trigger === "end") {
        if (!clock.shouldForceEnd()) return;
      } else if (clock.shouldCapture() !== trigger) {
        return;
      }
      snapshotInFlightRef.current = true;
      try {
        const stats = clock.stats();
        const draft = buildCanvasMermaidDocumentUploadItem(sessionKey, sceneRef.current, {
          actionCount: stats.actionCount,
          trigger,
        });
        const hash = await canvasSnapshotContentHash(draft.payload);
        if (clock.shouldSkipHash(hash)) {
          clock.markAttempt(hash, Date.now(), false);
          return;
        }
        const item = buildCanvasMermaidDocumentUploadItem(sessionKey, sceneRef.current, {
          actionCount: stats.actionCount,
          trigger,
          contentHash: hash,
        });
        emitSessionPowHudEvents([
          {
            toolName: "canvas",
            toolAction: "canvas_document",
            metadata: {
              action_count: stats.actionCount,
              trigger,
            },
          },
        ]);
        if (options?.beacon) {
          const sent = beaconTapWorkCanvasPow({
            sessionId,
            privateToken,
            tapSessionId,
            entryQueryParams,
            practice: false,
            kind,
            item,
          });
          if (sent) {
            clock.markAttempt(hash, Date.now(), true);
            return;
          }
        }
        const upload = uploadTapWorkCanvasPow({
          sessionId,
          privateToken,
          tapSessionId,
          entryQueryParams,
          practice: false,
          kind,
          item,
        });
        trackPowUpload(upload);
        const result = await upload;
        if (result.ok) clock.markAttempt(hash, Date.now(), true);
      } finally {
        snapshotInFlightRef.current = false;
      }
    },
    [
      entryQueryParams,
      kind,
      privateToken,
      sessionId,
      tapSessionId,
      trackPowUpload,
    ],
  );

  if (flushPendingPowRef) {
    flushPendingPowRef.current = async () => {
      await captureBoardSnapshot("end");
      powBatcherRef.current?.flush();
      const pending = [...pendingPowUploadsRef.current];
      if (pending.length) await Promise.allSettled(pending);
    };
  }

  useEffect(() => {
    if (phase !== "live" || !activeBatchSessionKey) {
      powBatcherRef.current?.dispose();
      powBatcherRef.current = null;
      return;
    }
    const batcher = new PowEventBatcher({
      sessionId: activeBatchSessionKey,
      model: DIGITAL_CANVAS_POW_MODEL_V1,
      onFlush: (item) => {
        const ctx = uploadPowContextRef.current;
        trackPowUpload(
          uploadTapWorkCanvasPow({
            sessionId: ctx.sessionId,
            privateToken: ctx.privateToken,
            tapSessionId: ctx.tapSessionId,
            entryQueryParams: ctx.entryQueryParams,
            practice: false,
            kind: ctx.kind,
            item,
          }),
        );
      },
    });
    powBatcherRef.current = batcher;

    const flushOnHide = () => {
      if (document.visibilityState === "hidden") batcher.flush();
    };
    const flushOnPageHide = () => {
      const clock = snapshotClockRef.current;
      if (clock.hasBoardActivity() && !clock.hasFirstSnapshot()) {
        logDiedBeforeFirstSnapshot({
          sessionId: activeBatchSessionKey,
          actionCount: clock.stats().actionCount,
        });
      }
      void captureBoardSnapshot("end", { beacon: true });
      batcher.flush();
    };
    const tickSnapshots = () => {
      const trigger = snapshotClockRef.current.shouldCapture();
      if (trigger) void captureBoardSnapshot(trigger);
    };
    document.addEventListener("visibilitychange", flushOnHide);
    window.addEventListener("pagehide", flushOnPageHide);
    const interval = window.setInterval(tickSnapshots, 1000);

    return () => {
      document.removeEventListener("visibilitychange", flushOnHide);
      window.removeEventListener("pagehide", flushOnPageHide);
      window.clearInterval(interval);
      batcher.dispose();
      if (powBatcherRef.current === batcher) {
        powBatcherRef.current = null;
      }
    };
  }, [phase, activeBatchSessionKey, trackPowUpload, captureBoardSnapshot]);

  const handleCanvasPowActions = useCallback(
    (events: IleWorkCanvasPowEvent[]) => {
      const sessionKey = String(tapSessionId || sessionId || "").trim();
      if (!sessionKey) return;
      // Classified canvas events always upload under the active PoW model.
      // High-frequency events (pan/zoom/hover/keystroke_cadence) are batched.
      let discreteCount = 0;
      let batchedCount = 0;
      for (const event of events) {
        if (isPowActionBatched(event.toolAction, DIGITAL_CANVAS_POW_MODEL_V1) && powBatcherRef.current) {
          powBatcherRef.current.enqueue({
            action: event.toolAction,
            metadata: { ...event.metadata, product: "tap", pow_model: DIGITAL_CANVAS_POW_MODEL_ID },
          });
          batchedCount += 1;
          continue;
        }
        discreteCount += 1;
        const item = buildTapWorkCanvasActionUploadItem(sessionKey, {
          ...event,
          metadata: { ...event.metadata, product: "tap", pow_model: DIGITAL_CANVAS_POW_MODEL_ID },
        });
        if (!item) continue;
        trackPowUpload(
          uploadTapWorkCanvasPow({
            sessionId,
            privateToken,
            tapSessionId,
            entryQueryParams,
            practice: false,
            kind,
            item,
          }),
        );
      }
      if (batchedCount) snapshotClockRef.current.noteBoardActivity();
      snapshotClockRef.current.note(discreteCount);
      const trigger = snapshotClockRef.current.shouldCapture();
      if (trigger) void captureBoardSnapshot(trigger);
    },
    [
      captureBoardSnapshot,
      entryQueryParams,
      kind,
      privateToken,
      sessionId,
      tapSessionId,
      trackPowUpload,
    ],
  );

  const handleSceneChange = useCallback(
    (data: { elements: unknown[]; appState: unknown; files: unknown }) => {
      const scene = serializeTapWorkCanvasScene(data);
      if (!tapWorkCanvasShouldAcceptSceneUpdate(sceneRef.current, scene)) return;
      sceneRef.current = scene;
      workCanvasSceneRef.current = scene;
      setWorkCanvasScene(scene);
    },
    [workCanvasSceneRef],
  );

  const handleAskSelected = useCallback(
    async (input: {
      prompt: string;
      selectedElements: IleWorkCanvasElement[];
      scene: IleWorkCanvasScene;
      kind?: IleWorkCanvasAskKind;
    }) => {
      // Command prompts (including Run and Questions) come from the unsys-canvas registry.
      const userText = buildUnsysCanvasCommandUserMessage({
        kind: input.kind as UnsysCanvasAskKind | undefined,
        prompt: input.prompt,
        selectedElements: input.selectedElements as unknown as UnsysCanvasElement[],
        scene: input.scene as unknown as UnsysCanvasScene,
        workspace: { workspaceTitle },
      });
      return sendCanvasAsk({
        prompt: userText,
        selectedElements: input.selectedElements,
        scene: input.scene,
        kind: input.kind,
      });
    },
    [sendCanvasAsk, workspaceTitle],
  );

  const verificationField = verificationFieldPrepareInput({
    workspaceTitle,
    topics: startingTopics,
    topicId: startingTopicId,
    sessionId,
    tapSessionId,
    privateToken,
    verificationToken,
    entryQueryParams,
  });
  const _verificationTitle = verificationField.chapterTitle || "This topic";
  const _verificationBrief = verificationField.chapterBrief || "";
  const policyScore = policyScoreFromSnapshot(props.policyRef?.current);

  return (
    <main className="relative flex h-screen min-h-0 flex-col overflow-hidden bg-[#0b0b0b] text-white selection:bg-zinc-700">
      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col overflow-hidden">
        {phase === "briefing" && isStartingSession ? (
          kind === "verify" ? (
            <SessionPageLoading>
              <IleStartLoading t={t} fieldStatus="preparing" />
            </SessionPageLoading>
          ) : (
            <SessionPageLoading message={t("session.startLoading")} />
          )
        ) : null}

        {phase === "briefing" && !isStartingSession && briefingStep === "challenge" && pendingStart ? (
          <section
            className="relative flex min-h-0 flex-1 items-center justify-center bg-[#0b0b0b] px-6"
            data-tap-voice-challenge=""
            data-tap-briefing-step="challenge"
          >
            <div className="w-full max-w-xl">
              <PracticeVoiceChallenge
                key={challengeAttempt}
                onPass={passTapChallenge}
                lang={toSpeechBcp47(conversationLanguage)}
              />
              {error ? (
                <p className="mt-4 text-center text-sm text-red-300">{error}</p>
              ) : null}
            </div>
          </section>
        ) : null}

        {phase === "briefing" && !isStartingSession && briefingStep === "pick" && (
          kind === "verify" ? (
          <div data-tap-briefing-layout="sections" data-tap-briefing-step="pick" className="flex min-h-0 flex-1 flex-col">
            <ProductFlowSetupScreen
              t={t}
              title={FLOW_END_KICKERS.verify}
              tutoringLanguage={conversationLanguage}
              onTutoringLanguageChange={(locale) =>
                setConversationLanguage(coerceSpokenLocale(locale))
              }
              aestheticPackages={aestheticPackages}
              selectedAesthetic={selectedAesthetic}
              selectedAestheticId={selectedAestheticId}
              onSelectAesthetic={onSelectAesthetic}
              aestheticsLoading={aestheticsLoading}
              isPreparing={isStartingSession}
              planError={error || topicsError || null}
              onConfirm={() => {
                const topic = startingTopics[0];
                if (topic) chooseTopic(topic);
              }}
              onBackToWorkspace={onBackToWorkspace}
              audioEnforced={audioEnforced}
            />
          </div>
          ) : (
          <section className="relative flex min-h-0 flex-1" data-tap-briefing-layout="sections" data-tap-briefing-step="pick">
            <div className="grid h-full min-h-0 w-full flex-1 lg:grid-cols-2">
                  <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[#0b0b0b] lg:border-r lg:border-neutral-800/60">
                    <SessionOnboardingGuide
                      variant="tap"
                      language={conversationLanguage}
                      omitIntroSlide
                      hideStep3Quote
                      audioEnforced={audioEnforced}
                      renderStep3Action={() => (
                        <>
                          <TapStartingTopicCards
                            topics={startingTopics}
                            isStarting={isStartingSession}
                            startingTopicId={startingTopicId}
                            onStartTopic={chooseTopic}
                            loadingLabel={t("tap.briefing.topicsLoading")}
                            startLabel={t("onboardingGuide.tap.step3.start")}
                            startingLabel={t("onboardingGuide.tap.step3.starting")}
                          />
                          {topicsError ? (
                            <p className="mt-2 text-center text-xs text-neutral-300/90">{topicsError}</p>
                          ) : null}
                        </>
                      )}
                    />
                    {onBackToWorkspace ? (
                      <div className="mt-auto shrink-0 border-t border-neutral-800 p-3">
                        <SessionStartBackButton onClick={onBackToWorkspace} className="mb-0">
                          {t("session.backToDashboard")}
                        </SessionStartBackButton>
                      </div>
                    ) : null}
                  </div>
                  <TapAestheticSection bgImage={bgImage} kind="shortcuts">
                    <TapBriefingConfig
                      workspaceTitle={workspaceTitle}
                      minutes={minutes}
                      onMinutesChange={setMinutes}
                      conversationLanguage={conversationLanguage}
                      onConversationLanguageChange={(locale) =>
                        setConversationLanguage(coerceSpokenLocale(locale))
                      }
                      showDurationPicker={!privateToken && !durationLocked}
                      disabled={isStartingSession}
                    />
                  </TapAestheticSection>
              {error ? (
                <p className="absolute inset-x-0 bottom-0 z-20 px-6 pb-5 text-center text-sm text-red-300 lg:col-span-2">
                  {error}
                </p>
              ) : null}
            </div>
          </section>
          )
        )}

        {phase === "live" && (
          <section className="flex min-h-0 flex-1 flex-col overflow-hidden" data-tap-convo-live>
            <SessionBranchFieldBoundary
              enabled={kind === "verify"}
              input={{
                ...verificationField,
                enabled: kind === "verify",
              }}
            >
            {props.policyRef ? <SessionPolicyBridge target={props.policyRef} /> : null}
            <div
              data-tap-convo-work-canvas-pane
              data-unsys-canvas-session=""
              className="relative flex h-full min-h-0 min-w-0 flex-1 overflow-hidden"
            >
              <UnsysCanvasHost
                key={`unsys-canvas:${phase}:${canvasSeedNonce}`}
                boardId={tapWorkCanvasBoardId(tapSessionId || sessionId)}
                initialScene={workCanvasScene}
                applyElements={canvasApplyElements}
                applyFiles={canvasApplyFiles}
                applyElementsNonce={canvasApplyNonce}
                heliosBusy={heliosBusy}
                onLearnerWaitChange={onLearnerWaitChange}
                onSceneChange={handleSceneChange}
                onCanvasPowActions={handleCanvasPowActions}
                onAsk={handleAskSelected}
                dictateTranscript={crystallizableText}
                getLiveTranscript={getLiveTranscript}
                onDictateActive={onDictateActive}
                sidebarStyle={sessionSidebarStyle}
                liveCanvasChrome
                commandsConfig={commandsConfig}
                restrictBuiltinCatalog={restrictBuiltinCatalog}
                commandSessionId={tapSessionId || sessionId || null}
                commandPrivateToken={privateToken || null}
                commandActor={studentCanvasCommandActor({
                  actorId:
                    participantIdentity?.userId ||
                    participantIdentity?.guestUserId ||
                    learnerActorId,
                  displayName: learnerDisplayName,
                  isLocal: true,
                })}
                slots={{
                  topic: (
                    <SessionTopicCardTimerProvider
                      timer={
                        <div
                          className="flex w-full min-w-0 items-center overflow-hidden"
                          data-tap-live-control-strip
                        >
                          <TapLiveClock
                            label="Time left"
                            remainingSeconds={remainingSeconds}
                            waiting={clockPaused}
                            listening={isListening}
                            placement="card"
                          />
                        </div>
                      }
                    >
                      {liveTopicChapter}
                      <AssignmentPanel assignment={assignment} finishHint={assignmentFinish} />
                    </SessionTopicCardTimerProvider>
                  ),
                  footer: (
                    <div className="flex min-h-0 flex-col">
                      {kind === "verify" ? null : (
                        <div className="flex min-h-0 flex-col overflow-hidden">
                          <div
                            data-tap-im-done-slot
                            className="shrink-0 border-b border-white/20 px-3 py-2"
                          >
                            <ImDoneAnsweringControl
                              sessionId={sessionId}
                              thoughts={stashedThoughts}
                              formingText={crystallizableText}
                              sendThought={sendThought}
                              logEndOfChainOfThought={() => {}}
                              onClearForming={() => {
                                clearTranscriptionDisplay();
                              }}
                              disabled={isSending}
                              onBusyChange={onImDoneBusyChange}
                              confirmClose={{
                                title: TAP_IM_DONE_CONFIRM_TITLE,
                                body: TAP_IM_DONE_CONFIRM_BODY,
                                confirmLabel: TAP_IM_DONE_CONFIRM_CONFIRM,
                                cancelLabel: TAP_IM_DONE_CONFIRM_CANCEL,
                              }}
                            />
                          </div>
                          <div
                            className="min-h-0 flex-1 overflow-hidden px-2 py-2"
                            data-tap-older-thoughts
                            data-tap-thought-memory-always
                          >
                            <ThoughtMemoryPanel
                              className="flex h-full min-h-0 max-h-full flex-col overflow-hidden"
                              listClassName="pr-1"
                              thoughts={thoughtHistory}
                              sessionId={sessionId}
                              insightSurface="tap"
                              allowInsightGeneration={false}
                              onEditThought={onEditThought}
                              onDeleteThought={onDeleteThought}
                              emptyMessage="Speak, press Del to stash thoughts, then edit or delete individual thoughts. I'm done answering closes your turn."
                            />
                          </div>
                        </div>
                      )}
                      <TapSessionSignals
                        captureAudio={audioEnforced}
                        enforcedChannels={enforcedChannels}
                      />
                    </div>
                  ),
                  actions: showEndSession ? (
                    <div className="flex w-full min-w-0" data-tap-end-session>
                      <button
                        type="button"
                        onClick={() => void endSession()}
                        className={`${SESSION_SIDEBAR_PRIMARY_BUTTON_CLASS} w-full`}
                      >
                        End session
                      </button>
                    </div>
                  ) : null,
                }}
              />
              {error ? (
                <p className="pointer-events-none absolute inset-x-0 bottom-2 z-10 px-3 text-center text-xs text-red-300">
                  {error}
                </p>
              ) : null}
            </div>
            </SessionBranchFieldBoundary>
          </section>
        )}

        {phase === "saving" && (
          <SessionPageLoading message={t("tap.postSession.savingAndReturning")} />
        )}
        {phase === "results" && sessionEndedImpure ? (
          <SessionFinishedScreen
            data-tap-session-impure=""
            title={t("tap.postSession.impureTitle")}
            body={t("tap.postSession.impureBody")}
            actions={
              <TapThoughtButton
                size="md"
                variant="primary"
                data-tap-impure-retry
                onClick={() => window.location.reload()}
              >
                {t("tap.postSession.impureTryAgain")}
              </TapThoughtButton>
            }
          />
        ) : phase === "results" ? (
          kind === "verify" ? (
            <SessionFinishedScreen
              data-tap-session-thank-you=""
              kicker={FLOW_END_KICKERS.verify}
              title={t("tap.postSession.thankYouTitle")}
              body={t("tap.postSession.thankYouVerifyBody")}
            />
          ) : privateToken ? (
            <SessionFinishedScreen
              data-tap-session-thank-you=""
              title={t("tap.postSession.thankYouTitle")}
              body={t("tap.postSession.thankYouBody")}
            >
              <SessionPolicyScoreResult score={policyScore} />
            </SessionFinishedScreen>
          ) : (
            <SessionFinishedScreen
              wide
              title={t("tap.postSession.resultsTitle")}
              body={t("tap.postSession.resultsHint")}
            >
              {policyScore ? <SessionPolicyScoreResult score={policyScore} /> : null}
            </SessionFinishedScreen>
          )
        ) : null}
        {phase === "error" && (
          <SessionFinishedScreen
            title="Could not end Verify session"
            body={resultsError || error}
            actions={
              <TapThoughtButton size="md" variant="primary" onClick={() => setPhase("briefing")}>
                Try again
              </TapThoughtButton>
            }
          />
        )}
      </div>

      {editingTranscription ? (
        <ThoughtEditPanel
          draft={editingTranscription.draft}
          onDraftChange={(draft) => setEditingTranscription((current) => (current ? { ...current, draft } : null))}
          onCancel={() => setEditingTranscription(null)}
          onSend={() => {
            const draft = normalize(editingTranscription.draft);
            if (!draft) return;
            setEditingTranscription(null);
            clearTranscriptionDisplay();
            void sendThought(draft, []);
          }}
          isSending={isSending}
        />
      ) : null}
    </main>
  );
}
