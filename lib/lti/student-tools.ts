/**
 * Plain-language student tools that read and write Extended Commands JSON.
 * Internal command names stay; only the LTI editor labels change.
 */

import {
  parseProblemCommandsConfig,
  serializeProblemCommandsConfig,
} from "@/lib/extended-commands/parse";
import type { CommandDef, FieldSpec, ProblemCommandsConfig } from "@/lib/extended-commands/types";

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

export type StudentToolSelection = {
  presetIds: StudentToolId[];
  extra: ExtraStudentTool[];
};

const PRESET_BY_ID = new Map(STUDENT_TOOL_PRESETS.map((row) => [row.id, row]));
const PRESET_BY_COMMAND = new Map(STUDENT_TOOL_PRESETS.map((row) => [row.commandName, row]));

function fieldForPreset(preset: StudentToolPreset): FieldSpec[] {
  if (preset.fieldType === "number") {
    return [{ type: "number", name: "value", label: "Number", required: true }];
  }
  if (preset.fieldType === "choice") {
    return [
      {
        type: "choice",
        name: "choice",
        label: "Choice",
        required: true,
        options: [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
          { value: "c", label: "C" },
        ],
      },
    ];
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

export function commandFromStudentToolPreset(preset: StudentToolPreset): CommandDef {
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
    inputs: fieldForPreset(preset),
  };
}

function primaryFieldType(command: CommandDef): FieldSpec["type"] | null {
  return command.inputs[0]?.type ?? null;
}

function matchPreset(command: CommandDef, used: Set<StudentToolId>): StudentToolPreset | null {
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

export function studentToolSelectionFromConfig(
  config: ProblemCommandsConfig | null,
): StudentToolSelection {
  if (!config?.commands.length) return { presetIds: [], extra: [] };
  const used = new Set<StudentToolId>();
  const extra: ExtraStudentTool[] = [];
  for (const command of config.commands) {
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
  return { presetIds: STUDENT_TOOL_PRESETS.filter((row) => used.has(row.id)).map((row) => row.id), extra };
}

export function studentToolsFromCommandsJson(json: string): StudentToolSelection {
  try {
    const raw = json.trim() ? JSON.parse(json) : null;
    return studentToolSelectionFromConfig(parseProblemCommandsConfig(raw, { strict: false }));
  } catch {
    return { presetIds: [], extra: [] };
  }
}

function commandByName(
  config: ProblemCommandsConfig | null,
  name: string,
): CommandDef | undefined {
  return config?.commands.find((row) => row.name === name);
}

export function commandsConfigFromStudentTools(input: {
  presetIds: readonly string[];
  extraNames?: readonly string[];
  previousJson?: string;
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
  const commands: CommandDef[] = [];
  const seen = new Set<string>();
  for (const id of input.presetIds) {
    const preset = PRESET_BY_ID.get(id as StudentToolId);
    if (!preset) continue;
    const existing =
      commandByName(previous, preset.commandName) ??
      previous?.commands.find((row) => matchPreset(row, new Set())?.id === preset.id);
    const next = existing ?? commandFromStudentToolPreset(preset);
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
  return {
    version: previous?.version ?? 1,
    sidePanel: previous?.sidePanel ?? { tabs: [{ id: "submit", label: "Submit" }] },
    commands,
  };
}

export function commandsJsonFromStudentTools(input: {
  presetIds: readonly string[];
  extraNames?: readonly string[];
  previousJson?: string;
}): string {
  return serializedCommandsJson(commandsConfigFromStudentTools(input));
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
