/**
 * Plain-language student tools that read and write Extended Commands JSON.
 * Internal command names stay; only the LTI editor labels change.
 */

import { UNSYS_CANVAS_COMMANDS } from "unsys-canvas";
import {
  parseProblemCommandsConfig,
  serializeProblemCommandsConfig,
} from "@/lib/extended-commands/parse";
import type { CommandDef, CommandHandler, FieldSpec, ProblemCommandsConfig } from "@/lib/extended-commands/types";

export type StudentToolId =
  | "answer_box"
  | "number_input"
  | "short_explanation"
  | "multiple_choice"
  | "value_table"
  | "yes_no";

export type StudentToolPreset = {
  id: StudentToolId;
  name: string;
  description: string;
  commandName: string;
  fieldType: FieldSpec["type"];
};

export const STUDENT_TOOL_PRESETS: readonly StudentToolPreset[] = [
  {
    id: "answer_box",
    name: "Answer box",
    description: "Hand in the final result.",
    commandName: "submit_answer",
    fieldType: "text",
  },
  {
    id: "number_input",
    name: "Number input",
    description: "Enter a number.",
    commandName: "submit_number",
    fieldType: "number",
  },
  {
    id: "short_explanation",
    name: "Short explanation",
    description: "Write a short account of the steps you took.",
    commandName: "submit_explanation",
    fieldType: "text",
  },
  {
    id: "multiple_choice",
    name: "Multiple choice",
    description: "Pick one option.",
    commandName: "submit_choice",
    fieldType: "choice",
  },
  {
    id: "value_table",
    name: "Value table",
    description: "Fill in rows of numbers or short values.",
    commandName: "submit_table",
    fieldType: "rows",
  },
  {
    id: "yes_no",
    name: "Yes / no",
    description: "Turn a switch on or off.",
    commandName: "submit_toggle",
    fieldType: "toggle",
  },
];

export type ExtraStudentTool = {
  name: string;
  label: string;
  description: string;
};

export type CanvasPowerTool = {
  id: string;
  name: string;
  description: string;
};

function firstSentence(text: string): string {
  const trimmed = String(text || "").trim();
  const cut = trimmed.split(/(?<=\.)\s/)[0] || trimmed;
  return cut.endsWith(".") ? cut : `${cut}.`;
}

const POWER_TOOL_DESCRIPTION: Record<string, string> = {
  simplify: "Place a shorter, plainer rewrite next to the original marks.",
  breakdown: "Fan a mark into smaller linked parts.",
  concepts: "Fan named concepts out into linked nodes.",
  draw: "Carry out the highlighted problem and show the result.",
  refactor: "Replace the selected marks with a clearer rewrite.",
  questions: "Place three follow-up questions that help reduce uncertainty.",
  "suggest-insight": "Place one suggested next sentence on the board.",
};

/** Marker overlay tools are board-only chrome, not AI power tools. */
const BOARD_OVERLAY_COMMAND_IDS = new Set(["marker", "clear-marker"]);

/** AI board tools from Unsys Canvas, plus Suggest from the app ask kinds. */
export const CANVAS_POWER_TOOLS: readonly CanvasPowerTool[] = [
  ...UNSYS_CANVAS_COMMANDS.filter(
    (command) => !command.boardOnly && !BOARD_OVERLAY_COMMAND_IDS.has(command.id),
  ).map((command) => ({
    id: command.id,
    name: command.label,
    description: POWER_TOOL_DESCRIPTION[command.id] || firstSentence(command.tooltip),
  })),
  {
    id: "suggest-insight",
    name: "Suggest",
    description: POWER_TOOL_DESCRIPTION["suggest-insight"]!,
  },
];

export type StudentToolSelection = {
  presetIds: StudentToolId[];
  powerToolIds: string[];
  extra: ExtraStudentTool[];
};

const PRESET_BY_ID = new Map(STUDENT_TOOL_PRESETS.map((row) => [row.id, row]));
const PRESET_BY_COMMAND = new Map(STUDENT_TOOL_PRESETS.map((row) => [row.commandName, row]));
const POWER_BY_ID = new Map(CANVAS_POWER_TOOLS.map((row) => [row.id, row]));
const POWER_BY_COMMAND_NAME = new Map(
  CANVAS_POWER_TOOLS.map((row) => [powerToolCommandName(row.id), row]),
);

