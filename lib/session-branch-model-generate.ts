/**
 * Prepare a session field from the embeddings host when the author has not
 * defined a tree by hand. A stored professor seed always wins at the route.
 */

import {
  FLOWCFG_UNCERTAINTY_MODEL_DEPTH_DEFAULT,
  requestFlowcfgUncertaintyModel,
} from "@/lib/flowcfg-embeddings-api";
import { hydrateSessionBranchModel, type SessionBranchModel } from "@/lib/session-branch-model";
import {
  flowArtifactFileIds,
  parseFlowArtifacts,
  type FlowArtifact,
} from "@/lib/protocols/flow-artifacts";
import {
  flowOpeningCanvasGenerateProblem,
  flowOpeningCanvasHasContent,
  parseFlowOpeningCanvasScene,
} from "@/lib/work-canvas/flow-opening-canvas";

export type SessionBranchGenerateResult =
  | { ok: true; model: SessionBranchModel; embeddingsModelId?: string }
  | { ok: false; error: string };

const SERVICE_UNREACHABLE =
  "The uncertainty-model service could not be reached. The field was not prepared.";

/** Stay well under the 300s branch-model route budget even with a retry. */
export const SESSION_BRANCH_GENERATE_TIMEOUT_MS = 40_000;
export const SESSION_BRANCH_GENERATE_ATTEMPTS = 3;

const DEPTH_REPAIR_GUIDANCE =
  "The field must be 4 levels deep: root, regions, avenues, and inquiries.";

function requestedTreeDepth(input: SessionBranchGenerateContext): number {
  const n = Math.floor(Number(input.depth));
  if (Number.isFinite(n) && n > 0) return n;
  return FLOWCFG_UNCERTAINTY_MODEL_DEPTH_DEFAULT;
}

export function isUncertaintyModelDepthError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error || "");
  return /\d+\s+levels?\s+deep/i.test(message) && /required/i.test(message);
}

export type SessionBranchGenerateKind = "verification" | "learn";

export type SessionBranchGenerateContext = {
  kind?: SessionBranchGenerateKind | null;
  chapterTitle?: string | null;
  chapterBrief?: string | null;
  problem?: string | null;
  fileIds?: string[] | null;
  files?: Array<{ name?: string; xaiFileId?: string; mimeType?: string }> | null;
  artifacts?: FlowArtifact[] | null;
  /** Extra author instruction when adapting the unsys field. */
  guidance?: string | null;
  /** Author-prepared Work canvas. When present, this is the generate source. */
  openingCanvasScene?: unknown;
  subject?: string | null;
  level?: string | null;
  answer?: string | null;
  misconceptions?: readonly string[] | null;
  depth?: number | null;
};

export type SessionBranchGenerateMaterial = {
  kind: SessionBranchGenerateKind;
  system: string;
  user: string;
  chapterTitle: string;
  chapterBrief: string;
  fileIds: string[];
  problem: string;
  subject: string;
  misconceptions: string[];
};

export function sessionBranchContextFromFlow(input: {
  kind: SessionBranchGenerateKind;
  name?: string | null;
  topic?: string | null;
  goal?: string | null;
  artifacts?: unknown;
}): SessionBranchGenerateContext {
  const problem = textOf(input.topic) || textOf(input.goal) || textOf(input.name);
  return {
    kind: input.kind,
    chapterTitle: textOf(input.name) || problem,
    chapterBrief: problem,
    problem,
    artifacts: parseFlowArtifacts(input.artifacts),
  };
}

