import { createElement } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PersonSwitcher } from "@/components/readings/person-switcher";
import {
  personResultsHref,
  personSwitcherIndexFromKey,
  personSwitcherOpensOnKey,
  personSwitcherOptionDomId,
  personSwitcherSelectedIndex,
  personSwitcherSelectsOnKey,
} from "@/lib/readings/person-switcher";

const ROOT = join(__dirname, "../..");
const BANNED = /\b(scoring|profiling|landed|anonymous|proctor|cheat|full privacy)\b/i;

function read(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}

const PEOPLE = [
  { id: "ada", displayName: "Ada Lovelace" },
  { id: "bev", displayName: "bev" },
  { id: "cam", displayName: "Cam" },
];

describe("person switcher", () => {
  it("builds person routes from the group base path and keeps a query string", () => {
    expect(personResultsHref("/demo/results", "ada")).toBe("/demo/results/people/ada");
    expect(personResultsHref("/lti/results/tok/", "bev")).toBe("/lti/results/tok/people/bev");
    expect(personResultsHref("/results/tok?theme=light", "cam")).toBe(
      "/results/tok/people/cam?theme=light",
    );
  });

  it("moves the active option with ArrowUp, ArrowDown, Home, and End", () => {
    expect(personSwitcherSelectedIndex(PEOPLE, "bev")).toBe(1);
    expect(personSwitcherSelectedIndex(PEOPLE, "missing")).toBe(0);
    expect(personSwitcherIndexFromKey(3, 1, "ArrowDown")).toBe(2);
    expect(personSwitcherIndexFromKey(3, 2, "ArrowDown")).toBe(2);
    expect(personSwitcherIndexFromKey(3, 1, "ArrowUp")).toBe(0);
    expect(personSwitcherIndexFromKey(3, 0, "ArrowUp")).toBe(0);
    expect(personSwitcherIndexFromKey(3, 2, "Home")).toBe(0);
    expect(personSwitcherIndexFromKey(3, 0, "End")).toBe(2);
    expect(personSwitcherIndexFromKey(3, 1, "Enter")).toBeNull();
    expect(personSwitcherIndexFromKey(0, 0, "ArrowDown")).toBeNull();
    expect(personSwitcherSelectsOnKey("Enter")).toBe(true);
    expect(personSwitcherSelectsOnKey(" ")).toBe(true);
    expect(personSwitcherOpensOnKey("ArrowDown")).toBe(true);
    expect(personSwitcherOpensOnKey("Escape")).toBe(false);
    expect(personSwitcherOptionDomId("list", "ada:1")).toBe("list-option-ada_1");
  });

  it("renders a compact listbox trigger with the selected avatar and every person option", () => {
    const html = renderToStaticMarkup(
      createElement(PersonSwitcher, {
        people: PEOPLE,
        currentId: "ada",
        resultsBasePath: "/results/tok",
      }),
    );
    expect(html).toContain("data-person-switcher");
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('role="option"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain("data-person-switcher-trigger");
    expect(html).toContain("data-person-switcher-menu");
    expect(html).toContain('data-person-avatar="ada"');
    expect(html).toContain('data-person-avatar="bev"');
    expect(html).toContain("/results/tok/people/bev");
    expect(html).toContain("Ada Lovelace");
    expect(html).toContain("max-h-64");
    expect(html).toContain("overflow-y-auto");
    expect(html).toContain("--kr-surface");
    expect(html).toContain("--kr-control-hover");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toContain("\u2014");
    expect(read("components/readings/person-switcher.tsx")).toContain('aria-haspopup="listbox"');
    expect(read("components/readings/person-switcher.tsx")).toContain("pointerdown");
    expect(read("components/readings/person-switcher.tsx")).toContain("Escape");
  });
});
