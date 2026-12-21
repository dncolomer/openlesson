import { createElement } from "react";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiActivityResultsView } from "@/components/lti/lti-activity-results";
import { sampleLtiActivityResults } from "@/lib/lti/activity-results-fixture";
import { presentHostedResultsDemoGroup } from "@/lib/demo/hosted-results-demo";
import {
  clampResultsSimulationSamples,
  interpretResultsSimulationJob,
  parseResultsSimulationArchetypeIds,
  RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS,
  resultsSimulationPath,
  resultsSimulationRunTotal,
  strategiesFromResultsArchetypes,
} from "@/lib/lti/results-simulation";

const ROOT = join(__dirname, "../..");
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("results simulation plan", () => {
  it("maps group archetypes onto the host catalog and counts runs", () => {
    expect(parseResultsSimulationArchetypeIds([])).toEqual([...RESULTS_SIMULATION_DEFAULT_ARCHETYPE_IDS]);
    expect(parseResultsSimulationArchetypeIds(["methodical", "nope", "methodical"])).toEqual([
      "methodical",
    ]);
    expect(strategiesFromResultsArchetypes(["methodical", "exploratory"]).map((row) => row.id)).toEqual(
      ["information-seeking", "novelty-seeking"],
    );
    expect(clampResultsSimulationSamples(4)).toBe(3);
    expect(clampResultsSimulationSamples(7)).toBe(5);
    expect(clampResultsSimulationSamples(99)).toBe(10);
    expect(
      resultsSimulationRunTotal({
        archetypeCount: 5,
        samplesPerStrategy: 5,
        aiUse: false,
      }),
    ).toBe(25);
    expect(resultsSimulationPath("tok")).toBe("/api/results/tok/simulate");
  });

  it("treats queued jobs as pending and failed jobs as failed", () => {
    expect(interpretResultsSimulationJob({ status: "queued", jobId: "j1", done: 0, total: 10 }).phase).toBe(
      "pending",
    );
    expect(interpretResultsSimulationJob({ status: "done", jobId: "j1", done: 10, total: 10 }).phase).toBe(
      "done",
    );
    expect(
      interpretResultsSimulationJob({ status: "failed", jobId: "j1", error: "host down" }).error,
    ).toBe("host down");
  });
});

describe("results simulation UI", () => {
  it("puts a Simulations control on live group results and keeps it off the demo", () => {
    const live = renderToStaticMarkup(
      createElement(LtiActivityResultsView, { model: sampleLtiActivityResults() }),
    );
    expect(live).toContain("data-hosted-results-simulations");
    expect(live).toContain("data-hosted-results-simulations-open");
    expect(live).toContain("Simulations");
    expect(live).not.toMatch(/openlesson/i);
    expect(live).not.toMatch(BANNED);
    expect(live).not.toContain("\u2014");
    expect(live).not.toContain("strategy_ids");
    expect(live).not.toContain("pow_catalog_version");
    expect(live).not.toContain("idempotency");

    const demo = renderToStaticMarkup(
      createElement(LtiActivityResultsView, { model: presentHostedResultsDemoGroup("signed") }),
    );
    expect(demo).not.toContain("data-hosted-results-simulations-open");

    const overlay = renderToStaticMarkup(
      createElement(LtiActivityResultsView, {
        model: {
          ...sampleLtiActivityResults(),
          learners: [
            ...sampleLtiActivityResults().learners,
            {
              identity: "Simulated · Balanced",
              lmsUserId: "Simulated · Balanced",
              displayName: "Simulated · Balanced",
              sessionCount: 1,
              latestDistance: 0.3,
              averageDistance: 0.3,
              nearestClusterId: null,
              nearestClusterName: null,
              lastActivityAt: "2026-12-21T00:00:00.000Z",
              origin: "simulated",
            },
          ],
        },
      }),
    );
    expect(overlay).toContain("data-hosted-results-simulations-overlay");
    expect(overlay).toContain("Show simulated runs");
    expect(overlay).toContain("Includes simulated runs");
    const dir = "/opt/cursor/artifacts";
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      `${dir}/hosted-results-simulations.html`,
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Simulations</title>
<style>body{margin:0;background:#111113;color:#e4e4e7;font-family:ui-sans-serif,system-ui,sans-serif}
[data-public-knowledge-region-shell]{min-height:100vh;background:#111113;color:#e4e4e7}</style></head>
<body><div data-public-knowledge-region-shell="">${overlay}</div></body></html>`,
    );
  });

  it("starts simulations through the activity results API, not the host directly", () => {
    const route = read("app/api/results/[token]/simulate/route.ts");
    expect(route).toContain("enqueueRegionSimulation");
    expect(route).not.toContain("FLOWCFG_EMBEDDINGS_API_KEY");
    expect(read("lib/regions/region-simulation-jobs.ts")).toContain("createSimulationJob");
    expect(read("components/lti/hosted-results-simulations.tsx")).toContain("samples_per_strategy");
    expect(read("components/lti/hosted-results-simulations.tsx")).not.toContain("reference_model");
    expect(read("app/author/[draft]/page.tsx")).toContain('from "../../editor/[draft]/page"');
  });
});
