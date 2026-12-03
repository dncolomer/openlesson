import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  UNCERTAINTY_MODEL_EXAMPLE,
  uncertaintyModelExampleText,
} from "@/lib/science/uncertainty-model-example";

const ROOT = join(__dirname, "../..");

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("uncertainty-model inspect panel", () => {
  it("follows the Bayes disease-test board walk from the figure", () => {
    expect(UNCERTAINTY_MODEL_EXAMPLE.problem).toMatch(/1%/);
    expect(UNCERTAINTY_MODEL_EXAMPLE.problem).toMatch(/90%/);
    expect(UNCERTAINTY_MODEL_EXAMPLE.problem).toMatch(/5%/);
    expect(UNCERTAINTY_MODEL_EXAMPLE.problem).toMatch(/P\(sick \| \+\)/);
    expect(UNCERTAINTY_MODEL_EXAMPLE.explored.map((step) => step.title)).toEqual([
      "Read the question",
      "List the givens",
      "Imagine 1,000 people",
      "10 sick, drawn as people",
      "9 of them test positive",
      "990 healthy, 49.5 false positives",
      "Put it together",
    ]);
    expect(UNCERTAINTY_MODEL_EXAMPLE.setAside.map((item) => item.title)).toEqual([
      "Bayes' formula",
      "Write out Bayes' rule",
    ]);
    expect(UNCERTAINTY_MODEL_EXAMPLE.unexplored.map((item) => item.title)).toEqual([
      "Probability tree",
      "Sanity check",
    ]);
    expect(UNCERTAINTY_MODEL_EXAMPLE.problemNote).toMatch(/Uncertain Systems/);
  });

  it("keeps visitor copy inside the product rules", () => {
    const text = uncertaintyModelExampleText();
    expect(text).not.toMatch(/openlesson/i);
    expect(text).not.toMatch(
      /\b(skill|skills|scoring|score|scores|profiling|profile|profiles|landed|anonymous)\b/i,
    );
    expect(text).not.toMatch(/full privacy/i);
  });

  it("wires a keyboard-accessible dialog on /science", () => {
    const page = read("app/science/page.tsx");
    const inspect = read("components/science/UncertaintyModelInspect.tsx");
    expect(page).toContain("UncertaintyModelInspect");
    expect(inspect).toContain('role="dialog"');
    expect(inspect).toContain("Escape");
    expect(inspect).toContain('aria-modal="true"');
    expect(inspect).toContain("data-uncertainty-model-open");
    expect(inspect).toContain("data-uncertainty-model-inspect");
    expect(page).toContain("data-uncertainty-model-figure");
  });
});
