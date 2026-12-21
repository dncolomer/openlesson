import { readFileSync } from "node:fs";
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
import { UNSYS_CANVAS_COMMANDS } from "unsys-canvas";
import {
  CANVAS_POWER_TOOLS,
  commandFromPowerTool,
  commandFromStudentToolPreset,
  commandsJsonFromStudentTools,
  STUDENT_TOOL_PRESETS,
  studentChoiceIssues,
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
    expect(selection.powerToolIds).toEqual([]);
    expect(selection.extra).toEqual([]);
  });

  it("defaults student input to none and writes canvas power tools as builtin commands", () => {
    expect(studentToolsFromCommandsJson("").presetIds).toEqual([]);
    expect(studentToolsFromCommandsJson("").powerToolIds).toEqual([]);
    const ids = CANVAS_POWER_TOOLS.map((row) => row.id);
    expect(ids).toContain("simplify");
    expect(ids).toContain("breakdown");
    expect(ids).toContain("concepts");
    expect(ids).toContain("questions");
    expect(ids).toContain("suggest-insight");
    expect(ids).not.toContain("pretty");
    expect(ids).not.toContain("connect");
    expect(ids).not.toContain("marker");
    expect(ids).not.toContain("clear-marker");
    expect(ids).toEqual([
      ...UNSYS_CANVAS_COMMANDS.filter(
        (row) => !row.boardOnly && row.id !== "marker" && row.id !== "clear-marker",
      ).map((row) => row.id),
      "suggest-insight",
    ]);
    const json = commandsJsonFromStudentTools({
      presetIds: [],
      powerToolIds: ["breakdown", "suggest-insight"],
    });
    const config = parseProblemCommandsConfig(json, { strict: true });
    expect(config?.commands.map((row) => row.handler)).toEqual([
      { kind: "builtin", id: "breakdown" },
      { kind: "builtin", id: "suggest-insight" },
    ]);
    expect(studentToolsFromCommandsJson(json).powerToolIds).toEqual(["breakdown", "suggest-insight"]);
    expect(commandFromPowerTool(CANVAS_POWER_TOOLS.find((row) => row.id === "simplify")!).name).toBe(
      "simplify",
    );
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

  it("persists multiple-choice labels, order, and an optional intended answer", () => {
    const json = commandsJsonFromStudentTools({
      presetIds: ["multiple_choice"],
      choiceOptions: [
        { id: "a", label: "  Bayes  " },
        { id: "b", label: "Frequentist", correct: true },
        { id: "c", label: "Neither" },
      ],
    });
    const config = parseProblemCommandsConfig(json, { strict: true });
    const field = config?.commands[0]?.inputs[0];
    expect(field?.type).toBe("choice");
    expect(field && "options" in field ? field.options : []).toEqual([
      { value: "bayes", label: "Bayes" },
      { value: "frequentist", label: "Frequentist" },
      { value: "neither", label: "Neither" },
    ]);
    expect(field && "default" in field ? field.default : null).toBe("frequentist");
    expect(studentToolsFromCommandsJson(json).presetIds).toEqual(["multiple_choice"]);
  });

  it("rejects empty or duplicate choice labels in the editor", () => {
    expect(studentChoiceIssues([{ id: "a", label: "" }, { id: "b", label: "One" }])).toContain(
      "Every option needs a label.",
    );
    expect(
      studentChoiceIssues([
        { id: "a", label: "Same" },
        { id: "b", label: "same" },
      ]),
    ).toContain("Options cannot repeat.");
    expect(studentChoiceIssues([{ id: "a", label: "Only" }])).toContain("Add at least two options.");
    expect(
      studentChoiceIssues([
        { id: "a", label: "Yes" },
        { id: "b", label: "No" },
      ]),
    ).toEqual([]);
  });
});