export function powerToolCommandName(id: string): string {
  return String(id || "")
    .trim()
    .replace(/-/g, "_");
}

function builtinId(handler: CommandHandler | undefined): string | null {
  return handler && handler.kind === "builtin" ? handler.id : null;
}

export type StudentChoiceOption = {
  id: string;
  label: string;
  correct?: boolean;
};

const CHOICE_COMMAND = "submit_choice";

export function emptyStudentChoiceOptions(): StudentChoiceOption[] {
  return [
    { id: "a", label: "" },
    { id: "b", label: "" },
  ];
}

export function studentChoiceIssues(options: readonly StudentChoiceOption[]): string[] {
  const labels = options.map((row) => String(row.label || "").trim());
  const filled = labels.filter(Boolean);
  const issues: string[] = [];
  if (labels.some((label) => !label)) issues.push("Every option needs a label.");
  if (filled.length < 2) issues.push("Add at least two options.");
  const seen = new Set<string>();
  for (const label of filled) {
    const key = label.toLowerCase();
    if (seen.has(key)) {
      issues.push("Options cannot repeat.");
      break;
    }
    seen.add(key);
  }
  return issues;
}

function slugChoiceValue(label: string, index: number, used: Set<string>): string {
  const base =
    String(label || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 32) || String.fromCharCode(97 + (index % 26));
  let value = base;
  let n = 2;
  while (used.has(value)) {
    value = `${base}_${n}`;
    n += 1;
  }
  used.add(value);
  return value;
}

export function choiceFieldFromOptions(options: readonly StudentChoiceOption[]): FieldSpec {
  const used = new Set<string>();
  const parsed = options.map((row, index) => ({
    value: slugChoiceValue(row.label || row.id, index, used),
    label: String(row.label || "").trim() || `Option ${index + 1}`,
    correct: Boolean(row.correct),
  }));
  const correct = parsed.find((row) => row.correct);
  return {
    type: "choice",
    name: "choice",
    label: "Choice",
    required: true,
    options: parsed.map((row) => ({ value: row.value, label: row.label })),
    ...(correct ? { default: correct.value } : {}),
  };
}

export function studentChoiceOptionsFromConfig(
  config: ProblemCommandsConfig | null,
): StudentChoiceOption[] {
  const field = config?.commands.find((row) => row.name === CHOICE_COMMAND)?.inputs.find(
    (item) => item.type === "choice",
  );
  const options = field?.options ?? [];
  if (options.length < 2) return emptyStudentChoiceOptions();
  const correctValue = field && "default" in field ? String(field.default ?? "") : "";
  return options.map((row, index) => ({
    id: row.value || String.fromCharCode(97 + index),
    label: row.label || row.value,
    correct: Boolean(correctValue) && row.value === correctValue,
  }));
}

function fieldForPreset(
  preset: StudentToolPreset,
  choiceOptions?: readonly StudentChoiceOption[],
): FieldSpec[] {
  if (preset.fieldType === "number") {
    return [{ type: "number", name: "value", label: "Number", required: true }];
  }
  if (preset.fieldType === "choice") {
    const options = choiceOptions?.length ? choiceOptions : emptyStudentChoiceOptions();
    return [choiceFieldFromOptions(options)];
  }
  if (preset.fieldType === "rows") {
    return [
      {
        type: "rows",
        name: "rows",
        label: "Rows",
        required: true,
        columns: [
          { type: "text", name: "label", label: "Label" },
          { type: "number", name: "value", label: "Value" },
        ],
      },
    ];
  }
  if (preset.fieldType === "toggle") {
    return [{ type: "toggle", name: "value", label: "Yes", required: true }];
  }
  const name = preset.id === "answer_box" ? "answer" : "text";
  const label = preset.id === "answer_box" ? "Answer" : "Explanation";
  return [
    {
      type: "text",
      name,
      label,
      required: true,
      max: preset.id === "short_explanation" ? 800 : 400,
      placeholder: preset.description,
    },
  ];
}

