import {
  coerceActivityEditorLocale,
  type ActivityEditorLocale,
} from "@/lib/activity-editor/languages";
import { parseActivityRevision } from "@/lib/activity-editor/revision";
import {
  parseActivityPublishedSummary,
  type ActivityPublishedSummary,
} from "@/lib/activity-editor/published";
import {
  parseProfessorTraceActions,
  professorPathRawFromCanvas,
} from "@/lib/activity-editor/reference-trace";
import type { IleWorkCanvasPowEvent } from "@/lib/work-canvas/work-canvas-pow";
import { parseClassApproachIds, type ClassApproachId } from "@/lib/lti/activity-comparison";
import { defaultStudentInputCommandsJson } from "@/lib/lti/student-tools";
import type { LtiColorScheme } from "@/lib/lti/theme";
import {
  flowOpeningCanvasHasContent,
  parseFlowOpeningCanvasScene,
} from "@/lib/work-canvas/flow-opening-canvas";
import {
  ileWorkCanvasLiveElements,
  type IleWorkCanvasScene,
} from "@/lib/work-canvas/work-canvas";

export const ACTIVITY_EDITOR_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export type ActivityCanvasWorkKind = "board" | "reference";
export type ActivityCanvasWorkStatus = "idle" | "open" | "saved";

export type ActivityCanvasWorkState = {
  status: ActivityCanvasWorkStatus;
  scene: IleWorkCanvasScene | null;
  /** Live TAP action stream captured while recording a reference solve. */
  actions?: IleWorkCanvasPowEvent[];
  itemCount: number;
  elapsedSeconds: number;
  durationMinutes: number | null;
  updatedAt: string | null;
};

export type ActivityEditorDraftPayload = {
  revision: number;
  name: string;
  problem: string;
  note: string;
  commands: string;
  simulateClass: boolean;
  classSize: string;
  approaches: ClassApproachId[];
  includeAiUse: boolean;
  durationMinutes: string;
  conversationLanguage: ActivityEditorLocale;
  board: ActivityCanvasWorkState;
  reference: ActivityCanvasWorkState;
  published: ActivityPublishedSummary | null;
  /** Existing activity this draft will update on save. */
  sourceActivityId: string;
  contentRevision: number;
  handoffToken: string;
  handoffId: string;
  organizationId: string;
  theme: LtiColorScheme | null;
  tags: string[];
  embeddingsProblemId: string;
  embeddingsVersion: number | null;
  versions: Array<{ version: number; title?: string; is_correction?: boolean }>;
  draftDiffers: boolean;
  publishedVersion: number | null;
};

export type ActivityEditorDraftRecord = {
  id: string;
  payload: ActivityEditorDraftPayload;
  organizationId: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
};

function text(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function asBoolean(value: unknown): boolean {
  return value === true || value === "1" || value === "true" || value === "on";
}

function asStatus(value: unknown): ActivityCanvasWorkStatus {
  return value === "open" || value === "saved" ? value : "idle";
}

function asTheme(value: unknown): LtiColorScheme | null {
  return value === "light" || value === "dark" ? value : null;
}

function parseDraftVersions(
  value: unknown,
): ActivityEditorDraftPayload["versions"] {
  if (!Array.isArray(value)) return [];
  const versions: ActivityEditorDraftPayload["versions"] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const version = Number(rec.version);
    if (!Number.isInteger(version) || version < 1) continue;
    versions.push({
      version,
      title: text(rec.title) || undefined,
      is_correction: rec.is_correction === true,
    });
  }
  return versions;
}

export function liveCanvasItemCount(scene: IleWorkCanvasScene | null | undefined): number {
  return ileWorkCanvasLiveElements(scene).length;
}

export function emptyCanvasWorkState(): ActivityCanvasWorkState {
  return {
    status: "idle",
    scene: null,
    actions: [],
    itemCount: 0,
    elapsedSeconds: 0,
    durationMinutes: null,
    updatedAt: null,
  };
}

export function parseCanvasWorkState(value: unknown): ActivityCanvasWorkState {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return emptyCanvasWorkState();
  }
  const row = value as Record<string, unknown>;
  const scene = parseFlowOpeningCanvasScene(row.scene);
  const itemCount = scene
    ? liveCanvasItemCount(scene)
    : Math.max(0, Math.round(Number(row.itemCount) || 0));
  const elapsedSeconds = Math.max(0, Math.round(Number(row.elapsedSeconds) || 0));
  const durationRaw = row.durationMinutes;
  const durationMinutes =
    durationRaw == null || durationRaw === ""
      ? null
      : Number.isFinite(Number(durationRaw))
        ? Number(durationRaw)
        : null;
  return {
    status: asStatus(row.status),
    scene,
    actions: parseProfessorTraceActions(row.actions ?? row.trace),
    itemCount,
    elapsedSeconds,
    durationMinutes,
    updatedAt: text(row.updatedAt).trim() || null,
  };
}

