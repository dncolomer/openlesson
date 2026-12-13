/**
 * Host invoke/trace types. Canvas schema (FieldSpec, CommandDef) lives in
 * `lib/unsys-canvas/extended-commands-schema.ts` until unsys-canvas exports it.
 */

export type {
  ChoiceOption,
  CommandDef,
  CommandFieldType,
  CommandHandler,
  CommandHandlerKind,
  CommandLimits,
  CommandOutputRenderer,
  CommandOutputSpec,
  CommandVisibleTo,
  FieldSpec,
  ProblemCommandsConfig,
} from "@/lib/unsys-canvas/extended-commands-schema";

export {
  COMMAND_FIELD_TYPES,
  COMMAND_HANDLERS,
  COMMAND_NAME_PATTERN,
  COMMAND_OUTPUT_RENDERERS,
  COMMAND_PRIVACY_SENTENCE,
  COMMAND_VISIBLE_TO,
} from "@/lib/unsys-canvas/extended-commands-schema";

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