export function commandFromStudentToolPreset(
  preset: StudentToolPreset,
  choiceOptions?: readonly StudentChoiceOption[],
): CommandDef {
  return {
    name: preset.commandName,
    label: preset.name,
    description: preset.description,
    tab: "submit",
    handler: { kind: "record" },
    output: {
      renderer: preset.fieldType === "text" ? "text" : "key_values",
      keepHistory: true,
    },
    inputs: fieldForPreset(preset, choiceOptions),
  };
}

function primaryFieldType(command: CommandDef): FieldSpec["type"] | null {
  return command.inputs[0]?.type ?? null;
}

function matchPowerTool(command: CommandDef, used: Set<string>): CanvasPowerTool | null {
  const fromHandler = builtinId(command.handler);
  if (fromHandler && POWER_BY_ID.has(fromHandler) && !used.has(fromHandler)) {
    return POWER_BY_ID.get(fromHandler) ?? null;
  }
  const fromName = POWER_BY_COMMAND_NAME.get(command.name);
  if (fromName && !used.has(fromName.id)) return fromName;
  return null;
}

function matchPreset(command: CommandDef, used: Set<StudentToolId>): StudentToolPreset | null {
  if (matchPowerTool(command, new Set())) return null;
  const byName = PRESET_BY_COMMAND.get(command.name);
  if (byName && !used.has(byName.id)) return byName;
  const label = command.label.trim().toLowerCase();
  const byLabel = STUDENT_TOOL_PRESETS.find(
    (row) => !used.has(row.id) && row.name.toLowerCase() === label,
  );
  if (byLabel) return byLabel;
  const fieldType = primaryFieldType(command);
  if (!fieldType) return null;
  return STUDENT_TOOL_PRESETS.find((row) => !used.has(row.id) && row.fieldType === fieldType) ?? null;
}

export function commandFromPowerTool(tool: CanvasPowerTool): CommandDef {
  return {
    name: powerToolCommandName(tool.id),
    label: tool.name,
    description: tool.description,
    tab: "commands",
    handler: { kind: "builtin", id: tool.id },
    inputs: [],
  };
}

export function studentToolSelectionFromConfig(
  config: ProblemCommandsConfig | null,
): StudentToolSelection {
  if (!config?.commands.length) return { presetIds: [], powerToolIds: [], extra: [] };
  const used = new Set<StudentToolId>();
  const usedPower = new Set<string>();
  const extra: ExtraStudentTool[] = [];
  for (const command of config.commands) {
    const power = matchPowerTool(command, usedPower);
    if (power) {
      usedPower.add(power.id);
      continue;
    }
    const preset = matchPreset(command, used);
    if (preset) {
      used.add(preset.id);
      continue;
    }
    extra.push({
      name: command.name,
      label: command.label,
      description: command.description || "A tool from the suggested set.",
    });
  }
  return {
    presetIds: STUDENT_TOOL_PRESETS.filter((row) => used.has(row.id)).map((row) => row.id),
    powerToolIds: CANVAS_POWER_TOOLS.filter((row) => usedPower.has(row.id)).map((row) => row.id),
    extra,
  };
}

export function studentToolsFromCommandsJson(json: string): StudentToolSelection {
  try {
    const raw = json.trim() ? JSON.parse(json) : null;
    return studentToolSelectionFromConfig(parseProblemCommandsConfig(raw, { strict: false }));
  } catch {
    return { presetIds: [], powerToolIds: [], extra: [] };
  }
}

export function studentToolLabels(json: string): string[] {
  const selection = studentToolsFromCommandsJson(json);
  const labels: string[] = [];
  for (const id of selection.presetIds) {
    const preset = PRESET_BY_ID.get(id);
    if (preset) labels.push(preset.name);
  }
  for (const id of selection.powerToolIds) {
    const tool = POWER_BY_ID.get(id);
    if (tool) labels.push(tool.name);
  }
  for (const extra of selection.extra) labels.push(extra.label);
  return labels;
}