export function emptyActivityEditorDraft(
  overrides: Partial<ActivityEditorDraftPayload> = {},
): ActivityEditorDraftPayload {
  return {
    revision: 0,
    name: "",
    problem: "",
    note: "",
    commands: defaultStudentInputCommandsJson(),
    simulateClass: false,
    classSize: "24",
    approaches: ["methodical", "trial_and_error", "shortcut_seeking", "gets_stuck_early"],
    includeAiUse: false,
    durationMinutes: "15",
    conversationLanguage: "en",
    board: emptyCanvasWorkState(),
    reference: emptyCanvasWorkState(),
    published: null,
    sourceActivityId: "",
    contentRevision: 1,
    handoffToken: "",
    handoffId: "",
    organizationId: "",
    theme: null,
    tags: [],
    embeddingsProblemId: "",
    embeddingsVersion: null,
    versions: [],
    draftDiffers: false,
    publishedVersion: null,
    ...overrides,
  };
}

export function parseActivityEditorDraftPayload(value: unknown): ActivityEditorDraftPayload {
  const row =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const board = parseCanvasWorkState(row.board);
  const reference = parseCanvasWorkState(row.reference);
  return emptyActivityEditorDraft({
    revision: Math.max(0, Math.round(Number(row.revision) || 0)),
    name: text(row.name),
    problem: text(row.problem),
    note: text(row.note),
    commands: text(row.commands),
    simulateClass: asBoolean(row.simulateClass),
    classSize: text(row.classSize) || "24",
    approaches: parseClassApproachIds(row.approaches),
    includeAiUse: asBoolean(row.includeAiUse),
    durationMinutes: text(row.durationMinutes) || "15",
    conversationLanguage: coerceActivityEditorLocale(text(row.conversationLanguage) || "en"),
    board,
    reference,
    published: parseActivityPublishedSummary(row.published),
    sourceActivityId: text(row.sourceActivityId).trim(),
    contentRevision: parseActivityRevision(row.contentRevision),
    handoffToken: text(row.handoffToken),
    handoffId: text(row.handoffId),
    organizationId: text(row.organizationId),
    theme: asTheme(row.theme),
    tags: Array.isArray(row.tags)
      ? row.tags.map((item) => text(item).trim().toLowerCase()).filter(Boolean)
      : [],
    embeddingsProblemId: text(row.embeddingsProblemId),
    embeddingsVersion:
      Number.isInteger(Number(row.embeddingsVersion)) && Number(row.embeddingsVersion) > 0
        ? Number(row.embeddingsVersion)
        : null,
    versions: parseDraftVersions(row.versions),
    draftDiffers: row.draftDiffers === true,
    publishedVersion:
      Number.isInteger(Number(row.publishedVersion)) && Number(row.publishedVersion) > 0
        ? Number(row.publishedVersion)
        : null,
  });
}

export function mergeActivityEditorDraft(
  current: ActivityEditorDraftPayload,
  patch: unknown,
): ActivityEditorDraftPayload {
  const delta =
    patch && typeof patch === "object" && !Array.isArray(patch)
      ? (patch as Record<string, unknown>)
      : {};
  const boardPatch =
    delta.board && typeof delta.board === "object" && !Array.isArray(delta.board)
      ? { ...current.board, ...(delta.board as object) }
      : current.board;
  const referencePatch =
    delta.reference && typeof delta.reference === "object" && !Array.isArray(delta.reference)
      ? { ...current.reference, ...(delta.reference as object) }
      : current.reference;
  const next = parseActivityEditorDraftPayload({
    ...current,
    ...delta,
    board: boardPatch,
    reference: referencePatch,
  });
  next.revision = current.revision + 1;
  if (!Object.prototype.hasOwnProperty.call(delta, "published") && current.published) {
    next.published = current.published;
  }
  return next;
}

/** Text the host types on the wizard. Polls and canvas-tab sync must not replace these. */
export type ActivityEditorAuthorFields = {
  name: string;
  problem: string;
  note: string;
  commands: string;
  durationMinutes: string;
  conversationLanguage: ActivityEditorLocale;
};

