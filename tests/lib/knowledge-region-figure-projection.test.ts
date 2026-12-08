import { describe, expect, it } from "vitest";
import { projectPca, projectPca3D } from "@/lib/knowledge-config/project-2d";
import {
  isKnowledgeRegionFigureProjection,
  knowledgeRegionFigureEase,
  knowledgeRegionFigurePca3,
  knowledgeRegionFigureProjectionCoords,
  knowledgeRegionFigureScreenAffine,
  knowledgeRegionFigureScreenZ,
  knowledgeRegionFigureScreenZFromJoint,
  KNOWLEDGE_REGION_FIGURE_PROJECTION_IDS,
  KNOWLEDGE_REGION_FIGURE_PROJECTION_OPTIONS,
  lerpKnowledgeRegionFigureCoords,
  parseKnowledgeRegionFigureProjection,
} from "@/lib/regions/knowledge-region-figure-projection";

function close(a: number, b: number, eps = 1e-6) {
  expect(Math.abs(a - b)).toBeLessThan(eps);
}

describe("knowledge region figure projection", () => {
  it("parses ids and keeps short labels", () => {
    expect(KNOWLEDGE_REGION_FIGURE_PROJECTION_IDS).toEqual(["pca12", "pca13", "pca23", "polar"]);
    expect(KNOWLEDGE_REGION_FIGURE_PROJECTION_OPTIONS.map((row) => row.label)).toEqual([
      "1–2",
      "1–3",
      "2–3",
      "Polar",
    ]);
    expect(parseKnowledgeRegionFigureProjection("pca23")).toBe("pca23");
    expect(parseKnowledgeRegionFigureProjection("nope")).toBe("pca12");
    expect(isKnowledgeRegionFigureProjection("polar")).toBe(true);
    expect(isKnowledgeRegionFigureProjection("pca")).toBe(false);
  });

  it("slices PCA axes and remaps polar from the same frame", () => {
    const frame = { x: 3, y: 4, z: 12 };
    expect(knowledgeRegionFigureProjectionCoords(frame, "pca12")).toEqual({ x: 3, y: 4 });
    expect(knowledgeRegionFigureProjectionCoords(frame, "pca13")).toEqual({ x: 3, y: 12 });
    expect(knowledgeRegionFigureProjectionCoords(frame, "pca23")).toEqual({ x: 4, y: 12 });
    const polar = knowledgeRegionFigureProjectionCoords(frame, "polar");
    const angle = Math.atan2(4, 3);
    close(polar.x, Math.cos(angle) * 13);
    close(polar.y, Math.sin(angle) * 13);
    const flat = knowledgeRegionFigureProjectionCoords({ x: 3, y: 4, z: 0 }, "polar");
    close(flat.x, 3);
    close(flat.y, 4);
  });

  it("maps PC3 into the same screen affine as PC1–PC2", () => {
    const data = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ];
    const screen = [
      { x: 100, y: 200 },
      { x: 140, y: 200 },
      { x: 100, y: 160 },
    ];
    const affine = knowledgeRegionFigureScreenAffine({ data, screen });
    close(affine.scale, 20);
    close(affine.originX, 100);
    close(affine.originY, 200);
    const zs = knowledgeRegionFigureScreenZ({ data, screen, z: [0, 1, -2] });
    expect(zs).toHaveLength(3);
    close(zs[0]!, 200);
    close(zs[1]!, 180);
    close(zs[2]!, 240);
  });

  it("attaches screen Z from joint PCA-3 without changing 1–2 screen coords", () => {
    const vectors = [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0.2, 0.2, 0.8, 0],
    ];
    const pca2 = projectPca(vectors);
    const pca3 = projectPca3D(vectors);
    expect(pca2).toHaveLength(4);
    expect(pca3).toHaveLength(4);
    for (let i = 0; i < 4; i += 1) {
      close(pca2[i]!.x, pca3[i]!.x, 1e-5);
      close(pca2[i]!.y, pca3[i]!.y, 1e-5);
    }
    const coords = pca2.map((point) => ({
      x: point.x,
      y: point.y,
      screenX: 50 + point.x * 10,
      screenY: 80 - point.y * 10,
    }));
    const screenZ = knowledgeRegionFigureScreenZFromJoint({
      coords,
      jointVectors: vectors,
    });
    expect(screenZ).toHaveLength(4);
    const fromHelper = knowledgeRegionFigurePca3(vectors);
    for (let i = 0; i < 4; i += 1) {
      close(screenZ[i]!, 80 - 10 * fromHelper[i]!.z, 1e-4);
      const sliced = knowledgeRegionFigureProjectionCoords(
        { x: coords[i]!.screenX, y: coords[i]!.screenY, z: screenZ[i]! },
        "pca12",
      );
      close(sliced.x, coords[i]!.screenX);
      close(sliced.y, coords[i]!.screenY);
    }
    const spread13 = coords.map((point, i) =>
      knowledgeRegionFigureProjectionCoords(
        { x: point.screenX, y: point.screenY, z: screenZ[i]! },
        "pca13",
      ),
    );
    expect(
      Math.hypot(spread13[0]!.x - spread13[2]!.x, spread13[0]!.y - spread13[2]!.y),
    ).toBeGreaterThan(1e-3);
  });

  it("eases and lerps matched ids, snapping new points", () => {
    close(knowledgeRegionFigureEase(0), 0);
    close(knowledgeRegionFigureEase(1), 1);
    expect(knowledgeRegionFigureEase(0.5)).toBeGreaterThan(0.5);
    const mid = lerpKnowledgeRegionFigureCoords(
      [
        { id: "a", x: 0, y: 0 },
        { id: "gone", x: 9, y: 9 },
      ],
      [
        { id: "a", x: 10, y: 20 },
        { id: "b", x: 3, y: 4 },
      ],
      0.5,
    );
    expect(mid).toEqual([
      { id: "a", x: 5, y: 10 },
      { id: "b", x: 3, y: 4 },
    ]);
  });
});
