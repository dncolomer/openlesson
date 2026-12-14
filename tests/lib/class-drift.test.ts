import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CLASS_DRIFT_DEFAULT_CONSECUTIVE_WEEKS,
  CLASS_DRIFT_DEFAULT_UPPER_PERCENTILE,
  classDriftCaption,
  classDriftFirstCompletedRunWeek,
  classDriftOrdinal,
  classDriftPercentile,
  presentClassDriftView,
} from "@/lib/demo/class-drift";
import { ROOKMERE_CLASS_DRIFT_SERIES } from "@/lib/demo/rookmere-class-drift";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

function viewAt(upperPercentile: number, consecutiveWeeks: number) {
  return presentClassDriftView({
    series: ROOKMERE_CLASS_DRIFT_SERIES,
    upperPercentile,
    consecutiveWeeks,
  });
}

describe("class drift percentile band and flags", () => {
  it("interpolates percentiles on a known series", () => {
    expect(classDriftPercentile([1, 2, 3, 4, 5], 0)).toBe(1);
    expect(classDriftPercentile([1, 2, 3, 4, 5], 50)).toBe(3);
    expect(classDriftPercentile([1, 2, 3, 4, 5], 100)).toBe(5);
    expect(classDriftPercentile([1, 2, 3, 4, 5], 90)).toBeCloseTo(4.6, 8);
    expect(classDriftPercentile([1, 2, 3, 4], 50)).toBe(2.5);
  });

  it("marks the first week a consecutive run is completed", () => {
    expect(classDriftFirstCompletedRunWeek([false, true, true, true, false], 2)).toBe(3);
    expect(classDriftFirstCompletedRunWeek([false, true, false, true, false], 2)).toBeNull();
    expect(classDriftFirstCompletedRunWeek([false, true, false, true, false], 1)).toBe(2);
  });

  it("flags Rookmere drifters under the default 90th / 2-week rule and labels the recoverer", () => {
    expect(CLASS_DRIFT_DEFAULT_UPPER_PERCENTILE).toBe(90);
    expect(CLASS_DRIFT_DEFAULT_CONSECUTIVE_WEEKS).toBe(2);
    const view = viewAt(90, 2);
    expect(ROOKMERE_CLASS_DRIFT_SERIES.students).toHaveLength(60);
    expect(view.weekCount).toBe(12);
    expect(view.students).toHaveLength(60);
    const flagged = view.students.filter((row) => row.role === "flagged");
    const recovered = view.students.filter((row) => row.role === "recovered");
    expect(flagged.map((row) => row.label).sort()).toEqual(["S-103", "S-117", "S-142"]);
    expect(flagged.find((row) => row.label === "S-142")?.flagStartWeek).toBe(7);
    expect(flagged.find((row) => row.label === "S-117")?.flagStartWeek).toBe(10);
    expect(flagged.find((row) => row.label === "S-103")?.flagStartWeek).toBe(9);
    expect(recovered).toHaveLength(1);
    expect(recovered[0]?.label).toBe("S-129");
    expect(recovered[0]?.edgeLabel).toBe("S-129 (recovered)");
    expect(recovered[0]?.flagStartWeek).toBeNull();
    expect(view.students.find((row) => row.label === "S-155")?.role).toBe("background");
    for (let week = 0; week < 12; week += 1) {
      expect(view.band.median[week]).toBeGreaterThan(0.16);
      expect(view.band.median[week]).toBeLessThan(0.3);
      expect(view.band.upper[week]).toBeGreaterThan(0.3);
      expect(view.band.upper[week]).toBeLessThan(0.45);
      expect(view.band.lower[week]).toBeLessThan(view.band.median[week] ?? 0);
      expect(view.band.median[week]).toBeLessThan(view.band.upper[week] ?? 0);
    }
    expect(view.caption).toBe(
      "Dot marks the week a student first spent two weeks in a row above the 90th percentile.",
    );
    expect(view.bandLegend).toBe("Class band (10th to 90th percentile)");
  });

  it("keeps the recoverer recovered when consecutive weeks is 1, and flags a late one-week drift", () => {
    const view = viewAt(90, 1);
    expect(view.students.find((row) => row.label === "S-129")?.role).toBe("recovered");
    expect(view.students.find((row) => row.label === "S-129")?.edgeLabel).toBe(
      "S-129 (recovered)",
    );
    const late = view.students.find((row) => row.label === "S-155");
    expect(late?.role).toBe("flagged");
    expect(late?.flagStartWeek).toBe(12);
    expect(view.caption).toBe(
      "Dot marks the week a student first spent one week in a row above the 90th percentile.",
    );
  });

  it("does not treat a short mid-course spike as recovered when N is longer than the run", () => {
    const view = viewAt(90, 4);
    expect(view.students.find((row) => row.label === "S-129")?.role).toBe("background");
    expect(view.students.find((row) => row.label === "S-142")?.role).toBe("flagged");
  });

  it("updates caption ordinals with the upper percentile control", () => {
    expect(classDriftOrdinal(75)).toBe("75th");
    expect(classDriftCaption({ consecutiveWeeks: 3, upperPercentile: 85 })).toBe(
      "Dot marks the week a student first spent three weeks in a row above the 85th percentile.",
    );
  });
});

describe("class drift copy and wiring", () => {
  it("keeps simulated Rookmere series in the demo path and the public page toggle", () => {
    expect(existsSync(join(ROOT, "lib/demo/rookmere-class-drift.ts"))).toBe(true);
    const demo = read("lib/demo/rookmere-class-drift.ts");
    expect(demo).toMatch(/Simulated weekly distances/);
    expect(demo).toMatch(/not written to any database/);
    expect(read("lib/demo/public-region-visual.ts")).toContain("ROOKMERE_CLASS_DRIFT_SERIES");
    const page = read("components/product-flow/knowledge-region-page.tsx");
    expect(page).toContain("KnowledgeRegionClassDrift");
    expect(page).toContain('data-knowledge-region-view-option="drift"');
    expect(page).toContain("Class drift");
    expect(page).toContain('regionView === "map"');
    const chart = read("components/product-flow/knowledge-region-class-drift.tsx");
    expect(chart).toContain("Who is drifting away from the class, and since when");
    expect(chart).toContain("Distance from the class trajectory");
    expect(chart).toContain("Class median trajectory");
    expect(chart).toContain("Course week");
    expect(chart).not.toMatch(/openlesson/i);
    expect(chart).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|cheat|proctor)/i);
    expect(page).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|cheat|proctoring)\b/i);
  });
});
