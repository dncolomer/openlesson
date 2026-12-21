import { after, NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-error-envelope";
import { requireResultsSimulationContext } from "@/lib/lti/results-simulation-load";
import {
  clampResultsSimulationSamples,
  parseResultsSimulationArchetypeIds,
  RESULTS_SIMULATION_AI_USE_SAMPLES,
  RESULTS_SIMULATION_ARCHETYPES,
  RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS,
  RESULTS_SIMULATION_DEFAULT_SAMPLES,
  RESULTS_SIMULATION_SAMPLE_CHOICES,
  strategiesFromResultsArchetypes,
} from "@/lib/lti/results-simulation";
import { resultsSimulationJobPayload } from "@/lib/lti/results-simulation-load";
import { AI_USE_CATALOG } from "@/lib/regions/region-simulation-ai-use-catalog";
import { regionSimulationAiUseEnabled } from "@/lib/regions/region-simulation-flags";
import { enqueueRegionSimulation, tickRegionSimulationJob } from "@/lib/regions/region-simulation-jobs";
import { problemsForSimulationFlow } from "@/lib/regions/region-simulation-run";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RouteProps {
  params: Promise<{ token: string }>;
}

export async function GET(_req: NextRequest, { params }: RouteProps) {
  try {
    const { token } = await params;
    const ctx = await requireResultsSimulationContext(token);
    if ("error" in ctx) return ctx.error;
    return NextResponse.json({
      archetypes: RESULTS_SIMULATION_ARCHETYPES,
      defaultArchetypeIds: RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS,
      sampleChoices: RESULTS_SIMULATION_SAMPLE_CHOICES,
      defaultSamplesPerStrategy: RESULTS_SIMULATION_DEFAULT_SAMPLES,
      aiUseEnabled: regionSimulationAiUseEnabled(),
      aiUseSamples: RESULTS_SIMULATION_AI_USE_SAMPLES,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load simulation options";
    return jsonError(500, message);
  }
}

export async function POST(req: NextRequest, { params }: RouteProps) {
  try {
    const { token } = await params;
    const ctx = await requireResultsSimulationContext(token);
    if ("error" in ctx) return ctx.error;
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    if (
      Object.prototype.hasOwnProperty.call(body, "strategy_ids") ||
      Object.prototype.hasOwnProperty.call(body, "strategyIds") ||
      Object.prototype.hasOwnProperty.call(body, "custom_strategies") ||
      Object.prototype.hasOwnProperty.call(body, "customStrategies") ||
      Object.prototype.hasOwnProperty.call(body, "reference_model") ||
      Object.prototype.hasOwnProperty.call(body, "pow_catalog_version") ||
      Object.prototype.hasOwnProperty.call(body, "idempotency_key")
    ) {
      return jsonError(400, "Use archetypes, samples_per_strategy, ai_use, and include_human_data.");
    }
    const archetypes = parseResultsSimulationArchetypeIds(body.archetypes);
    const strategies = strategiesFromResultsArchetypes(archetypes);
    const samplesPerStrategy = clampResultsSimulationSamples(
      body.samples_per_strategy ?? body.samplesPerStrategy ?? RESULTS_SIMULATION_DEFAULT_SAMPLES,
    );
    const includeHumanData =
      body.include_human_data === undefined && body.includeHumanData === undefined
        ? true
        : body.include_human_data === true || body.includeHumanData === true;
    const aiUse = regionSimulationAiUseEnabled() && (body.ai_use === true || body.aiUse === true);
    const label = String(body.label || "").trim().slice(0, 80);
    const job = await enqueueRegionSimulation({
      ownerUserId: ctx.ownerUserId,
      organizationId: ctx.organizationId,
      family: "exploration",
      name: label || ctx.flow.name || "Group simulation",
      kind: "verification",
      flows: [
        {
          id: ctx.flow.id,
          name: ctx.flow.name,
          problems: problemsForSimulationFlow(ctx.flow),
          unsysModelSeed: ctx.flow.unsysModelSeed ?? null,
        },
      ],
      strategies,
      samplesPerStrategy,
      includeHumanData,
      followUp: aiUse
        ? {
            family: "ai_use",
            catalogIds: AI_USE_CATALOG.map((row) => row.id),
            samplesPerAiUse: RESULTS_SIMULATION_AI_USE_SAMPLES,
          }
        : null,
    });
    after(() => tickRegionSimulationJob(job.id));
    return NextResponse.json(resultsSimulationJobPayload(job), { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to start simulation";
    return jsonError(500, message);
  }
}