export function activityEditorAuthorFieldsFrom(
  payload: ActivityEditorDraftPayload,
): ActivityEditorAuthorFields {
  return {
    name: payload.name,
    problem: payload.problem,
    note: payload.note,
    commands: payload.commands,
    durationMinutes: payload.durationMinutes || "15",
    conversationLanguage: payload.conversationLanguage,
  };
}

/**
 * Remote GET/PATCH bodies can lag the focused form. Keep the live author fields
 * and take only revision plus canvas/handoff state from the server.
 */
export function applyRemoteActivityEditorDraft(
  local: ActivityEditorDraftPayload,
  remote: ActivityEditorDraftPayload,
  author: ActivityEditorAuthorFields,
): ActivityEditorDraftPayload {
  return {
    ...remote,
    name: author.name,
    problem: author.problem,
    note: author.note,
    commands: author.commands,
    durationMinutes: author.durationMinutes || remote.durationMinutes || "15",
    conversationLanguage: author.conversationLanguage,
    board: remote.board,
    reference: remote.reference,
    published: remote.published,
    sourceActivityId: remote.sourceActivityId || local.sourceActivityId,
    contentRevision: remote.contentRevision || local.contentRevision,
    revision: remote.revision,
    handoffToken: remote.handoffToken || local.handoffToken,
    handoffId: remote.handoffId || local.handoffId,
    organizationId: remote.organizationId || local.organizationId,
    theme: remote.theme ?? local.theme,
  };
}

/** Drop in-flight GETs that started before a newer local write. */
export function incomingActivityEditorDraftIsStale(
  incomingRevision: number,
  lastAppliedRevision: number,
): boolean {
  return incomingRevision < lastAppliedRevision;
}

export function canvasWorkIsReady(work: ActivityCanvasWorkState): boolean {
  return work.status === "saved" && (work.itemCount > 0 || flowOpeningCanvasHasContent(work.scene));
}

export function formatBoardSummary(work: ActivityCanvasWorkState): string {
  const n = work.itemCount;
  return `Starting board ready · ${n} ${n === 1 ? "item" : "items"}`;
}

export function formatReferenceSummary(work: ActivityCanvasWorkState): string {
  const seconds = Math.max(0, work.elapsedSeconds);
  if (seconds <= 0 && work.durationMinutes) {
    return `Reference recorded · ${work.durationMinutes} min`;
  }
  if (seconds <= 0) return "Reference recorded";
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `Reference recorded · ${minutes} min`;
}

export function canvasWorkStatusLabel(
  work: ActivityCanvasWorkState,
  kind: ActivityCanvasWorkKind,
): string {
  if (work.status === "open") return "in progress (open in another tab)";
  if (canvasWorkIsReady(work)) {
    return kind === "board" ? formatBoardSummary(work) : formatReferenceSummary(work);
  }
  return "not started";
}

export function activityEditorSourceActivityId(payload: ActivityEditorDraftPayload): string {
  return String(payload.sourceActivityId || payload.published?.activityId || "").trim();
}

export function activityEditorHasChallenge(payload: ActivityEditorDraftPayload): boolean {
  if (String(payload.problem || "").trim()) return true;
  return canvasWorkIsReady(payload.board);
}

export function activityEditorPublishBody(
  payload: ActivityEditorDraftPayload,
  form: Record<string, string>,
): Record<string, string> {
  const merged: Record<string, string> = { ...form };
  if (!merged.name) merged.name = payload.name;
  if (!merged.problem) merged.problem = payload.problem;
  if (!merged.note) merged.note = payload.note;
  if (!merged.commands) merged.commands = payload.commands;
  if (!merged.conversationLanguage) merged.conversationLanguage = payload.conversationLanguage;
  merged.simulateClass = "";
  merged.approaches = "";
  merged.includeAiUse = "";
  if (!merged.durationMinutes) {
    merged.durationMinutes = payload.durationMinutes;
  }
  merged.createReference = canvasWorkIsReady(payload.reference) || form.createReference === "1" ? "1" : "";
  if (payload.board.scene) {
    merged.openingCanvasScene = JSON.stringify(payload.board.scene);
  }
  if (payload.tags.length) merged.tags = payload.tags.join(",");
  if (canvasWorkIsReady(payload.reference) && payload.reference.scene) {
    const raw = professorPathRawFromCanvas({
      title: payload.name || merged.name,
      scene: payload.reference.scene,
      actions: payload.reference.actions ?? [],
    });
    if (raw) merged.referenceRaw = JSON.stringify(raw);
  }
  return merged;
}