describe("lti simulated class mix", () => {
  it("ignores professor approach mix and only records a reference solution", () => {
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
    expect(plan.simulate).toBe(false);
    expect(plan.createReference).toBe(true);
    expect(plan.includeAiUse).toBe(false);
    expect(plan.aiUseCatalogIds).toEqual([]);
    expect(plan.durationMinutes).toBe(20);
    expect(plan.regionName).toBe("Bayes class map");
    expect(plan.strategies).toEqual([]);
    expect(CLASS_APPROACHES).toHaveLength(4);
    expect(samplesPerStrategyForClassSize({ classSize: 24, approachCount: 4 })).toBe(6);
    expect(
      strategiesFromClassApproaches([
        "methodical",
        "trial_and_error",
        "shortcut_seeking",
        "gets_stuck_early",
      ]).map((row) => row.id),
    ).toEqual(["information-seeking", "novelty-seeking", "exploit-heavy", "narrow-and-deep"]);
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
    expect(html).toContain("Student input");
    expect(html).toContain("Power tools");
    expect(html).toContain("These tools use AI on the board, on the spot, to help the student break things down.");
    expect(html).toContain("Pick a ready problem from the catalog");
    expect(html).toContain("Uncertainty tree");
    expect(html).toContain("Generated from the reference. You can view it here. It cannot be edited.");
    expect(html).toContain("data-uncertainty-tree-panel");
    expect(html).toContain("data-lti-public-catalog");
    expect(html).not.toContain("Coming soon");
    expect(html).toContain("Reuse one of your existing activities");
    expect(html).toContain("Starting board (optional)");
    expect(html).toContain("https://www.uncertain.systems");
    expect(html).toContain("Uncertain Systems is for group activities on a canvas");
    expect(html).toContain("data-lti-start-options");
    expect(html).toContain("data-lti-reuse-toggle");
    expect(html).not.toContain("data-lti-deep-link-protocols");
    const authoring = readFileSync("components/lti/lti-commands-authoring.tsx", "utf8");
    expect(authoring).toContain("LtiChoiceOptionsEditor");
    expect(authoring).toContain("SelectedToolsCanvasFrame");
    expect(readFileSync("components/lti/lti-choice-options-editor.tsx", "utf8")).toContain(
      "data-lti-choice-options",
    );
    expect(readFileSync("components/unsys-canvas/selected-tools-canvas-frame.tsx", "utf8")).toContain(
      "data-unsys-canvas-selected-tools-only",
    );
    expect(html).toContain("Optionally solve once on the canvas");
    expect(html).toContain("The class view fills in as students work");
    expect(html).toContain("three readings: Reference");
    expect(html).toContain("Record your reference solve");
    expect(html).not.toContain("Add a simulated class first");
    expect(html).not.toContain("Mix of approaches");
    expect(html).not.toMatch(/\bon the left\b/i);
    expect(html).not.toMatch(/\bon the right\b/i);
    expect(html).toContain("sm:grid-cols-2");
  });

  it("renders the multiple-choice editor when that input is on", () => {
    const json = commandsJsonFromStudentTools({
      presetIds: ["multiple_choice"],
      choiceOptions: [
        { id: "a", label: "Bayes", correct: true },
        { id: "b", label: "Frequentist" },
      ],
    });
    const html = renderToStaticMarkup(
      createElement(LtiCommandsAuthoring, {
        getTitle: () => "T",
        getProblem: () => "P",
        initialJson: json,
      }),
    );
    expect(html).toContain("data-lti-choice-options");
    expect(html).toContain("Bayes");
    expect(html).toContain("Frequentist");
    expect(html).toContain("data-lti-commands-preview");
    expect(html).toContain("data-unsys-canvas-selected-tools-only");
    expect(html).toContain("data-unsys-canvas-hide-commands-tab");
    const withTools = renderToStaticMarkup(
      createElement(LtiCommandsAuthoring, {
        getTitle: () => "T",
        getProblem: () => "P",
        initialJson: commandsJsonFromStudentTools({
          presetIds: ["multiple_choice"],
          powerToolIds: ["simplify"],
          choiceOptions: [
            { id: "a", label: "Bayes" },
            { id: "b", label: "Frequentist" },
          ],
        }),
      }),
    );
    expect(withTools).toContain("data-unsys-canvas-extended-command");
    expect(withTools).toContain("simplify");
    expect(withTools).toContain("data-unsys-canvas-selected-tools-only");
  });
});