export function buildSessionBranchGenerateMaterial(
  input: SessionBranchGenerateContext,
): SessionBranchGenerateMaterial {
  const kind: SessionBranchGenerateKind =
    input.kind === "verification" ? input.kind : "learn";
  const openingCanvas = parseFlowOpeningCanvasScene(input.openingCanvasScene);
  const fromPreparedCanvas = flowOpeningCanvasHasContent(openingCanvas);
  const canvasProblem = fromPreparedCanvas
    ? flowOpeningCanvasGenerateProblem(openingCanvas)
    : "";
  const problem = fromPreparedCanvas
    ? canvasProblem
    : textOf(input.problem) || textOf(input.chapterBrief) || textOf(input.chapterTitle);
  const chapterTitle = textOf(input.chapterTitle) || problem;
  const chapterBrief = fromPreparedCanvas
    ? problem
    : textOf(input.chapterBrief) || (kind === "learn" ? "" : problem);
  const artifacts = fromPreparedCanvas ? [] : parseFlowArtifacts(input.artifacts ?? input.files);
  const namedIds = artifacts.map((item) => `${item.name} (${item.xaiFileId})`);
  const extraIds = fromPreparedCanvas
    ? []
    : (input.fileIds ?? []).map((id) => String(id || "").trim()).filter(Boolean);
  const fileIds = [...new Set([...flowArtifactFileIds(artifacts), ...extraIds])];
  const fileBlock =
    namedIds.length || extraIds.length
      ? `Attached files:\n${
          namedIds.length ? namedIds.map((line) => `- ${line}`).join("\n") : extraIds.map((id) => `- ${id}`).join("\n")
        }`
      : "";
  const problemBlock = fromPreparedCanvas
    ? problem
      ? `Prepared Work canvas:\n${problem}`
      : ""
    : problem
      ? `Problem:\n${problem}`
      : "";
  const guidance = textOf(input.guidance);
  const user = [
    "",
    problemBlock,
    chapterTitle && chapterTitle !== problem ? `Chapter: ${chapterTitle}.` : "",
    chapterBrief && chapterBrief !== problem ? `Material:\n${chapterBrief}` : "",
    fileBlock,
    guidance ? `Author guidance:\n${guidance}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const misconceptions = [
    ...(input.misconceptions ?? []).map((row) => textOf(row)).filter(Boolean),
    ...(guidance ? [guidance] : []),
  ];
  return {
    kind,
    system: "",
    user,
    chapterTitle: chapterTitle || chapterBrief,
    chapterBrief,
    fileIds,
    problem: user || problem || chapterTitle,
    subject: textOf(input.subject) || (chapterTitle && chapterTitle !== problem ? chapterTitle : ""),
    misconceptions,
  };
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function serviceError(error: unknown): string {
  const message = error instanceof Error ? error.message.trim() : "";
  if (!message) return SERVICE_UNREACHABLE;
  if (/fetch failed|network|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|abort/i.test(message)) {
    return SERVICE_UNREACHABLE;
  }
  return message;
}

async function generateFromService(
  input: SessionBranchGenerateContext,
): Promise<SessionBranchGenerateResult> {
  const run = buildSessionBranchGenerateMaterial(input);
  if (!run.problem && !run.chapterTitle) {
    return { ok: false, error: "A chapter is required." };
  }
  const depth = requestedTreeDepth(input);
  let lastError = "";
  for (let attempt = 1; attempt <= SESSION_BRANCH_GENERATE_ATTEMPTS; attempt += 1) {
    const repair = attempt > 1;
    try {
      const hosted = await requestFlowcfgUncertaintyModel(
        {
          problem: run.problem || run.chapterTitle,
          subject: run.subject || null,
          level: input.level,
          answer: input.answer,
          misconceptions: repair
            ? [...run.misconceptions, DEPTH_REPAIR_GUIDANCE]
            : run.misconceptions,
          depth,
        },
        { timeoutMs: SESSION_BRANCH_GENERATE_TIMEOUT_MS },
      );
      return { ok: true, model: hosted.model, embeddingsModelId: hosted.id };
    } catch (error) {
      lastError = serviceError(error);
      const retry =
        attempt < SESSION_BRANCH_GENERATE_ATTEMPTS &&
        (isUncertaintyModelDepthError(error) || /timed out/i.test(lastError));
      if (!retry) return { ok: false, error: lastError };
    }
  }
  return { ok: false, error: lastError || SERVICE_UNREACHABLE };
}

export async function generateSessionBranchFirstLevel(
  input: { chapterTitle: string; chapterBrief?: string | null; regionCount?: number } & SessionBranchGenerateContext,
): Promise<SessionBranchGenerateResult> {
  void input.regionCount;
  return generateFromService(input);
}

export async function generateSessionBranchModel(
  input: { chapterTitle: string; chapterBrief?: string | null } & SessionBranchGenerateContext,
): Promise<SessionBranchGenerateResult> {
  return generateFromService(input);
}

export type SessionBranchContinuation = {
  root?: Record<string, unknown>;
  regions?: Record<string, unknown>[];
  avenues?: Record<string, unknown>[];
  inquiries?: Record<string, unknown>[];
  regionFailures?: number;
  failed?: string[];
  settled?: string[];
  seedModel?: unknown;
};

/** Author seeds are used as-is. The host returns a complete tree, so nothing is grafted. */
export function sessionBranchContinuationFromSeed(
  _seed: SessionBranchModel | null | undefined,
): SessionBranchContinuation | null {
  void _seed;
  return null;
}

export async function generateSessionBranchOpening(
  input: { chapterTitle: string; chapterBrief?: string | null } & SessionBranchGenerateContext,
): Promise<
  | { ok: true; model: SessionBranchModel; continuation: null; done: true; embeddingsModelId?: string }
  | { ok: false; error: string }
> {
  const prepared = await generateFromService(input);
  if (!prepared.ok) return prepared;
  return {
    ok: true,
    model: prepared.model,
    continuation: null,
    done: true,
    embeddingsModelId: prepared.embeddingsModelId,
  };
}

export async function continueSessionBranchModel(input: {
  chapterTitle: string;
  chapterBrief?: string | null;
  continuation: SessionBranchContinuation;
} & SessionBranchGenerateContext): Promise<
  | { ok: true; model: SessionBranchModel; continuation: null; done: true }
  | { ok: false; error: string }
> {
  const existing = hydrateSessionBranchModel(input.continuation?.seedModel);
  if (existing?.branches.length) {
    return { ok: true, model: existing, continuation: null, done: true };
  }
  return {
    ok: false,
    error: "The uncertainty-model service returns a complete tree. Reload this session to generate one.",
  };
}
