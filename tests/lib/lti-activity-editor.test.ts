import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LtiCommandsAuthoring } from "@/components/lti/lti-commands-authoring";
import { LtiDeepLinkPicker } from "@/components/lti/lti-deep-link-picker";
import { LtiDeepLinkIntro } from "@/components/lti/lti-deep-link-intro";
import {
  CLASS_APPROACHES,
  parseActivityComparisonFields,
  samplesPerStrategyForClassSize,
  strategiesFromClassApproaches,
} from "@/lib/lti/activity-comparison";
import {
  commandFromStudentToolPreset,
  commandsJsonFromStudentTools,
  STUDENT_TOOL_PRESETS,
  studentToolsFromCommandsJson,
} from "@/lib/lti/student-tools";
import { parseProblemCommandsConfig } from "@/lib/extended-commands/parse";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

describe("lti student tools", () => {
  it("writes preset toggles into the same commands JSON", () => {
    const json = commandsJsonFromStudentTools({
      presetIds: ["answer_box", "number_input"],
    });
    const config = parseProblemCommandsConfig(json, { strict: true });
    expect(config?.commands.map((row) => row.name)).toEqual(["submit_answer", "submit_number"]);
    const selection = studentToolsFromCommandsJson(json);
    expect(selection.presetIds).toEqual(["answer_box", "number_input"]);
    expect(selection.extra).toEqual([]);
  });

  it("keeps extra drafted commands as extra tools", () => {
    const extra = commandFromStudentToolPreset(STUDENT_TOOL_PRESETS[0]!);
    const json = JSON.stringify(
      {
        version: 1,
        commands: [
          extra,
          {
            name: "mark_ready_for_review",
            label: "Mark ready for review",
            description: "Tell the professor this attempt is ready.",
            handler: { kind: "record" },
            inputs: [],
          },
        ],
      },
      null,
      2,
    );
    const selection = studentToolsFromCommandsJson(json);
    expect(selection.presetIds).toContain("answer_box");
    expect(selection.extra.some((row) => row.name === "mark_ready_for_review")).toBe(true);
    const next = commandsJsonFromStudentTools({
      presetIds: selection.presetIds,
      extraNames: selection.extra.map((row) => row.name),
      previousJson: json,
    });
    expect(next).toContain("mark_ready_for_review");
  });

  it("covers every command field type with a plain-language tool", () => {
    expect(STUDENT_TOOL_PRESETS.map((row) => row.fieldType).sort()).toEqual(
      ["choice", "number", "rows", "text", "text", "toggle"].sort(),
    );
  });
});

describe("lti simulated class mix", () => {
  it("maps professor approaches onto existing exploration strategies", () => {
    const strategies = strategiesFromClassApproaches([
      "methodical",
      "trial_and_error",
      "shortcut_seeking",
      "gets_stuck_early",
    ]);
    expect(strategies.map((row) => row.id)).toEqual([
      "information-seeking",
      "novelty-seeking",
      "exploit-heavy",
      "narrow-and-deep",
    ]);
    expect(CLASS_APPROACHES).toHaveLength(4);
    expect(samplesPerStrategyForClassSize({ classSize: 24, approachCount: 4 })).toBe(6);
  });

  it("parses comparison form fields for simulation and a reference link", () => {
    const plan = parseActivityComparisonFields(
      {
        simulateClass: "1",
        classSize: "24",
        approaches: "methodical,shortcut_seeking",
        includeAiUse: "1",
        createReference: "1",
        durationMinutes: "20",
        name: "Bayes",
      },
      "Bayes",
    );
    expect(plan.simulate).toBe(true);
    expect(plan.createReference).toBe(true);
    expect(plan.includeAiUse).toBe(true);
    expect(plan.aiUseCatalogIds.length).toBeGreaterThan(0);
    expect(plan.durationMinutes).toBe(20);
    expect(plan.regionName).toBe("Bayes class map");
    expect(plan.strategies.map((row) => row.id)).toEqual(["information-seeking", "exploit-heavy"]);
  });
});

describe("lti activity editor copy", () => {
  it("keeps authoring language free of banned product words", () => {
    const html =
      renderToStaticMarkup(createElement(LtiDeepLinkPicker)) +
      renderToStaticMarkup(createElement(LtiDeepLinkIntro)) +
      renderToStaticMarkup(
        createElement(LtiCommandsAuthoring, { getTitle: () => "T", getProblem: () => "P" }),
      );
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toMatch(/full privacy/i);
    expect(html).toContain("Advanced");
    expect(html).toContain("data-lti-commands-advanced");
  });
});
