/**
 * Canvas schema types come from unsys-canvas / unsys-canvas/core.
 * Host-only: handlers, traces, invoke dispatcher.
 */

import type {
  CommandDef as CanvasCommandDef,
  FieldSpec,
  ProblemCommandsConfig as CanvasProblemCommandsConfig,
} from "unsys-canvas";
import type {
  CommandDef as CoreCommandDef,
  ProblemCommandsConfig as CoreProblemCommandsConfig,
} from "unsys-canvas/core";

export type { FieldSpec };
export type {
  FieldType,
  UnsysCanvasBoardEditPolicy,
  UnsysCanvasCommandBridge,
  UnsysCanvasCommandBridgeRequest,
  UnsysCanvasCommandBridgeResult,
  UnsysCanvasHandle,
  UnsysCanvasSpawnRegion,
} from "unsys-canvas/core";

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

export const COMMAND_NAME_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;

export type ChoiceOption = { value: string; label: string };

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

/** Canvas CommandDef plus host handler / visibility. */
export type CommandDef = CanvasCommandDef &
  CoreCommandDef & {
    handler?: CommandHandler;
    visibleTo?: CommandVisibleTo[];
  };

export type ProblemCommandsConfig = Omit<CanvasProblemCommandsConfig & CoreProblemCommandsConfig, "commands"> & {
  version?: number;
  commands: CommandDef[];
};

export type CommandActor = { id: string; label?: string };

export interface CommandInvokeRequest {
  command: string;
  invocation_id: string;
  board_id: string;
  actor: CommandActor;
  inputs: Record<string, unknown>;
  client_time?: string;
}

export const COMMAND_INVOKE_STATUSES = [
  "ok",
  "invalid_input",
  "limit_reached",
  "handler_error",
] as const;
export type CommandInvokeStatus = (typeof COMMAND_INVOKE_STATUSES)[number];

export interface CommandInvokeResponse {
  invocation_id: string;
  status: CommandInvokeStatus;
  output: unknown;
  trace_seq: number;
  fieldErrors?: Record<string, string>;
}

export const COMMAND_TRACE_KIND = "command_invocation" as const;

export interface CommandTraceRecord {
  kind: typeof COMMAND_TRACE_KIND;
  seq: number;
  trace_id: string;
  participant_id: string;
  actor: CommandActor;
  command: string;
  command_version: number;
  inputs: Record<string, unknown>;
  output: unknown;
  status: CommandInvokeStatus;
  server_time: string;
  client_time?: string;
  duration_ms: number;
}

export type CommandTraceStore = {
  last_seq: number;
  records: CommandTraceRecord[];
};

export const COMMAND_INVOKE_PATH = "/api/v3/commands/invoke" as const;
export const COMMAND_AUTHORING_DRAFT_PATH = "/api/authoring/draft" as const;
