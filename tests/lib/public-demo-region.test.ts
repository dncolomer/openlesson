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
      {
        id: "cluster-1",
        name: "Birthday region · Balanced",
        centroid: vector,
        mean_radius: 0.2,
        cosine_threshold: 0.5,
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

  it("redirects leftover /demo/region links to the class-view demo", () => {
    const pagePath = "app/demo/region/[slug]/page.tsx";
    expect(existsSync(join(ROOT, pagePath))).toBe(true);
    const page = read(pagePath);
    expect(page).toContain('redirect("/demo/canvas")');
    expect(page).not.toContain("KnowledgeRegionPage");
    expect(page).not.toContain("notFound()");
    expect(page).not.toMatch(/openlesson/i);
    expect(page).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|cheat|proctor)/i);
    expect(read("app/robots.ts")).toContain("/demo");
    expect(read("proxy.ts")).toContain('"/demo/"');
    expect(read("app/sitemap.ts")).not.toContain("/demo");
    expect(read("next.config.ts")).toContain('source: "/demo/region/:path*"');
    expect(read("next.config.ts")).toContain('destination: "/demo/canvas"');
  });

  it("keeps unmounted standalone region chrome off the professor journey", () => {
    const visual = read("components/product-flow/knowledge-region-page.tsx");
    expect(visual).toContain('chrome === "standalone"');
    expect(visual).toContain("data-public-knowledge-region-shell");
    expect(visual).toContain("Uncertain Systems");
    expect(visual).toContain("min-h-dvh");
    expect(visual).toContain("md:h-dvh");
    expect(visual).toContain("overflow-x-hidden");
    expect(visual).toContain("md:overflow-hidden");
    expect(visual).toContain("md:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]");
    expect(visual).toContain("data-knowledge-region-distance-list");
    expect(visual).toContain("whitespace-normal break-words");
    expect(visual).toContain("disabled:opacity-100");
    expect(visual).toContain("max-h-[min(100vw,calc(100dvh-11rem))]");
    expect(visual).toContain("min-h-11");
    expect(visual).toContain('data-knowledge-region-figure-space-option="ai_use"');
    expect(visual).toContain("data-knowledge-region-figure-projection");
    expect(visual).toContain('data-knowledge-region-figure-projection-option={option.id}');
    expect(visual).toContain('data-knowledge-region-view-option="drift"');
    expect(visual).toContain("Class drift");
    expect(visual).toContain("KnowledgeRegionClassDrift");
    expect(visual).not.toContain("data-projection-algorithm-select");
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
    expect(publicDetails.samples[0]?.clusterDistances?.[0]?.distance).toBe(0);
    expect(publicDetails.samples[0]?.clusterDistances?.[0]?.group).toBe("strategy");
    expect(publicDetails.samples[0]?.clusterDistances?.[0]?.label).toBe("Balanced");
    expect(publicDetails.samples[0]?.embedding.embedding_model_id).toBeUndefined();
    expect(publicDetails.classDrift?.students).toHaveLength(60);
    expect(publicDetails.classDrift?.weekCount).toBe(12);
    expect(publicDetails.classDrift?.students.some((row) => row.label === "S-129")).toBe(true);
    expect(publicDetails.visualProjection?.coords.length).toBeGreaterThan(0);
    expect(
      publicDetails.visualProjection?.coords.every(
        (point) => typeof point.screenZ === "number" && Number.isFinite(point.screenZ),
      ),
    ).toBe(true);
    expect(json).not.toMatch(/flowcfg/i);
    expect(json).not.toMatch(/embedding_model/i);
    expect(json).not.toMatch(/projectedPolicy/i);
    expect(json).not.toMatch(/owner-secret/);
    expect(json).not.toMatch(/training/i);
    expect(json).not.toContain('"vector":[1,');
    expect(json).not.toMatch(/openlesson/i);
    expect(json).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|cheat|proctor)/i);
  });

  it("keeps nearest AI-use assignment for the public figure, without names or embeddings", () => {
    const vector = Array.from({ length: 96 }, (_, i) => (i === 0 ? 1 : 0));
    const aiVector = Array.from({ length: 96 }, (_, i) => (i === 1 ? 1 : 0));
    const base = sampleDetails();
    const details: KnowledgeRegionDetails = {
      ...base,
      analysisCount: 1,
      realSessionCount: 1,
      aiUseClusters: [
        {
          id: "ai-cluster",
          name: "AI · Demo model",
          strategyId: "demo-model",
          strategyName: "Demo model",
          sampleCount: 1,
        },
      ],
      samples: [
        ...base.samples.map((sample) => ({
          ...sample,
          nearestAiUseDistance: 0.41,
          nearestAiUseClusterId: "ai-cluster",
          nearestAiUseLabel: "Demo model",
        })),
        {
          id: "ai-1",
          identity: "AI · Demo model",
          origin: "simulated",
          pointKind: "ai_use",
          flow_id: "flow-secret",
          run_id: "ai-run",
          source: "simulated",
          clusterId: "ai-cluster",
          strategyId: "demo-model",
          strategyName: "Demo model",
          nearestAiUseDistance: 0.02,
          nearestAiUseClusterId: "ai-cluster",
          nearestAiUseLabel: "Demo model",
          embedding: {
            id: "ai-1",
            vector: aiVector,
            identity: "AI · Demo model",
            created_at: "2026-12-08T00:00:00.000Z",
            link_label: "ai-use",
          },
        },
        {
          id: "human-1",
          identity: "lti:https://unsys-moodle-demo.up.railway.app:3",
          origin: "human",
          pointKind: "analysis",
          flow_id: "flow-secret",
          run_id: "human-run",
          source: "runner",
          clusterId: null,
          strategyId: null,
          strategyName: null,
          nearestAiUseDistance: 0.18,
          nearestAiUseClusterId: "ai-cluster",
          nearestAiUseLabel: "Demo model",
          embedding: {
            id: "human-1",
            vector,
            identity: "Ada Lovelace",
            created_at: "2026-12-08T00:00:00.000Z",
          },
        },
      ],
      embeddings: [
        ...base.embeddings,
        {
          id: "ai-1",
          vector: aiVector,
          identity: "AI · Demo model",
          created_at: "2026-12-08T00:00:00.000Z",
          link_label: "ai-use",
        },
        {
          id: "human-1",
          vector,
          identity: "Ada Lovelace",
          created_at: "2026-12-08T00:00:00.000Z",
        },
      ],
      regions: [
        ...base.regions,
        {
          id: "ai-cluster",
          name: "AI · Demo model",
          centroid: aiVector,
          mean_radius: 0.1,
          cosine_threshold: 0.5,
        },
      ],
    };
    const publicDetails = presentPublicRegionDetails(details, "rookmere");
    const json = JSON.stringify(publicDetails);
    expect(publicDetails.aiUseClusters).toHaveLength(1);
    expect(publicDetails.aiUseClusters[0]?.strategyName).toBe("Demo model");
    const aiSample = publicDetails.samples.find((row) => row.pointKind === "ai_use");
    expect(aiSample?.identity).toBe("AI · Demo model");
    expect(aiSample?.run_id).toBeNull();
    const human = publicDetails.samples.find((row) => row.pointKind === "analysis");
    expect(human?.identity).toMatch(/^Learner /);
    expect(human?.identity).not.toMatch(/Ada|lti:/i);
    expect(human?.nearestAiUseLabel).toBe("Demo model");
    expect(human?.nearestAiUseClusterId).toBe("ai-cluster");
    expect(human?.nearestAiUseDistance).toBe(0.18);
    expect(human?.clusterDistances?.some((row) => row.group === "ai_use" && row.clusterId === "ai-cluster")).toBe(
      true,
    );
    expect(human?.clusterDistances?.every((row) => Number.isFinite(row.distance))).toBe(true);
    expect(
      publicDetails.samples.find((row) => row.pointKind === "simulated")?.nearestAiUseDistance,
    ).toBe(0.41);
    expect(json).not.toContain("Ada Lovelace");
    expect(json).not.toContain("moodle-demo");
    expect(json).not.toContain('"vector":[1,');
    expect(json).not.toMatch(/embedding_model/i);
  });
});
