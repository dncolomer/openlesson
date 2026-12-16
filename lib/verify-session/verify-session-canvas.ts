/**
 * TAP conversational Work canvas: one session-scoped Excalidraw board.
 * Reuses TAP Learning scene apply / pull / PoW units — TAP does not fork Excalidraw.
 */
import { buildIleWorkCanvasAskUserMessage } from "@/lib/work-canvas/work-canvas-prompts";
import {
  applyIleXaiReplyToWorkCanvas,
  applyIleXaiTurnToWorkCanvas,
  buildIleWorkCanvasCompressUserMessage,
  createIleXaiLoadingPlaceholder,
  emptyIleWorkCanvasScene,
  ileWorkCanvasEmptyNearbyOrigin,
  ileWorkCanvasHasLiveElements,
  ileWorkCanvasIncomingClearsLiveScene,
  ileWorkCanvasTurnContextMessage,
  ILE_WORK_CANVAS_TEXT_BOX_WIDTH,
  ILE_XAI_LOADING_BOX_HEIGHT,
  ILE_XAI_LOADING_CUSTOM_DATA_KEY,
  ILE_XAI_LOADING_TEXT,
  parseIleXaiCanvasTurn,
  replaceIleXaiLoadingPlaceholder,
  ileWorkCanvasLiveApply,
  seedIleChapterWorkCanvas,
  serializeIleWorkCanvasScene,
  type IleWorkCanvasChrome,
  type IleWorkCanvasElement,
  type IleWorkCanvasFiles,
  type IleWorkCanvasScene,
  type IleXaiCanvasTurnPayload,
} from "@/lib/work-canvas/work-canvas";
import { seedPreparedOpeningCanvas } from "@/lib/work-canvas/flow-opening-canvas";

export { ILE_XAI_LOADING_CUSTOM_DATA_KEY, ILE_XAI_LOADING_TEXT };
import {
  buildIleCanvasUploadItem,
  buildIleExcalidrawToolUploadItem,
} from "@/lib/session-realtime-pow";
import {
  buildIleWorkCanvasActionUploadItem,
  buildIleWorkCanvasAskPowEvent,
  buildIleWorkCanvasCommandPowEvent,
  classifyIleWorkCanvasSceneDiff,
  ileWorkCanvasElementContentFingerprint,
  type IleWorkCanvasPowEvent,
} from "@/lib/work-canvas/work-canvas-pow";
import { textToBase64 } from "@/lib/session-pow-item";
import {
  tapSessionRuntimePaths,
  type TapProductKind,
} from "@/lib/verify-session/verify-session-runtime";
import type { IleProofOfWorkUploadItem } from "@/lib/session-pow-item";

export {
  applyIleXaiReplyToWorkCanvas as applyTapXaiReplyToWorkCanvas,
  applyIleXaiTurnToWorkCanvas as applyTapXaiTurnToWorkCanvas,
  buildIleWorkCanvasAskUserMessage as buildTapWorkCanvasAskUserMessage,
  buildIleWorkCanvasCompressUserMessage as buildTapWorkCanvasCompressUserMessage,
  createIleXaiLoadingPlaceholder as createTapXaiLoadingPlaceholder,
  emptyIleWorkCanvasScene as emptyTapWorkCanvasScene,
  parseIleXaiCanvasTurn as parseTapXaiCanvasTurn,
  replaceIleXaiLoadingPlaceholder as replaceTapXaiLoadingPlaceholder,
  serializeIleWorkCanvasScene as serializeTapWorkCanvasScene,
};

export const TAP_WORK_CANVAS_BOARD_PREFIX = "tap-work-canvas";

export function tapWorkCanvasBoardId(sessionKey: string | null | undefined): string {
  const key = String(sessionKey || "session").trim() || "session";
  return `${TAP_WORK_CANVAS_BOARD_PREFIX}:${key}`;
}

