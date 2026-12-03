import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  HARNESS_PRICING_THESIS_LINKS,
  HARNESS_THESIS_LINKS,
  SCIENCE_UNSYS_PATH,
  VERIFICATION_PRICING_THESIS_LINKS,
  VERIFICATION_THESIS_LINKS,
} from "@/lib/science/hub";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("retired /science/learning-model page", () => {
  it("deletes the route, exclusive assets, and inbound links", () => {
    expect(existsSync(join(ROOT, "app/science/learning-model/page.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "lib/science/learning-model-copy.ts"))).toBe(false);
    expect(existsSync(join(ROOT, "components/science/LearningModelScene.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/science/LearningModelPipelines.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/science/LearningModelMarks.tsx"))).toBe(false);
    expect(existsSync(join(ROOT, "components/science/LearningModelFactorCopy.tsx"))).toBe(false);

    const sitemap = read("app/sitemap.ts");
    expect(sitemap).not.toContain("/science/learning-model");

    const science = read("app/science/page.tsx");
    expect(science).not.toContain("SCIENCE_LEARNING_MODEL_PATH");
    expect(science).not.toContain("data-science-learning-model-link");
    expect(science).not.toContain("/science/learning-model");

    const footer = read("components/Footer.tsx");
    expect(footer).not.toContain("/science/learning-model");

    const hub = read("lib/science/hub.ts");
    expect(hub).not.toContain("/science/learning-model");
    expect(hub).not.toContain("SCIENCE_LEARNING_MODEL_PATH");

    const links = [
      ...HARNESS_THESIS_LINKS,
      ...VERIFICATION_THESIS_LINKS,
      ...HARNESS_PRICING_THESIS_LINKS,
      ...VERIFICATION_PRICING_THESIS_LINKS,
    ];
    expect(links.every((row) => !row.href.includes("/science/learning-model"))).toBe(true);
    expect(links.some((row) => row.href === SCIENCE_UNSYS_PATH)).toBe(true);
  });

  it("redirects /science/learning-model to /science", () => {
    const config = read("next.config.ts");
    expect(config).toContain('source: "/science/learning-model"');
    expect(config).toContain('destination: "/science"');
  });
});
