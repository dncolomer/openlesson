/**
 * Owner dashboard: configure and run a knowledge-region simulation
 * for knowledge verification protocols.
 */
import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { parseJsonBody } from "@/lib/api/parse-body";
import { createRegionBodySchema } from "@/lib/schemas/regions";
import { requireAuthenticatedUser } from "@/lib/api/require-auth";
import { flowOwnedByUser, productFlowEmbeddingKind } from "@/lib/product-flow";
import { listFlowEmbeddingsForOwner } from "@/lib/flow-embedding-store";
import {
  clampSamplesPerStrategy,
  EXPLORATION_STRATEGIES,
  isSimulatedEmbedding,
  parseSimulationStrategies,
  protocolIdsFromRequestBody,
  REGION_SIMULATION_DEFAULT_SAMPLES,
  REGION_SIMULATION_MAX_SAMPLES,
  REGION_SIMULATION_MIN_SAMPLES,
} from "@/lib/regions/region-simulation";
import {
  AI_USE_DEFAULT_CHECKED,
  clampSamplesPerAiUse,
  parseAiUseCatalogIds,
  publicAiUseCatalog,
  REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE,
  REGION_SIMULATION_MAX_SAMPLES_PER_AI_USE,
  REGION_SIMULATION_MIN_SAMPLES_PER_AI_USE,
} from "@/lib/regions/region-simulation-ai-use-catalog";
import {
  enqueueRegionSimulation,
  jobsPublicPayload,
  tickRegionSimulationJob,
} from "@/lib/regions/region-simulation-jobs";
import { OPENROUTER_ORG_KEY_MISSING } from "@/lib/ai/openrouter";
import {
  loadOpenRouterApiKeyForOrganization,
  loadOpenRouterApiKeyForOwnerUser,
} from "@/lib/organization/org-backend-runtime";
import { problemsForSimulationFlow } from "@/lib/regions/region-simulation-run";
import { resolveDashboardOrganizationId } from "@/lib/organization/dashboard-organization";
import {
  getVerificationFlowById,
  listVerificationFlowsForDashboard,
  listVerificationResultsForFlowId,
} from "@/lib/protocols/verification-flow-repository";

export const runtime = "nodejs";
export const maxDuration = 60;

async function realSessionCountForFlow(input: {
  flowId: string;
  embeddings: readonly { flow_id?: string | null; source?: string | null; identity?: string | null }[];
}): Promise<number> {
  const fromEmbeddings = input.embeddings.filter(
    (row) => String(row.flow_id || "") === input.flowId && !isSimulatedEmbedding(row),
  ).length;
  if (fromEmbeddings > 0) return fromEmbeddings;
  const results = await listVerificationResultsForFlowId(input.flowId);
  return results.filter((row) => row.source !== "skill" || Boolean(row.identity)).length;
}

async function listedSimulationFlows(input: {
  ownerUserId: string;
  organizationId?: string | null;
  embeddings: readonly { flow_id?: string | null; source?: string | null; identity?: string | null }[];
}) {
  const flows = await listVerificationFlowsForDashboard({
    ownerUserId: input.ownerUserId,
    organizationId: input.organizationId,
  });
  return Promise.all(
    flows.map(async (flow) => ({
      id: flow.id,
      name: flow.name,
      challenge: flow.topic,
      questionCount: Math.max(1, problemsForSimulationFlow(flow).length),
      realSessionCount: await realSessionCountForFlow({
        flowId: flow.id,
        embeddings: input.embeddings,
      }),
    })),
  );
}

