/**
 * Verification flows for Verification Workspaces (stored kind `knowledge_region`).
 * Question picking, identity, flow membership, region embeddings,
 * synthetic proof-of-work requests, and Knowledge-subtab filtering are pure.
 * Callers (UI, routes) must use these functions — do not re-implement them.
 */

import {
  normalizeFlowName,
  parseExactProblemOnCanvas,
} from "@/lib/product-flow";
import { parseFlowOpeningCanvasSceneForKind } from "@/lib/work-canvas/flow-opening-canvas";
import type { IleWorkCanvasScene } from "@/lib/work-canvas/work-canvas";
import { nextFlowUnsysSeed } from "@/lib/flow-unsys-seed";
import type { AuthorUnsysModelSeed } from "@/lib/author-unsys-model";
import {
  CommandConfigError,
  nextProblemCommands,
  type ProblemCommandsConfig,
} from "@/lib/extended-commands";
import {
  parseFlowArtifacts,
  flowProblemFromUnknown,
  flowProblemQuestionPool,
  type FlowArtifact,
} from "@/lib/protocols/flow-artifacts";
import { TUTOR_CANVAS_VOICE } from "@/lib/prompt-kernel/tutor-voice";
import {
  FLOW_EMBEDDING_MODEL_ID,
  type FlowEmbeddingChannel,
} from "@/lib/flow-embedding";
import { encodeFlowEmbedding } from "@/lib/flow-embedding-encode";
import type { SessionBranchModel } from "@/lib/session-branch-model";
import {
  createCustomVerificationModelFromVectors,
  type CustomVerificationModelSpec,
} from "@/lib/knowledge-config/custom-verification-model";
import { flowCountdownMinutes } from "@/lib/flow-countdown";
import { parseLearningModelSize, type LearningModelSize } from "@/lib/learning-model";
import type { TapStartingTopic } from "@/lib/verify-session/verify-session-brief";
import { archiveFlowStamp, publicInviteClaimReason } from "@/lib/flow-archive";
import {
  nextFlowEnforcedChannels,
  parseFlowEnforcedChannels,
  type FlowEnforcedChannels,
} from "@/lib/flow-channels";
import { parseProtocolSettingId } from "@/lib/organization/protocol-settings";
import { parseRequireStudyCode } from "@/lib/study-code";

export const VERIFICATION_WORKSPACE_LABEL = "Verification Workspace";

export type VerificationQuestion = {
  id: string;
  text: string;
};

export type VerificationFlow = {
  id: string;
  ownerUserId?: string;
  organizationId?: string;
  name: string;
  topic: string;
  questions: VerificationQuestion[];
  artifacts: FlowArtifact[];
  exactProblemOnCanvas: boolean;
  openingCanvasScene?: IleWorkCanvasScene | null;
  generateProblemOnOpen: boolean;
  /** Author-set run clock. The public start screen does not let the runner change it. */
  durationMinutes: number;
  /** 4, 8, or 16 actions on the unsys model. */
  actionCatalog: LearningModelSize;
  unsysModelSeed?: AuthorUnsysModelSeed | null;
  /** Host catalog problem id. Content lives on the embeddings service. */
  embeddingsProblemId?: string | null;
  /** Cached latest published version. Refresh from the embeddings service. */
  embeddingsProblemVersion?: number | null;
  embeddingsTags?: string[];
  embeddingsStartingCanvas?: unknown;
  embeddingsVisibility?: string | null;
  commands?: ProblemCommandsConfig | null;
  enforcedChannels: FlowEnforcedChannels;
  /** Named protocol setting. Null uses the organization default at run time. */
  protocolSettingId?: string | null;
  /** When true, the public start screen does not offer a free-text identity field. */
  requireStudyCode: boolean;
  publicToken: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
  /** Author-facing revision. Starts at 1. Stored on user runs. */
  contentRevision: number;
};

export type VerificationFlowResultSource = "runner" | "skill";

export type VerificationFlowResult = {
  id: string;
  flowId: string;
  identity: string;
  source: VerificationFlowResultSource;
  questionId: string | null;
  prompt: string;
  embedding: number[] | null;
  createdAt: string;
};

export type VerificationIdentity = {
  flowId: string;
  identity: string;
};

export type VerificationState = {
  flows: VerificationFlow[];
  identities: VerificationIdentity[];
  results: VerificationFlowResult[];
};

