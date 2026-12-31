/**
 * App delivery layer for authored problems. The embeddings service is the
 * source of truth. verify_flows holds org delivery data plus a cached mirror
 * of the latest published version.
 */

import { resolveOrgEmbeddingsApiKey } from "@/lib/embeddings/org-keys";
import {
  createFlowcfgCatalogProblem,
  getFlowcfgCatalogProblem,
  getFlowcfgProblemDraft,
  listFlowcfgProblemVersions,
  normalizeFlowcfgTags,
  publishFlowcfgProblem,
  putFlowcfgProblemDraft,
  type FlowcfgCatalogProblem,
  type FlowcfgProblemVersionSummary,
} from "@/lib/flowcfg-embeddings-api";
import type { FlowEmbeddingRaw } from "@/lib/flow-embedding";
import { parseFlowOpeningCanvasScene } from "@/lib/work-canvas/flow-opening-canvas";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json, TableUpdate } from "@/lib/supabase/database.types";
import type { VerificationFlow } from "@/lib/protocols/verification-flow";
import { runVerificationCommand } from "@/lib/protocols/verification-flow-repository";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function embeddingsApiKeyForOrg(
  organizationId: string | null | undefined,
): Promise<string | null> {
  return resolveOrgEmbeddingsApiKey(organizationId);
}

export type CachedProblemMirror = {
  embeddingsProblemId: string;
  version: number | null;
  contentHash: string | null;
  draftHash: string | null;
  visibility: string | null;
  tags: string[];
  startingCanvas: unknown;
  title: string | null;
  statement: string | null;
};

export function mirrorFromHostProblem(problem: FlowcfgCatalogProblem): CachedProblemMirror {
  const hash =
    problem.host_response && typeof problem.host_response.content_hash === "string"
      ? problem.host_response.content_hash
      : problem.draft?.content_hash ?? null;
  return {
    embeddingsProblemId: problem.id,
    version: problem.published_version ?? problem.version,
    contentHash: hash,
    draftHash: problem.draft?.content_hash ?? null,
    visibility: problem.visibility ?? null,
    tags: problem.tags,
    startingCanvas: problem.starting_canvas ?? null,
    title: problem.title ?? null,
    statement: problem.statement ?? null,
  };
}

export async function refreshVerifyFlowProblemMirror(input: {
  flow: VerificationFlow;
  problem: FlowcfgCatalogProblem;
}): Promise<VerificationFlow> {
  const mirror = mirrorFromHostProblem(input.problem);
  const starting = parseFlowOpeningCanvasScene(mirror.startingCanvas);
  const updated = await runVerificationCommand({
    type: "update",
    ownerUserId: input.flow.ownerUserId,
    flowId: input.flow.id,
    embeddingsProblemId: mirror.embeddingsProblemId,
    name: mirror.title || undefined,
    topic: mirror.statement || undefined,
    openingCanvasScene: starting ?? input.flow.openingCanvasScene,
  });
  await writeVerifyFlowMirrorColumns({ flowId: input.flow.id, problem: input.problem });
  const flow = updated.ok && updated.flow ? updated.flow : input.flow;
  return {
    ...flow,
    embeddingsProblemId: mirror.embeddingsProblemId,
    embeddingsProblemVersion: mirror.version,
    embeddingsTags: mirror.tags,
    embeddingsStartingCanvas: mirror.startingCanvas,
    embeddingsVisibility: mirror.visibility,
    name: mirror.title || flow.name,
    topic: mirror.statement || flow.topic,
    openingCanvasScene: starting ?? flow.openingCanvasScene,
  };
}

export async function writeVerifyFlowMirrorColumns(input: {
  flowId: string;
  problem: FlowcfgCatalogProblem;
  draftOnly?: boolean;
}): Promise<void> {
  if (!isSupabaseAdminConfigured()) return;
  const mirror = mirrorFromHostProblem(input.problem);
  const admin = createAdminClient();
  const patch: Record<string, unknown> = {
    embeddings_problem_id: mirror.embeddingsProblemId,
    embeddings_draft_hash: mirror.draftHash,
    updated_at: new Date().toISOString(),
  };
  if (input.draftOnly === true) {
    await admin.from("verify_flows").update(patch as TableUpdate<"verify_flows">).eq("id", input.flowId);
    return;
  }
  await admin
    .from("verify_flows")
    .update({
      ...patch,
      embeddings_problem_version: mirror.version,
      embeddings_content_hash: mirror.contentHash,
      embeddings_visibility: mirror.visibility,
      embeddings_tags: mirror.tags,
      embeddings_starting_canvas: (mirror.startingCanvas ?? null) as Json,
      ...(mirror.title ? { name: mirror.title } : {}),
      ...(mirror.statement ? { topic: mirror.statement } : {}),
      ...(mirror.startingCanvas != null ? { opening_canvas_scene: mirror.startingCanvas as Json } : {}),
    } as TableUpdate<"verify_flows">)
    .eq("id", input.flowId);
}