async function ownedSimulationFlow(
  flowId: string,
  userId: string,
  organizationId?: string | null,
): Promise<{
  id: string;
  name: string;
  workspaceId: string | null;
  problems: string[];
  answersModelSeed?: unknown;
} | null> {
  const flow = await getVerificationFlowById(flowId);
  if (!flow) return null;
  const org = String(organizationId || "").trim();
  const inOrg = org && String(flow.organizationId || "").trim() === org;
  if (!flowOwnedByUser(flow, userId) && !inOrg) return null;
  return {
    id: flow.id,
    name: flow.name,
    workspaceId: flow.workspaceId || null,
    problems: problemsForSimulationFlow(flow),
    answersModelSeed: flow.answersModelSeed ?? null,
  };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser();
    if (!auth.ok) return auth.response;
    let embeddings: Awaited<ReturnType<typeof listFlowEmbeddingsForOwner>> = [];
    try {
      embeddings = await listFlowEmbeddingsForOwner({
        ownerUserId: auth.user.id,
        flowKind: productFlowEmbeddingKind(),
      });
    } catch {
      embeddings = [];
    }
    const org = await resolveDashboardOrganizationId({
      req,
      userId: auth.user.id,
      email: auth.user.email,
    });
    if (!org.ok) return org.response;
    const organizationId = org.organizationId;
    const listed = await listedSimulationFlows({
      ownerUserId: auth.user.id,
      organizationId,
      embeddings,
    });
    return NextResponse.json({
      strategies: EXPLORATION_STRATEGIES.map((strategy) => ({
        id: strategy.id,
        name: strategy.name,
        description: strategy.description,
      })),
      defaultSamplesPerStrategy: REGION_SIMULATION_DEFAULT_SAMPLES,
      minSamplesPerStrategy: REGION_SIMULATION_MIN_SAMPLES,
      maxSamplesPerStrategy: REGION_SIMULATION_MAX_SAMPLES,
      aiUseCatalog: publicAiUseCatalog(),
      defaultChecked: AI_USE_DEFAULT_CHECKED,
      defaultSamplesPerAiUse: REGION_SIMULATION_DEFAULT_SAMPLES_PER_AI_USE,
      minSamplesPerAiUse: REGION_SIMULATION_MIN_SAMPLES_PER_AI_USE,
      maxSamplesPerAiUse: REGION_SIMULATION_MAX_SAMPLES_PER_AI_USE,
      protocols: listed,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load simulation setup";
    return jsonError(500, message);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuthenticatedUser();
    if (!auth.ok) return auth.response;
    const parsedBody = await parseJsonBody(req, createRegionBodySchema);
    if (!parsedBody.ok) return parsedBody.response;
    const body = parsedBody.data as Record<string, unknown>;
    const name = String(body.name || "").trim();
    if (!name) return jsonError(400, "name is required");
    const protocolIds = protocolIdsFromRequestBody(body);
    if (!protocolIds.length) return jsonError(400, "Select at least one protocol");
    const strategies = parseSimulationStrategies({
      strategyIds: body.strategyIds,
      customStrategies: body.customStrategies,
    });
    if (!strategies.length) return jsonError(400, "Select at least one exploration strategy");
    const samplesPerStrategy = clampSamplesPerStrategy(body.samplesPerStrategy);
    const includeHumanData = body.includeHumanData === true;
    const aiUseCatalogIds = parseAiUseCatalogIds(body.aiUseCatalogIds);
    const samplesPerAiUse = clampSamplesPerAiUse(body.samplesPerAiUse);
    const selectedFlows = aiUseCatalogIds.length ? protocolIds.slice(0, 1) : protocolIds;
    const org = await resolveDashboardOrganizationId({
      req,
      userId: auth.user.id,
      email: auth.user.email,
      body,
    });
    if (!org.ok) return org.response;
    const organizationId = org.organizationId;
    if (aiUseCatalogIds.length) {
      const openRouterKey =
        (await loadOpenRouterApiKeyForOrganization(organizationId)) ||
        (await loadOpenRouterApiKeyForOwnerUser(auth.user.id));
      if (!openRouterKey) return jsonError(400, OPENROUTER_ORG_KEY_MISSING);
    }

    const flows: Array<{
      id: string;
      name: string;
      workspaceId: string | null;
      problems: string[];
      answersModelSeed?: unknown;
    }> = [];
    for (const flowId of selectedFlows) {
      const flow = await ownedSimulationFlow(flowId, auth.user.id, organizationId);
      if (!flow) return jsonError(404, "Protocol not found");
      flows.push(flow);
    }

    const job = await enqueueRegionSimulation({
      ownerUserId: auth.user.id,
      organizationId,
      family: "exploration",
      name,
      kind: "verification",
      flows,
      strategies,
      samplesPerStrategy,
      includeHumanData,
      followUp: aiUseCatalogIds.length
        ? { family: "ai_use", catalogIds: aiUseCatalogIds, samplesPerAiUse }
        : null,
    });
    const ticked = await tickRegionSimulationJob(job.id);
    return NextResponse.json({
      ...jobsPublicPayload(ticked.job),
      explorationJobId: job.id,
      aiUseJobId: ticked.followUpJobId,
      pendingAiUseCatalogIds: aiUseCatalogIds,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to run simulation";
    return jsonError(500, message);
  }
}