export type VerificationKnowledgeRow = {
  id: string;
  flowId: string | null;
  label: string;
  detail?: string;
  source?: string | null;
};

export type SyntheticPowItem = {
  id: string;
  text: string;
  embedding: number[];
};

export type SyntheticPowRequest = {
  instructions: string;
  user: string;
  asksForProofOfWork: true;
  includesModifier: boolean;
  modifier: string;
};

export function emptyVerificationState(): VerificationState {
  return { flows: [], identities: [], results: [] };
}

export function normalizeQuestionPool(raw: unknown): VerificationQuestion[] {
  const list = Array.isArray(raw) ? raw : [];
  const questions: VerificationQuestion[] = [];
  for (const item of list) {
    if (typeof item === "string") {
      const text = item.trim();
      if (!text) continue;
      questions.push({ id: `q-${questions.length + 1}`, text });
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const record = item as { id?: unknown; text?: unknown };
    const text = String(record.text || "").trim();
    if (!text) continue;
    const id = String(record.id || "").trim() || `q-${questions.length + 1}`;
    questions.push({ id, text });
  }
  return questions;
}

export type PickedVerificationQuestion =
  | { ok: true; question: VerificationQuestion }
  | { ok: false; reason: "empty_pool" };

/**
 * Select exactly one question from the pool.
 * An empty pool is an explicit refusal — never padded to three and never
 * replaced with a generated TAP topic.
 */
export function pickVerificationFlowQuestion(
  pool: unknown,
  random: () => number = Math.random,
): PickedVerificationQuestion {
  const questions = normalizeQuestionPool(pool);
  if (questions.length === 0) return { ok: false, reason: "empty_pool" };
  const sample = random();
  const scaled = Number.isFinite(sample) ? sample : 0;
  const index = Math.min(
    questions.length - 1,
    Math.max(0, Math.floor(scaled * questions.length)),
  );
  return { ok: true, question: questions[index]! };
}

export type VerificationFlowStartChoices = {
  emptyPool: boolean;
  practice: boolean;
  question: VerificationQuestion | null;
  /** One TAP card per pooled question. Empty when the pool is empty. Never padded. */
  topics: TapStartingTopic[];
};

/** Every pooled question as a starting card. Never three generated TAP topics. */
export function verificationFlowStartChoices(
  pool: unknown,
  random: () => number = Math.random,
): VerificationFlowStartChoices {
  const questions = normalizeQuestionPool(pool);
  if (questions.length === 0) {
    return { emptyPool: true, practice: false, question: null, topics: [] };
  }
  const picked = pickVerificationFlowQuestion(questions, random);
  return {
    emptyPool: false,
    practice: true,
    question: picked.ok ? picked.question : questions[0]!,
    topics: questions.map(verificationQuestionAsTapTopic),
  };
}

export function verificationQuestionAsTapTopic(
  question: VerificationQuestion,
): TapStartingTopic {
  const text = question.text.trim();
  return {
    id: question.id,
    title: text,
    subtitle: "Starting prompt",
    openingQuestion: text,
  };
}

/** On the question path the canvas opening line is the pooled question text. */
export function verificationQuestionStartingPrompt(question: {
  text: string;
}): string {
  return question.text.trim();
}

export function acceptParticipantIdentity(
  raw: string,
): { ok: true; identity: string } | { ok: false; reason: "empty" } {
  const identity = String(raw || "").trim();
  if (!identity) return { ok: false, reason: "empty" };
  return { ok: true, identity };
}

export function verificationFlowPublicPath(token: string): string {
  return `/a/${encodeURIComponent(token)}`;
}

/** Query keys that pre-fill the public protocol identity. */
export const PROTOCOL_LAUNCH_IDENTITY_KEYS = [
  "identity",
  "id",
  "candidate_id",
  "study_code",
] as const;

export function parseProtocolLaunchIdentity(
  source:
    | URLSearchParams
    | { get?: (key: string) => string | null }
    | Record<string, string | string[] | null | undefined>
    | null
    | undefined,
): string {
  if (!source) return "";
  const read = (key: string): string => {
    if (typeof (source as URLSearchParams).get === "function") {
      return String((source as URLSearchParams).get(key) || "").trim();
    }
    const raw = (source as Record<string, unknown>)[key];
    if (Array.isArray(raw)) return String(raw[0] || "").trim();
    return String(raw ?? "").trim();
  };
  for (const key of PROTOCOL_LAUNCH_IDENTITY_KEYS) {
    const decision = acceptParticipantIdentity(read(key));
    if (decision.ok) return decision.identity;
  }
  return "";
}

export function verificationFlowLaunchPath(
  token: string,
  identity?: string | null,
): string {
  const path = verificationFlowPublicPath(token);
  const id = String(identity || "").trim();
  if (!id) return path;
  return `${path}?identity=${encodeURIComponent(id)}`;
}

export function verificationFlowLaunchUrl(
  origin: string,
  token: string,
  identity?: string | null,
): string {
  const base = String(origin || "").replace(/\/$/, "");
  return `${base}${verificationFlowLaunchPath(token, identity)}`;
}

export function resultsForFlow<T extends { flowId: string }>(
  items: readonly T[],
  flowId: string,
): T[] {
  return items.filter((item) => item.flowId === flowId);
}

export function embeddingsForRegionFromFlow(
  items: readonly { flowId: string; embedding?: number[] | null }[],
  flowId: string,
): number[][] {
  return resultsForFlow(items, flowId)
    .map((item) => item.embedding)
    .filter((vector): vector is number[] => Array.isArray(vector) && vector.length > 0);
}

export function buildRegionFromFlowEmbeddings(input: {
  name: string;
  flowId: string;
  items: readonly { flowId: string; embedding?: number[] | null; id?: string }[];
}): CustomVerificationModelSpec {
  const vectors = embeddingsForRegionFromFlow(input.items, input.flowId);
  return createCustomVerificationModelFromVectors({
    name: input.name,
    vectors,
    subjects: vectors.map(() => ({ label: input.flowId })),
    embedding_model_id: FLOW_EMBEDDING_MODEL_ID,
  });
}

/** Extra-channel companion regions are not an application offering. */
export async function buildVoiceRegionFromFlowRaws(_input: {
  name: string;
  embeddings: readonly { raw?: unknown; channel_vectors?: unknown; vector?: number[] }[];
}): Promise<CustomVerificationModelSpec | null> {
  return null;
}

export function buildSyntheticAgentPowRequest(input: {
  topic: string;
  promptModifier?: string | null;
}): SyntheticPowRequest {
  const topic = input.topic.trim() || "verification topic";
  const modifier = String(input.promptModifier || "").trim();
  const instructions = [
    "Generate proof of work items that demonstrate this topic.",
    `Topic: ${topic}`,
    modifier ? `Prompt modifier: ${modifier}` : "Prompt modifier: (none)",
    'Return JSON { "items": [ { "text": string } ] }.',
    "Each item is proof of work captured from a person, not a quiz score.",
  ].join("\n");
  return {
    instructions,
    user: `Generate proof of work for ${topic}.${modifier ? ` ${modifier}` : ""}`,
    asksForProofOfWork: true,
    includesModifier: modifier.length > 0,
    modifier,
  };
}

export function parseSyntheticPowModelOutput(raw: unknown): SyntheticPowItem[] {
  const record =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : null;
  const list = Array.isArray(raw)
    ? raw
    : record && Array.isArray(record.items)
      ? record.items
      : [];
  const items: SyntheticPowItem[] = [];
  for (let index = 0; index < list.length; index += 1) {
    const item = list[index];
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const text = String(row.text || row.prompt || "").trim();
    if (!text) continue;
    items.push({
      id: String(row.id || "").trim() || `synthetic-${index + 1}`,
      text,
      embedding: [],
    });
  }
  return items;
}

/**
 * Host Path numbers for one verification proof. Extra-channel fusion is not
 * requested. Synthetic text-only items pack a Path tree from the text.
 */
export async function verificationProofEmbedding(input: {
  prompt: string;
  source?: "runner" | "skill" | "synthetic";
  channel?: FlowEmbeddingChannel | string;
  catalogSize?: unknown;
  policy?: { model: SessionBranchModel; sequence: readonly string[] } | null;
}): Promise<number[]> {
  const source = input.source ?? "runner";
  const record = await encodeFlowEmbedding({
    flowKind: "verify",
    model: input.policy?.model ?? null,
    sequence: input.policy?.sequence ?? null,
    pow: [
      {
        type: source === "skill" ? "tool" : "speech",
        tool_name: source,
        timestamp_ms: 1,
        payload: input.prompt,
      },
      ...(input.policy?.sequence ?? []).map((action, index) => ({
        type: "tool" as const,
        tool_name: "session_policy",
        tool_action: action,
        timestamp_ms: index + 2,
      })),
    ],
  });
  return record.vector;
}

/** Opening line the TAP canvas shows for this run. Empty when the pool refused a question. */
export function localVerificationOpening(input: {
  openingQuestion?: string | null;
}): string {
  return String(input.openingQuestion || "").trim();
}

/** Embeddings of generated proof text, in returned order. Invented coordinates are not used. */
export async function regionEmbeddingsFromSyntheticItems(
  items: readonly { text?: string | null }[],
): Promise<number[][]> {
  const vectors: number[][] = [];
  for (const item of items) {
    const text = String(item.text || "").trim();
    if (!text) continue;
    vectors.push(
      await verificationProofEmbedding({
        prompt: text,
        source: "synthetic",
      }),
    );
  }
  return vectors;
}

export async function generateSyntheticPowItems(input: {
  topic: string;
  promptModifier?: string | null;
  complete: (request: SyntheticPowRequest) => Promise<unknown>;
}): Promise<{
  request: SyntheticPowRequest;
  items: SyntheticPowItem[];
  embeddings: number[][];
}> {
  const request = buildSyntheticAgentPowRequest(input);
  const raw = await input.complete(request);
  const items = parseSyntheticPowModelOutput(raw);
  return {
    request,
    items,
    embeddings: await regionEmbeddingsFromSyntheticItems(items),
  };
}

export async function buildRegionFromSyntheticItems(input: {
  name: string;
  items: readonly SyntheticPowItem[];
}): Promise<CustomVerificationModelSpec> {
  return createCustomVerificationModelFromVectors({
    name: input.name,
    vectors: await regionEmbeddingsFromSyntheticItems(input.items),
    subjects: input.items.map((item) => ({ label: item.text.slice(0, 80) })),
    embedding_model_id: FLOW_EMBEDDING_MODEL_ID,
  });
}

export function filterKnowledgeRowsByVerificationFlow<T extends { flowId?: string | null }>(
  rows: readonly T[],
  flowId: string | null | undefined,
): T[] {
  if (flowId == null || String(flowId).trim() === "") return rows.slice();
  const selected = String(flowId);
  return rows.filter((row) => row.flowId === selected);
}

export function knowledgeRowsFromFlowResults(
  results: readonly VerificationFlowResult[],
): VerificationKnowledgeRow[] {
  return results.map((result) => ({
    id: result.id,
    flowId: result.flowId,
    label: result.identity,
    detail: result.prompt,
    source: result.source,
  }));
}

/** Download name for a flow skill, e.g. "limits-skill.md". */
export function verificationFlowSkillFilename(topic: string): string {
  const slug = topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "verification-flow"}-skill.md`;
}

export function buildVerificationFlowSkillMarkdown(input: {
  flowId: string;
  topic: string;
  questions: readonly { text: string }[];
  publicToken: string;
  baseUrl?: string;
}): string {
  const origin = (input.baseUrl || "https://uncertain.systems").replace(/\/$/, "");
  const upload = `${origin}/api/verification-flow/public/${encodeURIComponent(input.publicToken)}/results`;
  const pool = input.questions.map((question, index) => `${index + 1}. ${question.text}`).join("\n");
  return [
    `# ${input.topic} — verification flow skill`,
    "",
    "Generate proof of work for this verification flow and store it on the flow.",
    "Snapshot scoring and embedding geometry are unchanged.",
    "",
    `Protocol: ${input.flowId}`,
    `Topic: ${input.topic}`,
    "",
    "## Starting question pool",
    pool || "(empty)",
    "",
    "## Upload",
    `POST ${upload}`,
    'JSON body: { "identity": "agent name", "source": "skill", "prompt": "proof of work text", "questionId": "optional" }',
    "The server attributes the item to this flow. Items from another flow are not accepted on this URL.",
    "",
  ].join("\n");
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function createVerificationPublicToken(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

function commandOwnsFlow(
  flow: { ownerUserId?: string },
  command: { ownerUserId?: string | null },
): boolean {
  const owner = String(command.ownerUserId || "").trim();
  return Boolean(owner) && String(flow.ownerUserId || "").trim() === owner;
}

function nextEmbeddingsProblemId(
  current: string | null | undefined,
  incoming: unknown,
): string | null {
  if (incoming === undefined) return current ?? null;
  if (incoming == null) return null;
  const id = String(incoming).trim();
  return id || null;
}

export type VerificationCommand =
  | {
      type: "create";
      ownerUserId?: string;
      organizationId?: string;
      name?: string;
      topic?: string;
      problem?: string;
      questions?: unknown;
      artifacts?: unknown;
      exactProblemOnCanvas?: boolean;
      openingCanvasScene?: unknown;
      generateProblemOnOpen?: boolean;
      durationMinutes?: number;
      actionCatalog?: number;
      unsysModelSeed?: unknown;
      embeddingsProblemId?: string | null;
      embeddingsProblemVersion?: number | null;
      embeddingsTags?: string[];
      commands?: unknown;
      enforcedChannels?: unknown;
      protocolSettingId?: string | null;
      requireStudyCode?: boolean;
      id?: string;
      publicToken?: string;
    }
  | {
      type: "update";
      ownerUserId?: string;
      flowId: string;
      bumpContentRevision?: boolean;
      name?: string;
      topic?: string;
      problem?: string;
      questions?: unknown;
      artifacts?: unknown;
      exactProblemOnCanvas?: boolean;
      openingCanvasScene?: unknown;
      generateProblemOnOpen?: boolean;
      durationMinutes?: number;
      actionCatalog?: number;
      unsysModelSeed?: unknown;
      embeddingsProblemId?: string | null;
      embeddingsProblemVersion?: number | null;
      embeddingsTags?: string[];
      commands?: unknown;
      enforcedChannels?: unknown;
      protocolSettingId?: string | null;
      requireStudyCode?: boolean;
    }
  | { type: "remove"; ownerUserId?: string; flowId: string }
  | {
      type: "claim";
      flowId: string;
      identity: string;
      studyCode?: string | null;
      runnerUserId?: string | null;
      flowLinkLabel?: string | null;
      flowLinkId?: string | null;
    }
  | {
      type: "addResult";
      flowId: string;
      identity: string;
      source: VerificationFlowResultSource;
      prompt: string;
      questionId?: string | null;
      embedding?: number[] | null;
      id?: string;
    };

export type VerificationCommandResult =
  | {
      ok: true;
      state: VerificationState;
      flow?: VerificationFlow;
      identity?: string;
      result?: VerificationFlowResult;
      choices?: VerificationFlowStartChoices;
    }
  | { ok: false; reason: string; state: VerificationState };

function commandsForWrite(
  current: unknown,
  incoming: unknown,
): { ok: true; commands: ProblemCommandsConfig | null } | { ok: false } {
  try {
    return { ok: true, commands: nextProblemCommands(current, incoming) };
  } catch (error) {
    if (error instanceof CommandConfigError) return { ok: false };
    throw error;
  }
}

export function applyVerificationCommand(
  state: VerificationState,
  command: VerificationCommand,
): VerificationCommandResult {
  if (command.type === "create") {
    const topic = flowProblemFromUnknown({
      problem: command.problem,
      topic: command.topic,
    });
    if (!topic) return { ok: false, reason: "topic_required", state };
    const token = (command.publicToken || createVerificationPublicToken()).trim();
    if (!token) return { ok: false, reason: "token_required", state };
    if (state.flows.some((flow) => flow.publicToken === token)) {
      return { ok: false, reason: "token_taken", state };
    }
    const stamp = nowIso();
    const commands = commandsForWrite(null, command.commands);
    if (!commands.ok) return { ok: false, reason: "invalid_commands", state };
    const flow: VerificationFlow = {
      id: command.id || makeId("vf"),
      ownerUserId: String(command.ownerUserId || "").trim(),
      organizationId: String(command.organizationId || "").trim() || undefined,
      name: normalizeFlowName(command.name, topic),
      topic,
      questions: flowProblemQuestionPool(topic),
      artifacts: parseFlowArtifacts(command.artifacts),
      exactProblemOnCanvas: parseExactProblemOnCanvas(command.exactProblemOnCanvas),
      openingCanvasScene: parseFlowOpeningCanvasSceneForKind(
        "verification",
        command.openingCanvasScene,
      ),
      generateProblemOnOpen: false,
      durationMinutes: flowCountdownMinutes(command.durationMinutes),
      actionCatalog: parseLearningModelSize(command.actionCatalog),
      unsysModelSeed: nextFlowUnsysSeed(null, command.unsysModelSeed),
      embeddingsProblemId: nextEmbeddingsProblemId(null, command.embeddingsProblemId),
      embeddingsProblemVersion:
        command.embeddingsProblemVersion === undefined
          ? null
          : command.embeddingsProblemVersion,
      embeddingsTags: command.embeddingsTags ?? [],
      commands: commands.commands,
      enforcedChannels: parseFlowEnforcedChannels(command.enforcedChannels),
      protocolSettingId: parseProtocolSettingId(command.protocolSettingId),
      requireStudyCode: parseRequireStudyCode(command.requireStudyCode),
      publicToken: token,
      createdAt: stamp,
      updatedAt: stamp,
      contentRevision: 1,
    };
    return { ok: true, state: { ...state, flows: [...state.flows, flow] }, flow };
  }

  if (command.type === "update") {
    const current = state.flows.find((flow) => flow.id === command.flowId);
    if (!current) return { ok: false, reason: "not_found", state };
    if (!commandOwnsFlow(current, command)) {
      return { ok: false, reason: "wrong_workspace", state };
    }
    const topic =
      command.topic === undefined && command.problem === undefined
        ? current.topic
        : flowProblemFromUnknown({ problem: command.problem, topic: command.topic });
    if (!topic) return { ok: false, reason: "topic_required", state };
    const commands = commandsForWrite(current.commands, command.commands);
    if (!commands.ok) return { ok: false, reason: "invalid_commands", state };
    const flow: VerificationFlow = {
      ...current,
      name:
        command.name === undefined
          ? normalizeFlowName(current.name, topic)
          : normalizeFlowName(command.name, topic),
      topic,
      questions: flowProblemQuestionPool(topic),
      artifacts:
        command.artifacts === undefined
          ? parseFlowArtifacts(current.artifacts)
          : parseFlowArtifacts(command.artifacts),
      exactProblemOnCanvas:
        command.exactProblemOnCanvas === undefined
          ? Boolean(current.exactProblemOnCanvas)
          : parseExactProblemOnCanvas(command.exactProblemOnCanvas),
      openingCanvasScene:
        command.openingCanvasScene === undefined
          ? current.openingCanvasScene ?? null
          : parseFlowOpeningCanvasSceneForKind("verification", command.openingCanvasScene),
      generateProblemOnOpen: false,
      durationMinutes:
        command.durationMinutes === undefined
          ? flowCountdownMinutes(current.durationMinutes)
          : flowCountdownMinutes(command.durationMinutes),
      actionCatalog:
        command.actionCatalog === undefined
          ? parseLearningModelSize(current.actionCatalog)
          : parseLearningModelSize(command.actionCatalog),
      unsysModelSeed: nextFlowUnsysSeed(current.unsysModelSeed, command.unsysModelSeed),
      embeddingsProblemId: nextEmbeddingsProblemId(
        current.embeddingsProblemId,
        command.embeddingsProblemId,
      ),
      embeddingsProblemVersion:
        command.embeddingsProblemVersion === undefined
          ? current.embeddingsProblemVersion ?? null
          : command.embeddingsProblemVersion,
      embeddingsTags:
        command.embeddingsTags === undefined
          ? current.embeddingsTags ?? []
          : command.embeddingsTags,
      commands: commands.commands,
      enforcedChannels: nextFlowEnforcedChannels(
        current.enforcedChannels,
        command.enforcedChannels,
      ),
      protocolSettingId:
        command.protocolSettingId === undefined
          ? current.protocolSettingId ?? null
          : parseProtocolSettingId(command.protocolSettingId),
      requireStudyCode:
        command.requireStudyCode === undefined
          ? Boolean(current.requireStudyCode)
          : parseRequireStudyCode(command.requireStudyCode),
      contentRevision: command.bumpContentRevision
        ? Math.max(1, Math.round(Number(current.contentRevision) || 1)) + 1
        : Math.max(1, Math.round(Number(current.contentRevision) || 1)),
      updatedAt: nowIso(),
    };
    return {
      ok: true,
      state: {
        ...state,
        flows: state.flows.map((item) => (item.id === flow.id ? flow : item)),
      },
      flow,
    };
  }

  if (command.type === "remove") {
    const current = state.flows.find((flow) => flow.id === command.flowId);
    if (!current) return { ok: false, reason: "not_found", state };
    if (!commandOwnsFlow(current, command)) {
      return { ok: false, reason: "wrong_workspace", state };
    }
    const flow: VerificationFlow = {
      ...current,
      ...archiveFlowStamp(),
      updatedAt: nowIso(),
    };
    return {
      ok: true,
      flow,
      state: {
        ...state,
        flows: state.flows.map((item) => (item.id === flow.id ? flow : item)),
      },
    };
  }

  if (command.type === "claim") {
    const flow = state.flows.find((item) => item.id === command.flowId);
    if (!flow) return { ok: false, reason: "not_found", state };
    const archived = publicInviteClaimReason(flow);
    if (archived) return { ok: false, reason: archived, state };
    const decision = acceptParticipantIdentity(command.identity);
    if (!decision.ok) return { ok: false, reason: decision.reason, state };
    const already = state.identities.some(
      (item) => item.flowId === flow.id && item.identity === decision.identity,
    );
    return {
      ok: true,
      identity: decision.identity,
      state: already
        ? state
        : {
            ...state,
            identities: [...state.identities, { flowId: flow.id, identity: decision.identity }],
          },
    };
  }

  const flow = state.flows.find((item) => item.id === command.flowId);
  if (!flow) return { ok: false, reason: "not_found", state };
  const identity = command.identity.trim();
  const prompt = command.prompt.trim();
  if (!identity) return { ok: false, reason: "identity_required", state };
  if (!prompt) return { ok: false, reason: "prompt_required", state };
  if (command.source !== "runner" && command.source !== "skill") {
    return { ok: false, reason: "source_required", state };
  }
  const result: VerificationFlowResult = {
    id: command.id || makeId("vr"),
    flowId: flow.id,
    identity,
    source: command.source,
    questionId: command.questionId ? String(command.questionId) : null,
    prompt,
    embedding: Array.isArray(command.embedding) ? command.embedding : null,
    createdAt: nowIso(),
  };
  return {
    ok: true,
    result,
    state: { ...state, results: [...state.results, result] },
  };
}

export function flowByPublicToken(
  state: VerificationState,
  token: string,
): VerificationFlow | null {
  const needle = token.trim();
  return state.flows.find((flow) => flow.publicToken === needle) || null;
}

/** Public start: claim is separate. This only picks the question for an existing identity. */
export function startChoicesForFlow(
  flow: VerificationFlow,
  random: () => number = Math.random,
): VerificationFlowStartChoices {
  return verificationFlowStartChoices(flow.questions, random);
}

export function buildVerificationPoolFromTopicRequest(topic: string): {
  kind: "verification_from_topic";
  instructions: string;
  user: string;
} {
  const text = topic.trim();
  return {
    kind: "verification_from_topic",
    instructions: [
      "Generate starting questions for a verification flow from the topic.",
      "Return JSON { \"questions\": string[] } with 3 to 5 starting questions.",
      "Each question is what a person reads before they answer: two or three unhurried sentences, easy to warm up to, specific to the topic, and free of headings or stacked demands.",
      TUTOR_CANVAS_VOICE,
    ].join(" "),
    user: `Topic:\n${text}`,
  };
}

export function parseVerificationQuestionTexts(raw: unknown): string[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) list = raw;
  else if (raw && typeof raw === "object") {
    const record = raw as { questions?: unknown; flows?: unknown };
    if (Array.isArray(record.questions)) list = record.questions;
    else if (Array.isArray(record.flows)) {
      const first = record.flows[0];
      if (first && typeof first === "object" && Array.isArray((first as { questions?: unknown }).questions)) {
        list = (first as { questions: unknown[] }).questions;
      }
    }
  }
  const questions: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const record = item && typeof item === "object" ? (item as { text?: unknown; question?: unknown }) : null;
    const text = String(
      typeof item === "string" ? item : record?.text ?? record?.question ?? "",
    ).trim();
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    questions.push(text);
    if (questions.length >= 8) break;
  }
  return questions;
}

export async function generateVerificationPoolFromTopic(input: {
  topic: string;
  complete: (request: {
    kind: "verification_from_topic";
    instructions: string;
    user: string;
  }) => Promise<unknown>;
}): Promise<string[]> {
  const request = buildVerificationPoolFromTopicRequest(input.topic);
  const raw = await input.complete(request);
  return parseVerificationQuestionTexts(raw);
}