/** Fancy TAP Learning thinking chip — not a "Thinking ..." text element on the board. */
export function tapHeliosCanvasBusy(input: {
  isSending?: boolean;
  isStartingSession?: boolean;
  hasAssistantTurn?: boolean;
}): boolean {
  if (input.isSending) return true;
  return Boolean(input.isStartingSession) && !input.hasAssistantTurn;
}

/** Prompt context so Helios co-authors the session Work canvas. */
export function tapWorkCanvasTurnContextMessage(
  scene: IleWorkCanvasScene | null | undefined,
  input?: Parameters<typeof ileWorkCanvasTurnContextMessage>[1],
): string {
  return ileWorkCanvasTurnContextMessage(scene, { ...input, boardLabel: "SESSION" });
}

/**
 * Drop a Helios/XAI reply onto a TAP session board from empty or existing work.
 * Uses the shipped TAP Learning apply path (text + optional extra skeletons).
 */
export function applyTapHeliosReplyToWorkCanvas(
  scene: IleWorkCanvasScene | null | undefined,
  rawReply: string | null | undefined,
  extras?: IleXaiCanvasTurnPayload["elements"],
  turnId?: string | null,
): IleWorkCanvasScene {
  const parsed = parseIleXaiCanvasTurn(rawReply);
  return applyIleXaiTurnToWorkCanvas(scene, {
    text: parsed.text,
    elements: [...(parsed.elements ?? []), ...(extras ?? [])],
    turnId: turnId ?? parsed.turnId,
    origin: parsed.origin,
  });
}

export type TapAssistantCanvasTurn = {
  id?: string | null;
  role?: string | null;
  content?: string | null;
};

function assistantCanvasTurns(
  turns: readonly TapAssistantCanvasTurn[] | null | undefined,
): Array<{ id?: string | null; content: string }> {
  const next: Array<{ id?: string | null; content: string }> = [];
  for (const turn of turns ?? []) {
    const role = String(turn.role || "assistant").toLowerCase();
    if (role && role !== "assistant") continue;
    const content = String(turn.content || "").trim();
    if (!content) continue;
    next.push({ id: turn.id, content });
  }
  return next;
}

/** Apply Helios assistant turns in order onto a TAP session board. */
export function applyTapAssistantTurnsToWorkCanvas(
  scene: IleWorkCanvasScene | null | undefined,
  turns: readonly TapAssistantCanvasTurn[] | null | undefined,
): IleWorkCanvasScene {
  let next = serializeIleWorkCanvasScene(scene);
  for (const turn of assistantCanvasTurns(turns)) {
    next = applyTapHeliosReplyToWorkCanvas(next, turn.content, null, turn.id);
  }
  return next;
}

/**
 * Verification opening is the Learn Work note, not a Helios reply.
 * Later assistant turns still land as XAI notes.
 */
export function applyTapVerificationOpeningToWorkCanvas(
  scene: IleWorkCanvasScene | null | undefined,
  turns: readonly TapAssistantCanvasTurn[] | null | undefined,
  exactProblem?: string | null,
  preparedScene?: IleWorkCanvasScene | null,
  chrome?: IleWorkCanvasChrome | null,
): IleWorkCanvasScene {
  const assistant = assistantCanvasTurns(turns);
  const later = assistant.slice(1);
  const prepared = seedPreparedOpeningCanvas(scene, preparedScene, chrome);
  if (prepared.seeded) {
    return applyTapAssistantTurnsToWorkCanvas(prepared.scene, later);
  }
  const problem = String(exactProblem || "").replace(/\s+/g, " ").trim();
  if (problem) {
    const seeded = seedIleChapterWorkCanvas(scene, {
      text: problem,
      chapterId: "session",
    });
    return applyTapAssistantTurnsToWorkCanvas(seeded.scene, later);
  }
  const [first, ...rest] = assistant;
  const seeded = seedIleChapterWorkCanvas(scene, {
    text: first?.content,
    chapterId: "session",
  });
  return applyTapAssistantTurnsToWorkCanvas(seeded.scene, rest);
}

