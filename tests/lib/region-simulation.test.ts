import { describe, expect, it, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  clampSamplesPerStrategy,
  customExplorationStrategyId,
  EXPLORATION_STRATEGIES,
  explorationStrategyById,
  isCustomExplorationStrategyId,
  isSimulatedEmbedding,
  matchSimulationProtocols,
  nextRegionSimulationWizardStep,
  nearestStrategyCluster,
  parseCustomExplorationStrategy,
  parseSimulationStrategies,
  protocolIdsFromRequestBody,
  parseRegionSimulationWizardStep,
  parseSimulationStrategiesWithRecovered,
  previousRegionSimulationWizardStep,
  regionIdFromSimulationJobPayload,
  regionSimulationFlowIds,
  REGION_SIMULATION_DEFAULT_SAMPLES,
  REGION_SIMULATION_FINISHED_WITHOUT_REGION,
  REGION_SIMULATION_FLOW_MATCH_LIMIT,
  REGION_SIMULATION_SOURCE,
  REGION_SIMULATION_WIZARD_STEPS,
  regionSimulationWizardCanAdvance,
  simulatedIdentityLabel,
  simulatedSampleCountsByStrategy,
  simulationClusterRegionName,
  splitRegionSimulationNdjson,
  studioEmbeddingOrigin,
} from "@/lib/regions/region-simulation";
import { regionSimulationJobsEnabled } from "@/lib/regions/region-simulation-flags";
import { removeRegionSimulationSamples } from "@/lib/regions/region-simulation-run";
import {
  enqueueRegionSimulation,
  REGION_SIM_MAX_TICK_FAILURES,
  regionSimulationHostJobRequest,
  regionSimulationPlanTotal,
  resetRegionSimulationJobsForTests,
  tickRegionSimulationJob,
  type RegionSimulationJobRow,
} from "@/lib/regions/region-simulation-jobs";
import { problemsForSimulationFlow } from "@/lib/regions/region-simulation-run";
import type { ExplorationStrategy } from "@/lib/regions/region-simulation";
import type { FlowPowRow } from "@/lib/flow-embedding";
import {
  listFlowEmbeddingsForOwner,
  persistCompletedFlowEmbedding,
  resetFlowEmbeddingStore,
} from "@/lib/flow-embedding-store";
import { presentDashboardKnowledgeRegions } from "@/lib/dashboard-knowledge-regions";
import {
  parseRegionSimulationClusterStrategyId,
  presentKnowledgeRegionDetails,
} from "@/lib/regions/knowledge-region-details";

vi.mock("@/lib/flowcfg-simulate-api", () => import("../helpers/simulation-host-stub"));

import {
  failNextSimulationHostPolls,
  resetSimulationHostStub,
  simulationHostCalls,
} from "../helpers/simulation-host-stub";

const ROOT = join(__dirname, "../..");

function read(path: string): string {
  return readFileSync(join(ROOT, path), "utf8");
}

async function runJobToEnd(jobId: string): Promise<RegionSimulationJobRow> {
  let ticked = await tickRegionSimulationJob(jobId);
  for (let i = 0; i < 10 && ticked.shouldContinue; i += 1) {
    ticked = await tickRegionSimulationJob(jobId);
  }
  return ticked.job;
}

/** Enqueue an exploration job and tick it against the stub host until it finishes. */
async function simulate(input: {
  ownerUserId: string;
  name: string;
  flows: { id: string; name: string; problems: string[] }[];
  strategies: ExplorationStrategy[];
  samplesPerStrategy?: number;
  includeHumanData?: boolean;
  regionId?: string;
  startIndexByStrategy?: Record<string, number>;
}): Promise<RegionSimulationJobRow> {
  const job = await enqueueRegionSimulation({
    ...input,
    family: "exploration",
    kind: "verification",
    samplesPerStrategy: input.samplesPerStrategy ?? 3,
  });
  return runJobToEnd(job.id);
}

