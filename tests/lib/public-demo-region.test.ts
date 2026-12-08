import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  PUBLIC_DEMO_REGION_PATH_PREFIX,
  PUBLIC_DEMO_REGION_SLUGS,
  ROOKMERE_ORGANIZATION_ID,
  ROOKMERE_PUBLIC_REGION_ID,
  presentPublicRegionDetails,
  publicDemoRegionPath,
  publicRegionIdForSlug,
} from "@/lib/demo/public-region";
import type { KnowledgeRegionDetails } from "@/lib/regions/knowledge-region-details";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function sampleDetails(): KnowledgeRegionDetails {
    const vector = Array.from({ length: 96 }, (_, i) => (i === 0 ? 1 : 0));
  const raw = {
    projectedPolicy: { distance: 0.42 },
    embedding_model_id: "flowcfg-secret",
  };
  return {
    id: ROOKMERE_PUBLIC_REGION_ID,
    name: "Birthday region",
    description: "region-simulation: 1 flows · Balanced · 3/strategy · 0 real",
    createdAt: "2026-12-08T00:00:00.000Z",
    subjectCount: 1,
    flows: [{ id: "flow-secret", name: "Hidden protocol" }],
    strategies: [{ id: "balanced", name: "Balanced" }],
    samplesPerStrategy: 3,
    simulatedCount: 1,
    cohortCount: 0,
    analysisCount: 0,
    realSessionCount: 0,
    clusters: [
      {
        id: "cluster-1",
        name: "Birthday region · Balanced",
        strategyId: "balanced",
        strategyName: "Balanced",
        sampleCount: 1,
      },
    ],
    aiUseClusters: [],
    samples: [
      {
        id: "sample-1",
        identity: "Simulated · Balanced",
        origin: "simulated",
        pointKind: "simulated",
        flow_id: "flow-secret",
        run_id: "run-secret",
        source: "simulated",
        clusterId: "cluster-1",
        strategyId: "balanced",
        strategyName: "Balanced",
        embedding: {
          id: "sample-1",
          owner_user_id: "owner-secret",
          vector,
          raw,
          embedding_model_id: "flowcfg-v2.1-learned-d96",
          identity: "Simulated · Balanced",
          created_at: "2026-12-08T00:00:00.000Z",
        },
      },
    ],
    embeddings: [
      {
        id: "sample-1",
        owner_user_id: "owner-secret",
        vector,
        raw,
        embedding_model_id: "flowcfg-v2.1-learned-d96",
        identity: "Simulated · Balanced",
        created_at: "2026-12-08T00:00:00.000Z",
      },
    ],
    regions: [
      {
        id: ROOKMERE_PUBLIC_REGION_ID,
        name: "Birthday region",
        centroid: vector,
        mean_radius: 0.2,
        cosine_threshold: 0.5,
        embedding_model_id: "flowcfg-v2.1-learned-d96",
      },
    ],
    regionPath: `/lti/regions/${ROOKMERE_PUBLIC_REGION_ID}`,
  };
}

describe("public demo knowledge region allowlist", () => {
  it("maps rookmere to the completed Rookmere parent region and 404s everything else", () => {
    expect(PUBLIC_DEMO_REGION_SLUGS.rookmere).toBe(ROOKMERE_PUBLIC_REGION_ID);
    expect(ROOKMERE_PUBLIC_REGION_ID.startsWith("9a4439f3")).toBe(true);
    expect(ROOKMERE_ORGANIZATION_ID).toBe("4fc8d067-811a-40f5-a716-5fe06cd7bb9e");
    expect(publicRegionIdForSlug("rookmere")).toBe(ROOKMERE_PUBLIC_REGION_ID);
    expect(publicRegionIdForSlug("Rookmere")).toBe(ROOKMERE_PUBLIC_REGION_ID);
    expect(publicRegionIdForSlug("missing")).toBeNull();
    expect(publicRegionIdForSlug("")).toBeNull();
    expect(publicRegionIdForSlug(ROOKMERE_PUBLIC_REGION_ID)).toBeNull();
    expect(publicRegionIdForSlug("9a4439f3-67eb-4e77-b3d8-8a1389355056")).toBeNull();
    expect(publicDemoRegionPath("rookmere")).toBe("/demo/region/rookmere");
    expect(PUBLIC_DEMO_REGION_PATH_PREFIX).toBe("/demo/region");
  });

  it("ships a noindex standalone page that 404s unknown slugs without LTI chrome", () => {
    const pagePath = "app/demo/region/[slug]/page.tsx";
    expect(existsSync(join(ROOT, pagePath))).toBe(true);
    const page = read(pagePath);
    expect(page).toContain("notFound()");
    expect(page).toContain("publicRegionIdForSlug");
    expect(page).toContain("loadPublicRegionDetails");
    expect(page).toContain('chrome="standalone"');
    expect(page).toContain("index: false");
    expect(page).toContain("Uncertain Systems");
    expect(page).not.toMatch(/openlesson/i);
    expect(page).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|cheat|proctor)/i);
    expect(page).not.toContain("LtiThemeShell");
    expect(page).not.toContain("/lti/");
    expect(read("app/robots.ts")).toContain("/demo");
    expect(read("proxy.ts")).toContain('"/demo/"');
    expect(read("app/sitemap.ts")).not.toContain("/demo");
    const visual = read("components/product-flow/knowledge-region-page.tsx");
    expect(visual).toContain('chrome === "standalone"');
    expect(visual).toContain("data-public-knowledge-region-shell");
    expect(visual).toContain("Uncertain Systems");
    expect(visual).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|cheat|proctoring)\b/i);
  });

  it("exposes only visual fields and never embeddings, training, or internals", () => {
    const publicDetails = presentPublicRegionDetails(sampleDetails(), "rookmere");
    const json = JSON.stringify(publicDetails);
    expect(publicDetails.regionPath).toBe("/demo/region/rookmere");
    expect(publicDetails.description).toBeNull();
    expect(publicDetails.embeddings).toEqual([]);
    expect(publicDetails.regions).toEqual([]);
    expect(publicDetails.flows).toEqual([]);
    expect(publicDetails.samples[0]?.run_id).toBeNull();
    expect(publicDetails.samples[0]?.flow_id).toBeNull();
    expect(publicDetails.samples[0]?.embedding.vector).toEqual([]);
    expect(publicDetails.samples[0]?.embedding.raw).toBeNull();
    expect(publicDetails.samples[0]?.embedding.embedding_model_id).toBeUndefined();
    expect(publicDetails.visualProjection?.coords.length).toBeGreaterThan(0);
    expect(json).not.toMatch(/flowcfg/i);
    expect(json).not.toMatch(/embedding_model/i);
    expect(json).not.toMatch(/projectedPolicy/i);
    expect(json).not.toMatch(/owner-secret/);
    expect(json).not.toMatch(/training/i);
    expect(json).not.toContain('"vector":[1,');
    expect(json).not.toMatch(/openlesson/i);
    expect(json).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|cheat|proctor)/i);
  });
});