/** Full scene for remount plus files for live apply. Image marks keep their fileId. */
export function tapWorkCanvasOpeningLiveSeed(
  scene: IleWorkCanvasScene | null | undefined,
  turns: readonly TapAssistantCanvasTurn[] | null | undefined,
  exactProblem?: string | null,
  preparedScene?: IleWorkCanvasScene | null,
  chrome?: IleWorkCanvasChrome | null,
): {
  scene: IleWorkCanvasScene;
  applyElements: IleWorkCanvasElement[];
  applyFiles: IleWorkCanvasFiles;
} {
  const next = applyTapVerificationOpeningToWorkCanvas(
    scene,
    turns,
    exactProblem,
    preparedScene,
    chrome,
  );
  const apply = ileWorkCanvasLiveApply(next);
  return {
    scene: next,
    applyElements: apply.elements,
    applyFiles: apply.files,
  };
}

/**
 * Excalidraw fires an empty onChange on mount. Do not let that wipe Helios text.
 * A later non-empty scene (user draw or XAI apply) is always accepted.
 */
export function tapWorkCanvasShouldAcceptSceneUpdate(
  current: IleWorkCanvasScene | null | undefined,
  incoming: IleWorkCanvasScene | null | undefined,
): boolean {
  if (ileWorkCanvasHasLiveElements(incoming)) return true;
  if (!ileWorkCanvasHasLiveElements(current)) return true;
  // Mount fires an empty [] onChange — reject that wipe. A user delete
  // keeps the elements as isDeleted and must persist.
  return ileWorkCanvasIncomingClearsLiveScene(current, incoming);
}

/**
 * Place a loading placeholder then replace it with a Helios reply.
 * Drives the same create/replace helpers TAP Learning uses.
 */
export function placeThenReplaceTapXaiLoading(
  scene: IleWorkCanvasScene | null | undefined,
  turnId: string,
  payload: IleXaiCanvasTurnPayload,
): { withLoading: IleWorkCanvasScene; replaced: IleWorkCanvasScene; loading: IleWorkCanvasElement } {
  const current = serializeIleWorkCanvasScene(scene);
  const probe = createIleXaiLoadingPlaceholder({ x: 0, y: 0, turnId });
  const origin = ileWorkCanvasEmptyNearbyOrigin({
    elements: current.elements,
    box: {
      width: Number(probe.width) || ILE_WORK_CANVAS_TEXT_BOX_WIDTH,
      height: Number(probe.height) || ILE_XAI_LOADING_BOX_HEIGHT,
    },
  });
  const loading = createIleXaiLoadingPlaceholder({
    x: origin.x,
    y: origin.y,
    turnId,
  });
  const withLoading: IleWorkCanvasScene = {
    ...current,
    elements: [...current.elements, loading],
  };
  return {
    withLoading,
    loading,
    replaced: replaceIleXaiLoadingPlaceholder(withLoading, turnId, payload),
  };
}

/** Same Excalidraw-tool PoW builder TAP Learning uses. */
export function buildTapExcalidrawToolUploadItem(
  sessionId: string,
  input: {
    activeTool?: string | null;
    elementType?: string | null;
    action?: string | null;
    timestampMs?: number;
    metadata?: Record<string, unknown>;
  },
) {
  return buildIleExcalidrawToolUploadItem(sessionId, input);
}

/** Same classified canvas-action builder TAP Learning uses. */
export function buildTapWorkCanvasActionUploadItem(
  sessionId: string,
  event: IleWorkCanvasPowEvent | Parameters<typeof buildIleWorkCanvasActionUploadItem>[1],
  timestampMs?: number,
) {
  return buildIleWorkCanvasActionUploadItem(sessionId, event, timestampMs);
}

