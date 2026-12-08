import { describe, expect, it } from "vitest";
import { l2Distance } from "@/lib/knowledge-config/math";
import {
  assignNearestAiUseModel,
  aiUseRadiusScale,
  DEFAULT_AI_USE_THRESHOLD,
  normalizeAiUseRadius,
  placeKnowledgeRegionAiUsePoints,
  presentKnowledgeRegionFigure,
} from "@/lib/regions/knowledge-region-figure";

describe("nearest AI-use model assignment", () => {
  const clusters = [
    { id: "gpt", strategyName: "GPT Mini · hints", vector: [1, 0] },
    { id: "claude", strategyName: "Claude Sonnet · step-by-step", vector: [0, 1] },
    { id: "grok", strategyName: "Grok · full solve", vector: [-1, 0] },
  ];

  it("picks the lowest L2 and keeps the earlier cluster on a tie", () => {
    const nearGpt = assignNearestAiUseModel({ vector: [0.9, 0.1], clusters });
    expect(nearGpt?.clusterId).toBe("gpt");
    expect(nearGpt?.label).toBe("GPT Mini · hints");
    expect(nearGpt?.distance).toBeCloseTo(l2Distance([0.9, 0.1], [1, 0]), 8);

    const nearClaude = assignNearestAiUseModel({ vector: [0.1, 0.9], clusters });
    expect(nearClaude?.clusterId).toBe("claude");

    const midway = assignNearestAiUseModel({
      vector: [0.5, 0.5],
      clusters: [
        { id: "a", strategyName: "A", vector: [1, 0] },
        { id: "b", strategyName: "B", vector: [0, 1] },
      ],
    });
    expect(midway?.clusterId).toBe("a");
  });

  it("uses precomputed distance and cluster id when vectors are absent", () => {
    const assigned = assignNearestAiUseModel({
      vector: [],
      nearestAiUseDistance: 0.22,
      nearestAiUseClusterId: "claude",
      nearestAiUseLabel: "Claude Sonnet · step-by-step",
      clusters: clusters.map((cluster) => ({
        id: cluster.id,
        strategyName: cluster.strategyName,
        vector: null,
      })),
    });
    expect(assigned).toEqual({
      clusterId: "claude",
      label: "Claude Sonnet · step-by-step",
      distance: 0.22,
    });
  });
});

describe("AI-use radius normalization", () => {
  it("maps on-cluster to 0 and the shared scale to 1", () => {
    expect(normalizeAiUseRadius(0, 0.8)).toBe(0);
    expect(normalizeAiUseRadius(0.4, 0.8)).toBeCloseTo(0.5, 10);
    expect(normalizeAiUseRadius(0.8, 0.8)).toBe(1);
    expect(normalizeAiUseRadius(1.6, 0.8)).toBe(1);
    expect(normalizeAiUseRadius(null, 0.8)).toBe(1);
  });

  it("uses one scale across models: max distance, at least the threshold", () => {
    expect(aiUseRadiusScale([0.1, 0.2, 0.2], 0.35)).toBeCloseTo(0.35, 10);
    expect(aiUseRadiusScale([0.1, 1.2], 0.35)).toBeCloseTo(1.2, 10);
    const scale = aiUseRadiusScale([0.4, 0.4], 0.35);
    expect(normalizeAiUseRadius(0.4, scale)).toBeCloseTo(normalizeAiUseRadius(0.4, scale), 10);
  });
});

