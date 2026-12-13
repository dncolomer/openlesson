/**
 * Extended Commands schema (FieldSpec, CommandDef, sidePanel).
 *
 * THIS BELONGS IN `unsys-canvas` / `unsys-canvas/core`.
 * A sibling worker is adding the package API on
 * `cursor/presence-extended-commands-650c` (dncolomer/unsys-canvas).
 *
 * OpenLesson is a host: it persists this JSON on the protocol and validates
 * it on invoke. Switch the re-export in `extended-commands-from-canvas.ts`
 * to the package the moment those types ship. Do not fork the canvas UI here.
 */

export const COMMAND_NAME_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;

export const COMMAND_FIELD_TYPES = ["number", "text", "choice", "rows", "toggle"] as const;
export type CommandFieldType = (typeof COMMAND_FIELD_TYPES)[number];

export const COMMAND_HANDLERS = ["record", "http", "builtin"] as const;
export type CommandHandlerKind = (typeof COMMAND_HANDLERS)[number];

export const COMMAND_OUTPUT_RENDERERS = [
  "auto",
  "text",
  "key_values",
  "table",
  "readout_bars",
] as const;
export type CommandOutputRenderer = (typeof COMMAND_OUTPUT_RENDERERS)[number];

export const COMMAND_VISIBLE_TO = ["learner", "team"] as const;
export type CommandVisibleTo = (typeof COMMAND_VISIBLE_TO)[number];

export type ChoiceOption = { id: string; label: string };

export type FieldSpec =
  | {
      type: "number";
      id: string;
      label: string;
      unit?: string;
      min?: number;
      max?: number;
      step?: number;
      required?: boolean;
      placeholder?: string;
    }
  | {
      type: "text";
      id: string;
      label: string;
      maxLength?: number;
      multiline?: boolean;
      required?: boolean;
      placeholder?: string;
    }
  | {
      type: "choice";
      id: string;
      label: string;
      options: ChoiceOption[];
      multiple?: boolean;
      required?: boolean;
    }
  | {
      type: "rows";
      id: string;
      label: string;
      columns: FieldSpec[];
      maxRows?: number;
      required?: boolean;
    }
  | {
      type: "toggle";
      id: string;
      label: string;
      default?: boolean;
    };

export type CommandHandler =
  | { kind: "record" }
  | { kind: "http"; url: string; auth?: "session" }
  | { kind: "builtin"; id: string };

export type CommandOutputSpec = {
  renderer?: CommandOutputRenderer;
  keepHistory?: boolean;
};

export type CommandLimits = {
  maxInvocations?: number;
  cooldownS?: number;
};

export interface CommandDef {
  name: string;
  label: string;
  description?: string;
  inputs: FieldSpec[];
  tab?: string;
  handler: CommandHandler;
  output?: CommandOutputSpec;
  limits?: CommandLimits;
  visibleTo?: CommandVisibleTo[];
}

export interface ProblemCommandsConfig {
  version?: number;
  sidePanel?: { tabs?: { id: string; label: string }[] };
  commands: CommandDef[];
}

export const COMMAND_PRIVACY_SENTENCE =
  "Commands and the values you enter are recorded for the professor. Nothing is graded from this panel.";