function commandByName(
  config: ProblemCommandsConfig | null,
  name: string,
): CommandDef | undefined {
  return config?.commands.find((row) => row.name === name);
}

export function commandsConfigFromStudentTools(input: {
  presetIds: readonly string[];
  powerToolIds?: readonly string[];
  extraNames?: readonly string[];
  previousJson?: string;
  choiceOptions?: readonly StudentChoiceOption[];
}): ProblemCommandsConfig | null {
  let previous: ProblemCommandsConfig | null = null;
  try {
    const raw = input.previousJson?.trim() ? JSON.parse(input.previousJson) : null;
    previous = parseProblemCommandsConfig(raw, { strict: false });
  } catch {
    previous = null;
  }
  const previousSelection = studentToolSelectionFromConfig(previous);
  const extraKeep = new Set(
    (input.extraNames ?? previousSelection.extra.map((row) => row.name)).filter(Boolean),
  );
  const powerIds = input.powerToolIds ?? previousSelection.powerToolIds;
  const commands: CommandDef[] = [];
  const seen = new Set<string>();
  for (const id of input.presetIds) {
    const preset = PRESET_BY_ID.get(id as StudentToolId);
    if (!preset) continue;
    const existing =
      commandByName(previous, preset.commandName) ??
      previous?.commands.find((row) => matchPreset(row, new Set())?.id === preset.id);
    let next = existing ?? commandFromStudentToolPreset(preset, input.choiceOptions);
    if (preset.id === "multiple_choice") {
      const options = input.choiceOptions ?? studentChoiceOptionsFromConfig(previous);
      next = { ...next, inputs: fieldForPreset(preset, options) };
    }
    if (seen.has(next.name)) continue;
    seen.add(next.name);
    commands.push(next);
  }
  for (const id of powerIds) {
    const tool = POWER_BY_ID.get(id);
    if (!tool) continue;
    const existing =
      commandByName(previous, powerToolCommandName(tool.id)) ??
      previous?.commands.find((row) => matchPowerTool(row, new Set())?.id === tool.id);
    const next = existing ?? commandFromPowerTool(tool);
    if (seen.has(next.name)) continue;
    seen.add(next.name);
    commands.push(next);
  }
  for (const command of previous?.commands ?? []) {
    if (seen.has(command.name) || !extraKeep.has(command.name)) continue;
    seen.add(command.name);
    commands.push(command);
  }
  if (!commands.length) return null;
  const tabs = [
    ...(input.presetIds.length || extraKeep.size ? [{ id: "submit", label: "Submit" }] : []),
    ...(powerIds.length ? [{ id: "commands", label: "Tools" }] : []),
  ];
  return {
    version: previous?.version ?? 1,
    sidePanel: {
      tabs: tabs.length ? tabs : previous?.sidePanel?.tabs ?? [{ id: "submit", label: "Submit" }],
    },
    commands,
  };
}

/** New activities start with Answer box so the Submit tab is present. Authors can still pick None. */
export function defaultStudentInputCommandsJson(): string {
  return commandsJsonFromStudentTools({ presetIds: ["answer_box"] });
}

export function commandsJsonFromStudentTools(input: {
  presetIds: readonly string[];
  powerToolIds?: readonly string[];
  extraNames?: readonly string[];
  previousJson?: string;
  choiceOptions?: readonly StudentChoiceOption[];
}): string {
  return serializedCommandsJson(commandsConfigFromStudentTools(input));
}

export function configHasSelectedPowerTools(config: ProblemCommandsConfig | null): boolean {
  return Boolean(
    config?.commands.some(
      (row) =>
        row.tab === "commands" ||
        (row.handler && row.handler.kind === "builtin"),
    ),
  );
}

export function parsedCommandsFromJson(json: string): ProblemCommandsConfig | null {
  try {
    const raw = json.trim() ? JSON.parse(json) : null;
    return parseProblemCommandsConfig(raw, { strict: false });
  } catch {
    return null;
  }
}

export function serializedCommandsJson(config: ProblemCommandsConfig | null): string {
  const serialized = serializeProblemCommandsConfig(config);
  return serialized ? JSON.stringify(serialized, null, 2) : "";
}