export async function saveAuthoredDraft(input: {
  organizationId?: string | null;
  embeddingsProblemId?: string | null;
  title: string;
  statement: string;
  tags?: string[];
  startingCanvas?: unknown;
  raw?: FlowEmbeddingRaw | unknown;
  externalRef?: string | null;
  expectedBaseVersion?: number | null;
  createIfMissing?: boolean;
}): Promise<FlowcfgCatalogProblem> {
  const apiKey = await embeddingsApiKeyForOrg(input.organizationId);
  if (!apiKey) throw new Error("Embeddings host is not configured.");
  const existingId = text(input.embeddingsProblemId);
  const tags = normalizeFlowcfgTags(input.tags);
  if (existingId) {
    return putFlowcfgProblemDraft({
      problemId: existingId,
      title: input.title,
      statement: input.statement,
      tags,
      starting_canvas: input.startingCanvas,
      expected_base_version: input.expectedBaseVersion,
      apiKey,
    });
  }
  if (input.createIfMissing === false) {
    throw new Error("A catalog problem id is required.");
  }
  return createFlowcfgCatalogProblem({
    title: input.title,
    statement: input.statement,
    tags,
    starting_canvas: input.startingCanvas,
    visibility: "org",
    draft_only: true,
    external_ref: text(input.externalRef) || undefined,
    raw: input.raw,
    apiKey,
  });
}

export async function publishAuthoredProblem(input: {
  organizationId?: string | null;
  embeddingsProblemId: string;
  title?: string;
  statement?: string;
  tags?: string[];
  startingCanvas?: unknown;
  raw?: FlowEmbeddingRaw | unknown;
  expectedBaseVersion?: number | null;
  correction?: boolean;
  createIfMissing?: boolean;
  externalRef?: string | null;
}): Promise<FlowcfgCatalogProblem> {
  const apiKey = await embeddingsApiKeyForOrg(input.organizationId);
  if (!apiKey) throw new Error("Embeddings host is not configured.");
  let problemId = text(input.embeddingsProblemId);
  if (!problemId) {
    const created = await createFlowcfgCatalogProblem({
      title: text(input.title) || "Problem",
      statement: text(input.statement) || text(input.title) || "Problem",
      tags: normalizeFlowcfgTags(input.tags),
      starting_canvas: input.startingCanvas,
      visibility: "org",
      draft_only: true,
      external_ref: text(input.externalRef) || undefined,
      raw: input.raw,
      apiKey,
    });
    problemId = created.id;
  } else if (input.title || input.statement || input.tags || input.startingCanvas !== undefined) {
    await putFlowcfgProblemDraft({
      problemId,
      title: input.title,
      statement: input.statement,
      tags: input.tags,
      starting_canvas: input.startingCanvas,
      expected_base_version: input.expectedBaseVersion,
      apiKey,
    });
  }
  return publishFlowcfgProblem({
    problemId,
    expected_base_version: input.expectedBaseVersion,
    correction: input.correction,
    apiKey,
  });
}

export async function loadAuthoredProblemForOrg(input: {
  organizationId?: string | null;
  embeddingsProblemId: string;
}): Promise<FlowcfgCatalogProblem | null> {
  const apiKey = await embeddingsApiKeyForOrg(input.organizationId);
  if (!apiKey) return null;
  const fetched = await getFlowcfgCatalogProblem(input.embeddingsProblemId, { apiKey });
  if (!fetched.ok) return null;
  return fetched.problem;
}

export async function loadAuthoredDraftAndVersions(input: {
  organizationId?: string | null;
  embeddingsProblemId: string;
}): Promise<{
  published: FlowcfgCatalogProblem | null;
  draft: FlowcfgCatalogProblem | null;
  versions: FlowcfgProblemVersionSummary[];
}> {
  const apiKey = await embeddingsApiKeyForOrg(input.organizationId);
  if (!apiKey) return { published: null, draft: null, versions: [] };
  const [published, draft, versions] = await Promise.all([
    getFlowcfgCatalogProblem(input.embeddingsProblemId, { apiKey }),
    getFlowcfgProblemDraft(input.embeddingsProblemId, { apiKey }),
    listFlowcfgProblemVersions(input.embeddingsProblemId, { apiKey }),
  ]);
  return {
    published: published.ok ? published.problem : null,
    draft: draft.ok ? draft.problem : null,
    versions,
  };
}