describe("region simulation", () => {
  beforeEach(() => {
    resetFlowEmbeddingStore("memory");
    resetRegionSimulationJobsForTests();
    resetSimulationHostStub();
  });

  it("publishes a short active-inference catalog with instructions", () => {
    expect(EXPLORATION_STRATEGIES.map((row) => row.id)).toEqual([
      "exploit-heavy",
      "information-seeking",
      "novelty-seeking",
      "balanced",
      "narrow-and-deep",
    ]);
    for (const strategy of EXPLORATION_STRATEGIES) {
      expect(strategy.description.length).toBeGreaterThan(10);
      expect(strategy.instructions.length).toBeGreaterThan(20);
    }
    expect(explorationStrategyById("exploit-heavy")?.name).toBe("Exploit-heavy");
    expect(REGION_SIMULATION_DEFAULT_SAMPLES).toBe(12);
    expect(clampSamplesPerStrategy(1)).toBe(3);
    expect(clampSamplesPerStrategy(99)).toBe(48);
  });

  it("starts one host job per simulation and sends no model key", async () => {
    const custom = parseCustomExplorationStrategy({
      name: "Cautious",
      instructions: "Ask more questions before you commit to an answer.",
    })!;
    const job = await enqueueRegionSimulation({
      ownerUserId: "owner-host",
      family: "exploration",
      name: "Limits styles",
      kind: "verification",
      flows: [{ id: "flow-a", name: "Limits", problems: ["ε-δ", "one-sided"] }],
      strategies: [explorationStrategyById("exploit-heavy")!, custom],
      samplesPerStrategy: 3,
      startIndexByStrategy: { "exploit-heavy": 4 },
    });
    expect(regionSimulationPlanTotal(job.plan)).toBe(6);
    expect(job.plan).not.toHaveProperty("items");
    const finished = await runJobToEnd(job.id);
    expect(finished.status).toBe("done");
    expect(finished.plan_cursor).toBe(6);
    const creates = simulationHostCalls.filter((call) => call.op === "create");
    expect(creates).toHaveLength(1);
    const body = creates[0]!.body!;
    expect(body.idempotencyKey).toBe(job.id);
    expect(body.strategies).toEqual([
      { id: "exploit-heavy" },
      { id: custom.id, name: "Cautious", instructions: custom.instructions },
    ]);
    expect(body.startIndexByStrategy).toEqual({ "exploit-heavy": 4 });
    expect(JSON.stringify(body)).not.toMatch(/api_?key/i);
    expect(read("lib/regions/region-simulation-jobs.ts")).not.toContain("simulateExplorationWalk");
    expect(read("lib/regions/region-simulation-jobs.ts")).not.toContain("loadOpenRouterApiKey");
  });

  it("retries host hiccups and fails the job after repeated errors", async () => {
    const job = await enqueueRegionSimulation({
      ownerUserId: "owner-retry",
      family: "exploration",
      name: "Retry",
      kind: "verification",
      flows: [{ id: "flow-a", name: "Limits", problems: ["ε-δ"] }],
      strategies: [explorationStrategyById("balanced")!],
      samplesPerStrategy: 3,
    });
    failNextSimulationHostPolls(1);
    const first = await tickRegionSimulationJob(job.id);
    expect(first.shouldContinue).toBe(true);
    expect(first.job.status).toBe("running");
    expect(first.job.checkpoint?.failures).toBe(1);
    expect(first.job.checkpoint?.host_job_id).toMatch(/^wrun_/);
    const second = await tickRegionSimulationJob(job.id);
    expect(second.job.status).toBe("done");
    expect(simulationHostCalls.filter((call) => call.op === "create")).toHaveLength(1);

    const doomed = await enqueueRegionSimulation({
      ownerUserId: "owner-retry",
      family: "exploration",
      name: "Doomed",
      kind: "verification",
      flows: [{ id: "flow-a", name: "Limits", problems: ["ε-δ"] }],
      strategies: [explorationStrategyById("balanced")!],
      samplesPerStrategy: 3,
    });
    failNextSimulationHostPolls(REGION_SIM_MAX_TICK_FAILURES);
    let last = await tickRegionSimulationJob(doomed.id);
    for (let i = 1; i < REGION_SIM_MAX_TICK_FAILURES; i += 1) {
      last = await tickRegionSimulationJob(doomed.id);
    }
    expect(last.job.status).toBe("failed");
    expect(last.shouldContinue).toBe(false);
  });

  it("counts existing simulated samples per strategy so added samples get new run ids", () => {
    const counts = simulatedSampleCountsByStrategy(
      [
        { flow_id: "flow-a", source: REGION_SIMULATION_SOURCE, identity: "Simulated · Exploit-heavy" },
        { flow_id: "flow-a", source: REGION_SIMULATION_SOURCE, identity: "Simulated · Exploit-heavy" },
        { flow_id: "flow-b", source: REGION_SIMULATION_SOURCE, identity: "Simulated · Exploit-heavy" },
        { flow_id: "flow-a", source: "runner", identity: "ada" },
      ],
      [{ id: "flow-a" }],
      [explorationStrategyById("exploit-heavy")!, explorationStrategyById("balanced")!],
    );
    expect(counts).toEqual({ "exploit-heavy": 2 });
  });

  it("labels a host walk as simulated", async () => {
    await simulate({
      ownerUserId: "owner-label",
      name: "Labels",
      flows: [{ id: "flow-a", name: "Limits", problems: ["What is a limit?"] }],
      strategies: [explorationStrategyById("exploit-heavy")!],
    });
    const stored = await listFlowEmbeddingsForOwner({ ownerUserId: "owner-label", flowKind: "verify" });
    const walk = stored.find((row) => row.source === REGION_SIMULATION_SOURCE)!;
    expect(walk.identity).toBe("Simulated · Exploit-heavy");
    const pow: FlowPowRow[] = walk.raw?.pow || [];
    expect(pow.length).toBeGreaterThan(0);
    expect(pow[0]?.tool_name).toBe(REGION_SIMULATION_SOURCE);
    expect(pow[0]?.metadata?.simulated).toBe(true);
    expect(pow[0]?.metadata?.strategyId).toBe("exploit-heavy");
    expect(pow[0]?.metadata?.instructions).toContain("cheapest");
    expect(simulatedIdentityLabel("Exploit-heavy")).toBe("Simulated · Exploit-heavy");
    expect(
      isSimulatedEmbedding({
        source: REGION_SIMULATION_SOURCE,
        identity: simulatedIdentityLabel("Exploit-heavy"),
      }),
    ).toBe(true);
    expect(studioEmbeddingOrigin({ source: "runner", identity: "ada" })).toBe("human");
  });

  it("runs the requested samples per strategy and keeps humans out of strategy clusters", async () => {
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-1",
      flowKind: "verify",
      flowId: "flow-a",
      runId: "human-1",
      identity: "ada",
      source: "runner",
      pow: [{ type: "speech", tool_name: "runner", timestamp_ms: 1, payload: "real proof" }],
    });
    const job = await simulate({
      ownerUserId: "owner-1",
      name: "Limits styles",
      flows: [{ id: "flow-a", name: "Limits", problems: ["ε-δ"] }],
      strategies: [explorationStrategyById("exploit-heavy")!, explorationStrategyById("balanced")!],
      includeHumanData: true,
    });
    expect(job.status).toBe("done");
    expect(job.status).toBe("done");
    expect(job.progress.every((row) => row.done === 3 && row.total === 3)).toBe(true);
    const stored = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-1",
      flowKind: "verify",
    });
    const simulated = stored.filter((row) => row.source === REGION_SIMULATION_SOURCE);
    expect(simulated).toHaveLength(6);
    expect(simulated.every((row) => String(row.identity).startsWith("Simulated ·"))).toBe(true);
    expect(simulated.filter((row) => row.identity === "Simulated · Balanced")).toHaveLength(3);
    expect(stored.some((row) => row.identity === "ada" && row.source === "runner")).toBe(true);
    expect(read("lib/regions/region-simulation-run.ts")).toContain("flowLinkDefinesReference");
    expect(simulationClusterRegionName("Limits styles", "Exploit-heavy")).toBe(
      "Limits styles · Exploit-heavy",
    );
    const nearest = nearestStrategyCluster([1, 0], [
      { id: "a", centroid: [1, 0] },
      { id: "b", centroid: [0, 1] },
    ]);
    expect(nearest?.id).toBe("a");
  });

  it("hides strategy clusters from the knowledge-region table", () => {
    const regions = presentDashboardKnowledgeRegions(
      [
        {
          id: "parent",
          name: "Limits styles",
          owner_user_id: "me",
          description: "region-simulation: 1 flows",
          subject_count: 6,
          created_at: "2026-11-09",
        },
        {
          id: "cluster",
          name: "Limits styles · Exploit-heavy",
          owner_user_id: "me",
          description: "region-simulation-cluster:exploit-heavy",
          subject_count: 3,
          created_at: "2026-11-09",
        },
      ],
      "me",
    );
    expect(regions.map((row) => row.id)).toEqual(["parent"]);
  });

  it("uses the same simulation setup for knowledge verification protocols", () => {
    const setup = read("components/product-flow/region-simulation-setup.tsx");
    expect(setup).toContain("PRODUCT_CREATE_SHELL");
    expect(setup).toContain("FlowWizardSteps");
    expect(setup).toContain("data-region-simulation-wizard");
    expect(setup).toContain("REGION_SETUP_WIZARD_STEPS");
    expect(setup).toContain("sm:grid-cols-2");
    expect(setup).not.toContain("lg:grid-cols-2");
    expect(setup).not.toContain("max-w-3xl");
    expect(setup).not.toContain("max-w-5xl");
    expect(setup).not.toContain("max-w-[96rem]");
    expect(setup).not.toContain("data-region-kind");
    expect(setup).toContain("data-run-simulation");
    expect(setup).toContain("data-region-simulation-setup");
    expect(setup).toContain("data-region-simulation-review");
    expect(setup).toContain("data-region-simulation-result");
    expect(setup).toContain("Include data from real humans in these protocols");
    expect(setup).toContain("Generate simulated data");
    expect(setup).not.toContain("Run another simulation");
    expect(setup).toContain("Open details");
    expect(setup).toContain("data-open-region-details");
    expect(setup).toContain("productRegionPagePath");
    expect(setup).not.toContain("productRegionStudioPath");
    expect(setup).not.toContain("Open in Data Studio");
    expect(setup).toContain("data-region-simulation-progress");
    expect(setup).toContain("data-region-simulation-progress-overall");
    expect(setup).toContain("regionSimulationProgressOverall");
    expect(setup).toContain("data-region-simulation-flow-search");
    expect(setup).toContain("data-region-simulation-flow-matches");
    expect(setup).not.toContain("data-region-simulation-add-custom");
    expect(setup).not.toContain("data-region-simulation-custom-name");
    expect(setup).not.toContain("data-region-simulation-custom-instructions");
    expect(setup).toContain("data-region-simulation-ai-use");
    expect(setup).toContain("setAiUseCatalogIds([])");
    expect(setup).toContain("regionSimulationJobsPath");
    expect(setup).toContain("interpretRegionSimulationJobPayload");
    expect(setup).toContain("pollRegionSimulationJob");
    expect(setup).not.toContain("/api/dashboard/region-simulation/jobs");
    expect(setup).not.toContain("customStrategies");
    expect(setup).toContain("EXPLORATION_STRATEGY_IDS");
    expect(setup).toContain("REGION_SIMULATION_FLOW_MATCH_LIMIT");
    expect(setup).not.toContain("kind=${kind}");
    const route = read("app/api/lti/region-simulation/route.ts");
    expect(route).toContain("customStrategies: body.customStrategies");
    expect(route).toContain("parseSimulationStrategies");
    expect(route).toContain("enqueueRegionSimulation");
    expect(route).toContain("{ status: 202 }");
    expect(route).toContain("after(() => tickRegionSimulationJob(job.id))");
    expect(route).not.toContain("await tickRegionSimulationJob(job.id)");
    expect(route).toContain("defaultChecked: AI_USE_DEFAULT_CHECKED");
    expect(route).toContain("readLtiInstructorSession");
    expect(route).toContain("listVerificationFlowsForOwnerUserId");
    expect(route).not.toContain("listSolveFlowsForOwnerUserId");
    expect(route).not.toContain("listCalibrationFlowsForOwnerUserId");
    expect(route).toContain("productFlowEmbeddingKind");
    expect(route).toContain("challenge: flow.topic");
    expect(route).toContain("protocols: listed");
    expect(route).toContain("protocolIdsFromRequestBody");
    expect(route).toContain("organizationId: auth.session.organizationId");
    expect(route).toContain("contentInLaunchOrganization");
    expect(route).not.toContain("body.flowIds");
    expect(route).not.toContain("flow.goal");
    expect(read("app/lti/regions/new/page.tsx")).toContain("RegionSimulationSetup");
    expect(setup).toContain("REGION_SIMULATION_FINISHED_WITHOUT_REGION");
    expect(setup).toContain("splitRegionSimulationNdjson");
    expect(setup).toContain("regionIdFromSimulationJobPayload");
    expect(setup).toContain("payload.type === \"jobs\"");
    expect(setup).not.toContain('String(payload.regionId || "")');
  });

  it("parses a trailing simulation result line without a newline", () => {
    const resultLine = JSON.stringify({ type: "result", id: "region-1", persisted: true });
    const pending = splitRegionSimulationNdjson(`${resultLine}`, false);
    expect(pending.payloads).toEqual([]);
    expect(pending.leftover).toBe(resultLine);
    const flushed = splitRegionSimulationNdjson(pending.leftover, true);
    expect(flushed.leftover).toBe("");
    expect(flushed.payloads).toEqual([{ type: "result", id: "region-1", persisted: true }]);
    const jobs = splitRegionSimulationNdjson(
      JSON.stringify({ type: "jobs", jobId: "job-1", regionId: null }),
      true,
    );
    expect(jobs.payloads[0]).toMatchObject({ type: "jobs", jobId: "job-1" });
    expect(regionIdFromSimulationJobPayload({ type: "jobs", regionId: null })).toBe("");
    expect(regionIdFromSimulationJobPayload({ regionId: "region-9" })).toBe("region-9");
    expect(REGION_SIMULATION_FINISHED_WITHOUT_REGION).toBe("Simulation finished without a region");
  });

  it("always enables durable simulation jobs", () => {
    expect(regionSimulationJobsEnabled()).toBe(true);
    expect(read("lib/regions/region-simulation-jobs.ts")).toContain("await refreshAfterTick(job)");
    expect(read("lib/regions/region-simulation-jobs.ts")).not.toContain("/* next tick retries */");
    const persist = read("lib/regions/region-simulation-run.ts");
    expect(persist).toContain("verify_flow_id: input.flowId");
    expect(persist).not.toContain("product: input.kind");
  });

  it("advances create-region wizard steps with the same chrome as protocol create", () => {
    expect([...REGION_SIMULATION_WIZARD_STEPS]).toEqual([
      "name",
      "protocols",
      "explore",
      "ai-use",
      "run",
    ]);
    expect(parseRegionSimulationWizardStep("explore")).toBe("explore");
    expect(parseRegionSimulationWizardStep("nope")).toBe("name");
    expect(nextRegionSimulationWizardStep("name")).toBe("protocols");
    expect(nextRegionSimulationWizardStep("run")).toBe("run");
    expect(previousRegionSimulationWizardStep("protocols")).toBe("name");
    expect(previousRegionSimulationWizardStep("name")).toBe("name");
    expect(
      regionSimulationWizardCanAdvance("name", { name: "", protocolIds: [], strategyIds: [] }),
    ).toBe(false);
    expect(
      regionSimulationWizardCanAdvance("name", { name: "Limits", protocolIds: [], strategyIds: [] }),
    ).toBe(true);
    expect(
      regionSimulationWizardCanAdvance("protocols", {
        name: "Limits",
        protocolIds: [],
        strategyIds: ["balanced"],
      }),
    ).toBe(false);
    expect(
      regionSimulationWizardCanAdvance("protocols", {
        name: "Limits",
        protocolIds: ["flow-1"],
        strategyIds: [],
      }),
    ).toBe(true);
    expect(
      regionSimulationWizardCanAdvance("explore", {
        name: "Limits",
        protocolIds: ["flow-1"],
        strategyIds: [],
      }),
    ).toBe(false);
    expect(
      regionSimulationWizardCanAdvance("ai-use", {
        name: "Limits",
        protocolIds: ["flow-1"],
        strategyIds: ["balanced"],
      }),
    ).toBe(true);
    expect(
      regionSimulationWizardCanAdvance("run", {
        name: "Limits",
        protocolIds: ["flow-1"],
        strategyIds: ["balanced"],
      }),
    ).toBe(true);
    expect(protocolIdsFromRequestBody({ protocolIds: [" p1 ", "", "p2"] })).toEqual(["p1", "p2"]);
    expect(protocolIdsFromRequestBody({ protocol_ids: [" p1 ", "", "p2"] })).toEqual(["p1", "p2"]);
    expect(protocolIdsFromRequestBody({ flowIds: ["legacy"] })).toEqual([]);
  });

  it("stores protocol simulations on verification embeddings", async () => {
    const job = await simulate({
      ownerUserId: "owner-proto",
      name: "Gaussian packet",
      flows: [{ id: "flow-s", name: "Normalize", problems: ["Find A"] }],
      strategies: [explorationStrategyById("exploit-heavy")!],
    });
    expect(job.status).toBe("done");
    const stored = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-proto",
      flowKind: "verify",
    });
    expect(stored.filter((row) => row.source === REGION_SIMULATION_SOURCE)).toHaveLength(3);
  });

  it("matches a short list of flows from a search query", () => {
    const flows = [
      { id: "1", name: "Limits", topic: "calc" },
      { id: "2", name: "Integrals", topic: "calc" },
      { id: "3", name: "Series", topic: "calc" },
      { id: "4", name: "ODE", topic: "diff" },
      { id: "5", name: "PDE", topic: "diff" },
      { id: "6", name: "Algebra", topic: "alg" },
    ];
    expect(REGION_SIMULATION_FLOW_MATCH_LIMIT).toBe(4);
    expect(matchSimulationProtocols(flows, "").map((flow) => flow.id)).toEqual(["1", "2", "3", "4"]);
    expect(matchSimulationProtocols(flows, "diff").map((flow) => flow.id)).toEqual(["4", "5"]);
    expect(matchSimulationProtocols(flows, "algebra").map((flow) => flow.id)).toEqual(["6"]);
    expect(matchSimulationProtocols(flows, "missing")).toEqual([]);
  });

  it("parses custom exploration strategies as simulation prompts", () => {
    expect(parseCustomExplorationStrategy({ name: "Cautious" })).toBeNull();
    const fromPrompt = parseCustomExplorationStrategy({
      prompt: "Go slow and ask more questions.",
    });
    expect(fromPrompt?.instructions).toContain("Go slow");
    expect(fromPrompt?.name).toBe("Go slow and ask more");
    expect(parseCustomExplorationStrategy("Stay on substitution.")?.instructions).toContain(
      "Stay on substitution",
    );
    const parsed = parseCustomExplorationStrategy({
      name: "Cautious",
      prompt: "Ask more questions before you commit to an answer.",
    });
    expect(parsed?.name).toBe("Cautious");
    expect(parsed?.instructions).toContain("Ask more questions");
    expect(isCustomExplorationStrategyId(parsed?.id)).toBe(true);
    expect(parsed?.id).toBe(
      customExplorationStrategyId("Cautious", "Ask more questions before you commit to an answer."),
    );
    const mixed = parseSimulationStrategies({
      strategyIds: ["exploit-heavy", parsed!.id, "unknown"],
      customStrategies: [parsed],
    });
    expect(mixed.map((row) => row.id)).toEqual(["exploit-heavy", parsed!.id]);
    expect(mixed[1]?.instructions).toContain("Ask more questions");
    const appended = parseSimulationStrategies({
      strategyIds: ["balanced"],
      customStrategies: [{ prompt: "Ask more questions before you commit to an answer." }],
    });
    expect(appended.map((row) => row.id)).toEqual([
      "balanced",
      parseCustomExplorationStrategy({
        prompt: "Ask more questions before you commit to an answer.",
      })!.id,
    ]);
  });

  it("walks a custom strategy from its prompt and stores the instructions", async () => {
    const custom = parseCustomExplorationStrategy({
      name: "Cautious",
      instructions: "Take the slowest path and ask more questions before answering.",
    })!;
    const other = parseCustomExplorationStrategy({
      name: "Impulsive",
      instructions: "Commit immediately to the cheapest first step and stop.",
    })!;
    expect(custom.id).not.toBe(other.id);
    const job = await simulate({
      ownerUserId: "owner-custom",
      name: "Custom styles",
      flows: [{ id: "flow-a", name: "Limits", problems: ["ε-δ"] }],
      strategies: [custom],
    });
    expect(job.status).toBe("done");
    const stored = await listFlowEmbeddingsForOwner({ ownerUserId: "owner-custom", flowKind: "verify" });
    const walks = stored.filter((row) => row.identity === "Simulated · Cautious");
    expect(walks).toHaveLength(3);
    const pow: FlowPowRow[] = walks[0]?.raw?.pow || [];
    expect(pow[0]?.metadata?.strategyId).toBe(custom.id);
    expect(pow[0]?.metadata?.instructions).toBe(custom.instructions);
    expect(
      parseRegionSimulationClusterStrategyId(`region-simulation-cluster:${custom.id}`),
    ).toBe(custom.id);
  });

  it("stores leftover calibration-named simulations as verification embeddings", async () => {
    const job = await simulate({
      ownerUserId: "owner-cal",
      name: "Limits scout",
      flows: [{ id: "flow-c", name: "Scout", problems: ["What is a limit?"] }],
      strategies: [explorationStrategyById("balanced")!],
    });
    expect(job.status).toBe("done");
    const stored = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-cal",
      flowKind: "verify",
    });
    expect(stored.filter((row) => row.source === REGION_SIMULATION_SOURCE)).toHaveLength(3);
  });

  it("adds custom simulated samples to an existing region and removes them", async () => {
    await persistCompletedFlowEmbedding({
      ownerUserId: "owner-mutate",
      flowKind: "verify",
      flowId: "flow-a",
      runId: "human-mutate",
      identity: "ada",
      source: "runner",
      pow: [{ type: "speech", tool_name: "runner", timestamp_ms: 1, payload: "real proof" }],
    });
    const flows = [{ id: "flow-a", name: "Limits", problems: ["ε-δ"] }];
    const created = await simulate({
      ownerUserId: "owner-mutate",
      name: "Limits styles",
      flows,
      strategies: [explorationStrategyById("exploit-heavy")!],
      includeHumanData: true,
    });
    const regionId = created.region_id || "limits-mutate";
    const custom = parseCustomExplorationStrategy({
      name: "Cautious",
      instructions: "Ask more questions before you commit to an answer.",
    })!;
    const added = await simulate({
      ownerUserId: "owner-mutate",
      regionId,
      name: "Limits styles",
      flows,
      strategies: [custom],
    });
    expect(added.region_id).toBe(regionId);
    expect(added.plan_cursor).toBe(3);
    const afterAdd = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-mutate",
      flowKind: "verify",
    });
    const simulatedAfterAdd = afterAdd.filter((row) => row.source === REGION_SIMULATION_SOURCE);
    expect(simulatedAfterAdd).toHaveLength(6);
    expect(
      simulatedAfterAdd.every(
        (row) =>
          row.source === REGION_SIMULATION_SOURCE &&
          String(row.identity).startsWith("Simulated ·"),
      ),
    ).toBe(true);
    expect(simulatedAfterAdd.filter((row) => row.identity === "Simulated · Cautious")).toHaveLength(
      3,
    );
    expect(afterAdd.some((row) => row.identity === "ada" && row.source === "runner")).toBe(true);

    const cautiousIds = simulatedAfterAdd
      .filter((row) => row.identity === "Simulated · Cautious")
      .map((row) => row.id);
    const removedSampleId = cautiousIds[0]!;
    const afterSampleRemove = await removeRegionSimulationSamples({
      ownerUserId: "owner-mutate",
      regionId,
      name: "Limits styles",
      flows,
      sampleIds: [removedSampleId],
    });
    expect(afterSampleRemove.removedSampleIds).toContain(removedSampleId);
    const afterOneGone = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-mutate",
      flowKind: "verify",
    });
    expect(afterOneGone.some((row) => row.id === removedSampleId)).toBe(false);
    expect(afterOneGone.some((row) => row.identity === "ada")).toBe(true);

    const afterClusterRemove = await removeRegionSimulationSamples({
      ownerUserId: "owner-mutate",
      regionId,
      name: "Limits styles",
      flows,
      strategyIds: ["exploit-heavy"],
    });
    expect(afterClusterRemove.clusters.map((cluster) => cluster.strategyName)).toEqual(["Cautious"]);
    const leftover = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-mutate",
      flowKind: "verify",
    });
    const leftoverSimulated = leftover.filter((row) => row.source === REGION_SIMULATION_SOURCE);
    expect(leftoverSimulated.every((row) => row.identity === "Simulated · Cautious")).toBe(true);
    expect(leftoverSimulated).toHaveLength(2);
    expect(leftoverSimulated.some((row) => row.id === removedSampleId)).toBe(false);
    expect(leftover.some((row) => row.identity === "ada" && row.source === "runner")).toBe(true);

    const removedDetails = presentKnowledgeRegionDetails({
      parent: afterClusterRemove.parentRow,
      clusters: afterClusterRemove.clusterRows,
      embeddings: leftover,
      flowNames: { "flow-a": "Limits" },
    });
    expect(removedDetails?.simulatedCount).toBe(2);
    expect(removedDetails?.strategies.map((row) => row.name)).toEqual(["Cautious"]);
    expect(removedDetails?.samples.map((row) => row.id)).not.toContain(removedSampleId);
    expect(
      removedDetails?.samples.some((row) => row.identity === "Simulated · Exploit-heavy"),
    ).toBe(false);
    expect(removedDetails?.samples.some((row) => row.identity === "ada")).toBe(true);
    expect(
      leftoverSimulated.map((row) => row.identity).sort(),
    ).toEqual(["Simulated · Cautious", "Simulated · Cautious"]);
  });

  it("keeps mutate flows on this region's seed and cluster embeddings", () => {
    const ids = regionSimulationFlowIds({
      seedFlowId: "flow-a",
      embeddings: [
        {
          flow_id: "flow-a",
          source: REGION_SIMULATION_SOURCE,
          identity: "Simulated · Exploit-heavy",
        },
        {
          flow_id: "flow-b",
          source: REGION_SIMULATION_SOURCE,
          identity: "Simulated · Exploit-heavy",
        },
        {
          flow_id: "flow-c",
          source: "runner",
          identity: "ada",
        },
      ],
      strategies: [{ id: "exploit-heavy", name: "Exploit-heavy" }],
    });
    expect(ids).toEqual(["flow-a"]);
    const route = read("lib/pow-api/agent-knowledge-region-management.ts");
    expect(route).toContain("regionSimulationFlowIds");
    expect(route).toContain("parseSimulationStrategiesWithRecovered");
    expect(route).not.toContain("listVerificationFlowsForOwnerUserId");
    expect(route).not.toContain("listSolveFlowsForOwnerUserId");
  });

  it("remove on region A leaves region B samples of the same strategy", async () => {
    const flowA = { id: "flow-a", name: "Limits", problems: ["ε-δ"] };
    const flowB = { id: "flow-b", name: "Series", problems: ["sum"] };
    await simulate({
      ownerUserId: "owner-isolate",
      name: "Region A",
      flows: [flowA],
      strategies: [explorationStrategyById("exploit-heavy")!],
    });
    await simulate({
      ownerUserId: "owner-isolate",
      name: "Region B",
      flows: [flowB],
      strategies: [explorationStrategyById("exploit-heavy")!],
    });
    const before = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-isolate",
      flowKind: "verify",
    });
    expect(
      before.filter(
        (row) => row.flow_id === "flow-b" && row.source === REGION_SIMULATION_SOURCE,
      ),
    ).toHaveLength(3);
    await removeRegionSimulationSamples({
      ownerUserId: "owner-isolate",
      regionId: "region-a",
      name: "Region A",
      flows: [flowA, flowB],
      strategyIds: ["exploit-heavy"],
    });
    const leftover = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-isolate",
      flowKind: "verify",
    });
    expect(
      leftover.filter(
        (row) => row.flow_id === "flow-a" && row.source === REGION_SIMULATION_SOURCE,
      ),
    ).toHaveLength(0);
    expect(
      leftover.filter(
        (row) => row.flow_id === "flow-b" && row.source === REGION_SIMULATION_SOURCE,
      ),
    ).toHaveLength(3);
    expect(
      leftover
        .filter((row) => row.flow_id === "flow-b")
        .every((row) => row.identity === "Simulated · Exploit-heavy"),
    ).toBe(true);
  });

  it("adds more samples of an existing custom strategy from recovered instructions", async () => {
    const custom = parseCustomExplorationStrategy({
      name: "Cautious",
      instructions: "Ask more questions before you commit to an answer.",
    })!;
    expect(
      parseSimulationStrategies({ strategyIds: [custom.id] }).map((row) => row.id),
    ).toEqual([]);
    const flows = [{ id: "flow-a", name: "Limits", problems: ["ε-δ"] }];
    await simulate({
      ownerUserId: "owner-custom-again",
      name: "Limits styles",
      flows,
      strategies: [custom],
    });
    const stored = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-custom-again",
      flowKind: "verify",
    });
    const recovered = parseSimulationStrategiesWithRecovered({
      strategyIds: [custom.id],
      embeddings: stored,
    });
    expect(recovered.map((row) => row.id)).toEqual([custom.id]);
    expect(recovered[0]?.instructions).toContain("Ask more questions");
    const added = await simulate({
      ownerUserId: "owner-custom-again",
      regionId: "limits-custom-again",
      name: "Limits styles",
      flows,
      strategies: recovered,
      startIndexByStrategy: simulatedSampleCountsByStrategy(stored, flows, recovered),
    });
    expect(added.status).toBe("done");
    expect(added.plan_cursor).toBe(3);
    const after = await listFlowEmbeddingsForOwner({
      ownerUserId: "owner-custom-again",
      flowKind: "verify",
    });
    expect(after.filter((row) => row.identity === "Simulated · Cautious")).toHaveLength(6);
    expect(read("lib/regions/region-simulation.ts")).toContain(
      "parseSimulationStrategiesWithRecovered",
    );
  });

  it("exposes trash on the region edit view without custom simulated behaviour", () => {
    const detailsPage = read("components/product-flow/knowledge-region-page.tsx");
    expect(detailsPage).toContain("data-knowledge-region-details");
    expect(detailsPage).toContain("data-knowledge-region-edit");
    expect(detailsPage).not.toContain("data-knowledge-region-add-simulation");
    expect(detailsPage).not.toContain("data-knowledge-region-add-custom");
    expect(detailsPage).not.toContain("data-knowledge-region-custom-name");
    expect(detailsPage).not.toContain("data-knowledge-region-custom-instructions");
    expect(detailsPage).toContain("data-knowledge-region-trash");
    expect(detailsPage).not.toContain("data-knowledge-region-remove-simulated");
    expect(detailsPage).not.toContain("data-knowledge-region-remove-cluster");
    expect(read("components/product-flow/region-simulation-setup.tsx")).toContain(
      "data-run-simulation",
    );
    expect(read("lib/regions/region-simulation-run.ts")).toContain("export async function trashRegionSimulation");
    expect(read("app/api/lti/knowledge-regions/[id]/route.ts")).not.toContain(
      "deleteFlowEmbeddings",
    );
    expect(read("lib/pow-api/agent-knowledge-region-management.ts")).toContain(
      "enqueueRegionSimulation",
    );
    expect(read("app/api/lti/knowledge-regions/[id]/simulation/route.ts")).not.toContain(
      "removeRegionSimulationSamples",
    );
  });

  it("turns LTI-shaped protocol questions into host problems and ticks without mapping undefined", async () => {
    const birthdayFlow = {
      id: "flow-birthday",
      name: "Demo · Birthday coincidences",
      topic: "Birthday coincidences",
      questions: [{ id: "q-1", text: "How surprising is a shared birthday in a room of 23?" }],
    };
    expect(problemsForSimulationFlow(birthdayFlow)).toEqual([
      "How surprising is a shared birthday in a room of 23?",
    ]);
    expect(problemsForSimulationFlow({ name: "Demo · Birthday coincidences" })).toEqual([
      "Demo · Birthday coincidences",
    ]);
    const ltiBody = {
      name: "Birthday region",
      protocolIds: [birthdayFlow.id],
      strategyIds: EXPLORATION_STRATEGIES.map((row) => row.id),
      customStrategies: [],
      samplesPerStrategy: 3,
      includeHumanData: false,
      aiUseCatalogIds: [],
    };
    const strategies = parseSimulationStrategies({
      strategyIds: ltiBody.strategyIds,
      customStrategies: ltiBody.customStrategies,
    });
    const job = await enqueueRegionSimulation({
      ownerUserId: "owner-lti",
      organizationId: "org-moodle",
      family: "exploration",
      name: ltiBody.name,
      kind: "verification",
      flows: [
        {
          id: birthdayFlow.id,
          name: birthdayFlow.name,
          problems: problemsForSimulationFlow(birthdayFlow),
          answersModelSeed: {
            model: {
              chapterTitle: birthdayFlow.topic,
              rootId: "root",
              focusId: "root",
              step: 0,
              branches: [
                {
                  id: "root",
                  parentId: null,
                  title: "Birthday",
                  question: birthdayFlow.questions[0]!.text,
                  territory: "root",
                  observation: "shared birthday",
                  depth: 0,
                  status: "open",
                  edges: [],
                },
              ],
            },
          },
        },
      ],
      strategies,
      samplesPerStrategy: ltiBody.samplesPerStrategy,
      includeHumanData: ltiBody.includeHumanData,
      followUp: ltiBody.aiUseCatalogIds.length
        ? { family: "ai_use", catalogIds: ltiBody.aiUseCatalogIds, samplesPerAiUse: 6 }
        : null,
    });
    expect(job.plan.organizationId).toBe("org-moodle");
    const hostBody = regionSimulationHostJobRequest(job);
    expect(hostBody.flows[0]?.problems).toEqual([
      "How surprising is a shared birthday in a room of 23?",
    ]);
    expect(hostBody.strategies).toHaveLength(5);
    expect(() => regionSimulationHostJobRequest({
      ...job,
      plan: {
        ...job.plan,
        flows: [{ id: "flow-birthday", name: birthdayFlow.name } as never],
        strategies: undefined as never,
      },
    })).not.toThrow();
    const missingProblems = regionSimulationHostJobRequest({
      ...job,
      plan: {
        ...job.plan,
        flows: [{ id: "flow-birthday", name: birthdayFlow.name } as never],
      },
    });
    expect(missingProblems.flows[0]?.problems).toEqual([birthdayFlow.name]);
    expect(missingProblems.flows[0]?.referenceModel?.branches.length).toBeGreaterThan(0);
    const noSeed = regionSimulationHostJobRequest({
      ...job,
      plan: {
        ...job.plan,
        flows: [{ id: "flow-missing-seed", name: birthdayFlow.name, problems: [birthdayFlow.name] }],
      },
    });
    expect(noSeed.flows[0]?.referenceModel?.branches.map((branch) => branch.id)).toEqual([
      "root",
      "c1",
    ]);
    const finished = await runJobToEnd(job.id);
    expect(finished.status).toBe("done");
    expect(finished.error).toBeNull();
  });
});