describe("AI-use sector figure", () => {
  it("slices the disk by model, radii by nearest L2, and counts in-threshold samples", () => {
    const figure = presentKnowledgeRegionFigure({
      parent: { id: "parent", name: "Birthday region" },
      clusters: [{ id: "c-balanced", strategyName: "Balanced" }],
      aiUseClusters: [
        { id: "gpt", strategyName: "GPT Mini · hints", vector: [1, 0] },
        { id: "claude", strategyName: "Claude Sonnet · step-by-step", vector: [0, 1] },
        { id: "grok", strategyName: "Grok · full solve", vector: [-1, 0] },
      ],
      mode: "ai_use",
      aiUseThreshold: DEFAULT_AI_USE_THRESHOLD,
      visiblePointKinds: ["simulated", "ai_use", "analysis"],
      points: [
        {
          id: "ai-gpt",
          x: 10,
          y: 10,
          origin: "simulated",
          pointKind: "ai_use",
          clusterId: "gpt",
          identity: "AI · GPT Mini · hints",
          vector: [1, 0],
          nearestAiUseDistance: 0,
          nearestAiUseClusterId: "gpt",
          nearestAiUseLabel: "GPT Mini · hints",
        },
        {
          id: "sim-close",
          x: 20,
          y: 20,
          origin: "simulated",
          pointKind: "simulated",
          clusterId: "c-balanced",
          identity: "Simulated · Balanced",
          vector: [0.95, 0.05],
          nearestAiUseDistance: 0.07,
          nearestAiUseClusterId: "gpt",
          nearestAiUseLabel: "GPT Mini · hints",
        },
        {
          id: "sim-far",
          x: 40,
          y: 40,
          origin: "simulated",
          pointKind: "simulated",
          clusterId: "c-balanced",
          identity: "Simulated · Balanced",
          vector: [0, -1],
          nearestAiUseDistance: 0.9,
          nearestAiUseClusterId: "grok",
          nearestAiUseLabel: "Grok · full solve",
        },
        {
          id: "human-1",
          x: 30,
          y: 30,
          origin: "human",
          pointKind: "analysis",
          clusterId: null,
          identity: "Learner ab12cd",
          vector: [0.05, 0.95],
          nearestAiUseDistance: 0.08,
          nearestAiUseClusterId: "claude",
          nearestAiUseLabel: "Claude Sonnet · step-by-step",
        },
      ],
    });

    expect(figure.sections.map((section) => section.label)).toEqual([
      "GPT Mini · hints",
      "Claude Sonnet · step-by-step",
      "Grok · full solve",
    ]);
    expect(figure.badges.some((badge) => badge.label === "Close" || badge.label === "Far")).toBe(
      false,
    );
    expect(figure.aiUsePlot?.threshold).toBe(DEFAULT_AI_USE_THRESHOLD);
    expect(figure.aiUsePlot?.models.map((row) => row.count)).toEqual([1, 1, 0]);
    expect(figure.aiUsePlot?.farCount).toBe(1);

    const close = figure.glyphs.find((glyph) => glyph.id === "sim-close")!;
    const far = figure.glyphs.find((glyph) => glyph.id === "sim-far")!;
    const human = figure.glyphs.find((glyph) => glyph.id === "human-1")!;
    const ai = figure.glyphs.find((glyph) => glyph.id === "ai-gpt")!;
    expect(close.clusterId).toBe("gpt");
    expect(close.closeToAiUse).toBe(true);
    expect(human.clusterId).toBe("claude");
    expect(far.clusterId).toBe("grok");
    expect(far.closeToAiUse).toBe(false);
    expect(ai.closeToAiUse).toBe(true);

    const closeR = Math.hypot(close.x - figure.map.cx, close.y - figure.map.cy);
    const farR = Math.hypot(far.x - figure.map.cx, far.y - figure.map.cy);
    expect(farR).toBeGreaterThan(closeR);
    expect(figure.aiUsePlot?.thresholdRadius).toBeGreaterThan(closeR);
    expect(figure.aiUsePlot?.thresholdRadius).toBeLessThan(farR);

    const gptAngle = Math.atan2(close.y - figure.map.cy, close.x - figure.map.cx);
    const claudeAngle = Math.atan2(human.y - figure.map.cy, human.x - figure.map.cx);
    expect(Math.abs(gptAngle - claudeAngle)).toBeGreaterThan(0.8);

    for (const badge of figure.badges.filter((row) => row.kind === "cluster")) {
      expect(badge.x).toBeGreaterThanOrEqual(0);
      expect(badge.y).toBeGreaterThanOrEqual(0);
      expect(badge.x + badge.width).toBeLessThanOrEqual(figure.map.size);
    }
  });

  it("places equal nearest distances at the same radius in every sector", () => {
    const placed = placeKnowledgeRegionAiUsePoints({
      threshold: 0.35,
      map: { cx: 240, cy: 240, radius: 200 },
      clusters: [
        { id: "a", strategyName: "A", vector: [1, 0] },
        { id: "b", strategyName: "B", vector: [0, 1] },
      ],
      points: [
        {
          id: "p-a",
          x: 0,
          y: 0,
          origin: "simulated",
          clusterId: null,
          identity: "a",
          nearestAiUseDistance: 0.2,
          nearestAiUseClusterId: "a",
          nearestAiUseLabel: "A",
        },
        {
          id: "p-b",
          x: 0,
          y: 0,
          origin: "simulated",
          clusterId: null,
          identity: "b",
          nearestAiUseDistance: 0.2,
          nearestAiUseClusterId: "b",
          nearestAiUseLabel: "B",
        },
      ],
    });
    const a = placed.placed.get("p-a")!;
    const b = placed.placed.get("p-b")!;
    expect(a.radius).toBeCloseTo(b.radius, 8);
    expect(a.clusterId).toBe("a");
    expect(b.clusterId).toBe("b");
    expect(a.angle).not.toBeCloseTo(b.angle, 1);
  });

  it("keeps Path track working when sample vectors are omitted", () => {
    const figure = presentKnowledgeRegionFigure({
      parent: { id: "parent", name: "Birthday region" },
      clusters: [{ id: "c-balanced", strategyName: "Balanced" }],
      aiUseClusters: [
        { id: "gpt", strategyName: "GPT Mini · hints" },
        { id: "grok", strategyName: "Grok · full solve" },
      ],
      mode: "ai_use-path",
      selectedPointId: "sim-1",
      visiblePointKinds: ["simulated"],
      points: [
        {
          id: "sim-1",
          x: 20,
          y: 20,
          origin: "simulated",
          pointKind: "simulated",
          clusterId: "c-balanced",
          identity: "Simulated · Balanced",
          createdAt: "2026-12-08T00:00:00.000Z",
          nearestAiUseDistance: 0.2,
          nearestAiUseClusterId: "gpt",
          nearestAiUseLabel: "GPT Mini · hints",
        },
        {
          id: "sim-2",
          x: 30,
          y: 30,
          origin: "simulated",
          pointKind: "simulated",
          clusterId: "c-balanced",
          identity: "Simulated · Balanced",
          createdAt: "2026-12-08T00:01:00.000Z",
          nearestAiUseDistance: 0.4,
          nearestAiUseClusterId: "grok",
          nearestAiUseLabel: "Grok · full solve",
        },
      ],
    });
    expect(figure.path?.steps.map((step) => step.id)).toEqual(["sim-1", "sim-2"]);
    expect(figure.path?.segments).toHaveLength(1);
    expect(figure.glyphs.every((glyph) => glyph.clusterId === "gpt" || glyph.clusterId === "grok")).toBe(
      true,
    );
  });
});