export {
  buildIleWorkCanvasAskPowEvent as buildTapWorkCanvasAskPowEvent,
  buildIleWorkCanvasCommandPowEvent as buildTapWorkCanvasCommandPowEvent,
  classifyIleWorkCanvasSceneDiff as classifyTapWorkCanvasSceneDiff,
  ileWorkCanvasElementContentFingerprint as tapWorkCanvasElementContentFingerprint,
};

/** Same canvas-snapshot PoW builder TAP Learning uses. */
export function buildTapCanvasSnapshotUploadItem(
  sessionId: string,
  data: string,
  timestampMs = Date.now(),
) {
  return buildIleCanvasUploadItem(sessionId, data, timestampMs);
}

export function tapWorkCanvasAskUserMessage(
  input: Parameters<typeof buildIleWorkCanvasAskUserMessage>[0],
): string {
  return buildIleWorkCanvasAskUserMessage(input);
}

export function buildTapWorkCanvasPowPostBody(input: {
  sessionId?: string;
  privateToken?: string;
  tapSessionId?: string | null;
  entryQueryParams?: Record<string, string | string[]>;
  practice?: boolean;
  item: IleProofOfWorkUploadItem;
}) {
  return {
    sessionId: input.sessionId,
    privateToken: input.privateToken,
    tapSessionId: input.tapSessionId,
    entryQueryParams: input.entryQueryParams,
    practice: input.practice === true ? true : undefined,
    tool_name: input.item.toolName,
    tool_action: input.item.toolAction,
    file_name: input.item.fileName,
    mime_type: input.item.mimeType,
    timestampMs: input.item.timestampMs,
    metadata: input.item.metadata,
    payload: textToBase64(input.item.payload),
  };
}

export async function uploadTapWorkCanvasPow(input: {
  sessionId?: string;
  privateToken?: string;
  tapSessionId?: string | null;
  entryQueryParams?: Record<string, string | string[]>;
  practice?: boolean;
  kind?: TapProductKind;
  item: IleProofOfWorkUploadItem;
  onError?: (message: string) => void;
}): Promise<{ ok: boolean; status?: number; error?: string }> {
  const sessionKey = String(input.tapSessionId || input.sessionId || "").trim();
  if (!sessionKey) return { ok: false, error: "Missing session id" };
  const canvasPath = tapSessionRuntimePaths(input.kind).canvas;
  try {
    const response = await fetch(canvasPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildTapWorkCanvasPowPostBody(input)),
      keepalive: true,
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string } | string;
      };
      const message =
        typeof payload.error === "string"
          ? payload.error
          : payload.error?.message || `HTTP ${response.status}`;
      console.warn(
        `[tap-work-canvas] PoW upload failed (${response.status}) for ${input.item.toolName}/${input.item.toolAction}:`,
        message,
      );
      input.onError?.(message);
      return { ok: false, status: response.status, error: message };
    }
    return { ok: true, status: response.status };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network error";
    console.warn(
      `[tap-work-canvas] PoW upload network error for ${input.item.toolName}/${input.item.toolAction}:`,
      message,
    );
    input.onError?.(message);
    return { ok: false, error: message };
  }
}

/** pagehide flush: send the end snapshot without waiting for a response. */
export function beaconTapWorkCanvasPow(input: {
  sessionId?: string;
  privateToken?: string;
  tapSessionId?: string | null;
  entryQueryParams?: Record<string, string | string[]>;
  practice?: boolean;
  kind?: TapProductKind;
  item: IleProofOfWorkUploadItem;
}): boolean {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") {
    return false;
  }
  const sessionKey = String(input.tapSessionId || input.sessionId || "").trim();
  if (!sessionKey) return false;
  const canvasPath = tapSessionRuntimePaths(input.kind).canvas;
  try {
    const body = JSON.stringify(buildTapWorkCanvasPowPostBody(input));
    return navigator.sendBeacon(canvasPath, new Blob([body], { type: "application/json" }));
  } catch {
    return false;
  }
}


