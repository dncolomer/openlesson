import { getChat, getChatConfig } from "@/lib/ai/chat";
import { CANTILEVER_COMMANDS_FIXTURE } from "@/lib/extended-commands/cantilever-fixture";
import {
  parseProblemCommandsConfig,
  serializeProblemCommandsConfig,
} from "@/lib/extended-commands/parse";
import type { ProblemCommandsConfig } from "@/lib/extended-commands/types";

const SYSTEM = `You draft Extended Commands JSON for Unsys Canvas (not an OpenLesson-only schema).
Return only JSON matching:
{ "version": 1, "sidePanel": { "tabs": [{ "id": string, "label": string }] }, "commands": [CommandDef] }
CommandDef: name (snake_case), label, optional description, optional tab, inputs (FieldSpec[]), handler ({"kind":"record"} unless a real http url is given), optional output.renderer (auto|text|key_values|table|readout_bars), optional limits.
FieldSpec: name, label, type (number|text|choice|rows|toggle); choice options use {value,label}. Commands are recorded for the professor and never graded. Do not invent scoring, correctness, or canvas writes.`;

export function heuristicCommandDraft(input: {
  title?: string;
  problem?: string;
}): ProblemCommandsConfig {
  const hay = `${input.title || ""}\n${input.problem || ""}`.toLowerCase();
  if (hay.includes("cantilever")) return CANTILEVER_COMMANDS_FIXTURE;
  const name = String(input.title || "").trim() || "this problem";
  return {
    version: 1,
    sidePanel: { tabs: [{ id: "submit", label: "Submit" }] },
    commands: [
      {
        name: "record_attempt_notes",
        label: "Record notes",
        description: `Save a note about ${name} for the professor. This is not scored.`,
        tab: "submit",
        handler: { kind: "record" },
        output: { renderer: "text", keepHistory: true },
        inputs: [
          {
            type: "text",
            name: "note",
            label: "Note",
            max: 800,
            required: true,
            placeholder: "What did you try, and what would you like reviewed?",
          },
        ],
      },
    ],
  };
}

export async function draftProblemCommands(input: {
  title?: string;
  problem?: string;
}): Promise<{ config: ProblemCommandsConfig; source: "llm" | "heuristic" }> {
  const fallback = heuristicCommandDraft(input);
  const key = getChatConfig().apiKey;
  if (!key) return { config: fallback, source: "heuristic" };
  try {
    const result = (await getChat().completeJson(
      [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: JSON.stringify({
            title: String(input.title || "").trim(),
            problem: String(input.problem || "").trim(),
          }),
        },
      ],
      {
        maxTokens: 1800,
        temperature: 0.2,
        model: getChatConfig().canvasCommandModel,
      },
    )) as { success?: boolean; data?: unknown };
    const parsed = parseProblemCommandsConfig(result?.data, { strict: true });
    if (parsed?.commands.length) return { config: parsed, source: "llm" };
  } catch {
    /* fall through */
  }
  return { config: fallback, source: "heuristic" };
}

export function commandsJsonForForm(config: ProblemCommandsConfig | null): string {
  const serialized = serializeProblemCommandsConfig(config);
  return serialized ? JSON.stringify(serialized, null, 2) : "";
}
