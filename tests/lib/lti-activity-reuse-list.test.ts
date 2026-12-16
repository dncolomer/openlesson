import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiActivityReuseList } from "@/components/lti/lti-activity-reuse-list";
import { LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";

const ACTIVITIES = [
  {
    id: "a1",
    name: "Medical test Bayes",
    challenge: "A test is 99% accurate. What is P(disease | positive)?",
    publicToken: "tok-1",
  },
  {
    id: "a2",
    name: "Ohm's law",
    challenge: "Find current given voltage and resistance.",
    publicToken: "tok-2",
  },
];

describe("lti activity reuse list", () => {
  it("shows a loading state instead of an empty flash", () => {
    const loading = renderToStaticMarkup(
      createElement(LtiActivityReuseList, {
        activities: [],
        loading: true,
        selectedId: null,
        onSelect: () => undefined,
      }),
    );
    expect(loading).toContain("Loading your activities…");
    expect(loading).toContain("data-lti-activity-reuse-loading");
    expect(loading).not.toContain("No activities in this organization yet.");
    expect(loading).not.toContain("Add");
    const picker = renderToStaticMarkup(createElement(LtiDeepLinkPicker));
    expect(picker).toContain("Reuse one of your existing activities");
    expect(picker).toContain("data-lti-reuse-toggle");
    expect(picker).not.toContain("Loading your activities…");
    expect(picker).not.toContain("No activities in this organization yet.");
  });

  it("renders a compact single-select table with Select on the row", () => {
    const html = renderToStaticMarkup(
      createElement(LtiActivityReuseList, {
        activities: ACTIVITIES,
        loading: false,
        selectedId: "a1",
        onSelect: () => undefined,
      }),
    );
    expect(html).toContain("Reuse one of your activities");
    expect(html).toContain("data-lti-activity-reuse-table");
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('role="radio"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain("Medical test Bayes");
    expect(html).toContain("A test is 99% accurate. What is P(disease | positive)?");
    expect(html).toContain("Select");
    expect(html).not.toMatch(/>\s*Add\s*</);
    expect(html).not.toContain("font-mono text-[10px] uppercase tracking-[0.14em]");
    expect(html).toContain("truncate");
    expect(html).toContain("sm:flex-row");
    expect(html).toContain("w-full shrink-0 sm:ml-auto sm:w-auto");
    expect(html).toContain("whitespace-normal break-words");
    expect(html).toContain('title="A test is 99% accurate. What is P(disease | positive)?"');
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(/\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i);
    expect(html).not.toContain("View tree");
    const withTree = renderToStaticMarkup(
      createElement(LtiActivityReuseList, {
        activities: [{ ...ACTIVITIES[0]!, embeddingsProblemId: "rprob_1" }],
        loading: false,
        selectedId: "a1",
        onSelect: () => undefined,
        onViewTree: () => undefined,
      }),
    );
    expect(withTree).toContain("View tree");
    expect(withTree).toContain("data-uncertainty-tree-view-open");
  });

  it("shows the empty copy only after load finishes with no activities", () => {
    const html = renderToStaticMarkup(
      createElement(LtiActivityReuseList, {
        activities: [],
        loading: false,
        selectedId: null,
        onSelect: () => undefined,
      }),
    );
    expect(html).toContain("No activities in this organization yet.");
    expect(html).toContain("data-lti-activity-reuse-empty");
    expect(html).not.toContain("Loading your activities…");
  });
});
