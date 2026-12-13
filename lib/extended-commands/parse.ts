import { normalizeWebhookUrl } from "@/lib/pow-api/tap-link-config";
import {
  COMMAND_FIELD_TYPES,
  COMMAND_HANDLERS,
  COMMAND_INVOKE_STATUSES,
  COMMAND_NAME_PATTERN,
  COMMAND_OUTPUT_RENDERERS,
  COMMAND_TRACE_KIND,
  COMMAND_VISIBLE_TO,
  type CommandDef,
  type CommandHandler,
  type CommandInvokeRequest,
  type CommandInvokeStatus,
  type CommandLimits,
  type CommandOutputSpec,
  type CommandTraceRecord,
  type CommandTraceStore,
  type FieldSpec,
  type ProblemCommandsConfig,
} from "@/lib/extended-commands/types";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(value: unknown): string | undefined {
  const next = text(value);
  return next || undefined;
}

function optionalNumber(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function optionalBool(value: unknown): boolean | undefined {
  if (value === true || value === false) return value;
  return undefined;
}

function isFieldType(value: unknown): value is FieldSpec["type"] {
  return COMMAND_FIELD_TYPES.includes(value as FieldSpec["type"]);
}

export type ParseIssue = { path: string; message: string };

export class CommandConfigError extends Error {
  readonly issues: ParseIssue[];
  constructor(issues: ParseIssue[]) {
    super(issues[0]?.message || "Invalid commands configuration");
    this.name = "CommandConfigError";
    this.issues = issues;
  }
}

function parseChoiceOptions(raw: unknown, path: string, issues: ParseIssue[]) {
  if (!Array.isArray(raw) || raw.length === 0) {
    issues.push({ path, message: "Choice fields need at least one option" });
    return [];
  }
  const options: { id: string; label: string }[] = [];
  const seen = new Set<string>();
  raw.forEach((item, index) => {
    const rec = asRecord(item);
    const id = text(rec?.id);
    const label = text(rec?.label) || id;
    if (!id) {
      issues.push({ path: `${path}[${index}].id`, message: "Option id is required" });
      return;
    }
    if (seen.has(id)) {
      issues.push({ path: `${path}[${index}].id`, message: `Duplicate option id "${id}"` });
      return;
    }
    seen.add(id);
    options.push({ id, label });
  });
  return options;
}

export function parseFieldSpec(raw: unknown, path = "field"): FieldSpec | null {
  const issues: ParseIssue[] = [];
  const field = parseFieldSpecInner(raw, path, issues, new Set());
  if (!field || issues.length) return null;
  return field;
}

function parseFieldSpecInner(
  raw: unknown,
  path: string,
  issues: ParseIssue[],
  ancestors: Set<string>,
): FieldSpec | null {
  const rec = asRecord(raw);
  if (!rec) {
    issues.push({ path, message: "Field must be an object" });
    return null;
  }
  const type = rec.type;
  if (!isFieldType(type)) {
    issues.push({ path: `${path}.type`, message: "Unknown field type" });
    return null;
  }
  const id = text(rec.id);
  const label = text(rec.label);
  if (!id) issues.push({ path: `${path}.id`, message: "Field id is required" });
  if (!label) issues.push({ path: `${path}.label`, message: "Field label is required" });
  if (!id || !label) return null;
  if (ancestors.has(id)) {
    issues.push({ path: `${path}.id`, message: `Nested field id "${id}" repeats an ancestor` });
  }

  if (type === "number") {
    const min = optionalNumber(rec.min);
    const max = optionalNumber(rec.max);
    if (min != null && max != null && min > max) {
      issues.push({ path: `${path}.min`, message: "min cannot be greater than max" });
    }
    const step = optionalNumber(rec.step);
    if (step != null && step <= 0) {
      issues.push({ path: `${path}.step`, message: "step must be positive" });
    }
    return {
      type: "number",
      id,
      label,
      unit: optionalText(rec.unit),
      min,
      max,
      step,
      required: optionalBool(rec.required),
      placeholder: optionalText(rec.placeholder),
    };
  }

  if (type === "text") {
    const maxLength = optionalNumber(rec.maxLength ?? rec.max_length);
    if (maxLength != null && maxLength < 1) {
      issues.push({ path: `${path}.maxLength`, message: "maxLength must be at least 1" });
    }
    return {
      type: "text",
      id,
      label,
      maxLength: maxLength != null ? Math.floor(maxLength) : undefined,
      multiline: optionalBool(rec.multiline),
      required: optionalBool(rec.required),
      placeholder: optionalText(rec.placeholder),
    };
  }

  if (type === "choice") {
    return {
      type: "choice",
      id,
      label,
      options: parseChoiceOptions(rec.options, `${path}.options`, issues),
      multiple: optionalBool(rec.multiple),
      required: optionalBool(rec.required),
    };
  }

  if (type === "rows") {
    const nested = new Set(ancestors);
    nested.add(id);
    const columnsRaw = Array.isArray(rec.columns) ? rec.columns : [];
    if (!columnsRaw.length) {
      issues.push({ path: `${path}.columns`, message: "Row fields need at least one column" });
    }
    const columns = columnsRaw
      .map((col, index) => parseFieldSpecInner(col, `${path}.columns[${index}]`, issues, nested))
      .filter((col): col is FieldSpec => Boolean(col));
    const maxRows = optionalNumber(rec.maxRows ?? rec.max_rows);
    if (maxRows != null && maxRows < 1) {
      issues.push({ path: `${path}.maxRows`, message: "maxRows must be at least 1" });
    }
    return {
      type: "rows",
      id,
      label,
      columns,
      maxRows: maxRows != null ? Math.floor(maxRows) : undefined,
      required: optionalBool(rec.required),
    };
  }

  return {
    type: "toggle",
    id,
    label,
    default: optionalBool(rec.default),
  };
}

function parseHandler(raw: unknown, path: string, issues: ParseIssue[]): CommandHandler {
  const rec = asRecord(raw);
  const kind = text(rec?.kind);
  if (!COMMAND_HANDLERS.includes(kind as CommandHandler["kind"])) {
    issues.push({ path: `${path}.kind`, message: "Handler kind must be record, http, or builtin" });
    return { kind: "record" };
  }
  if (kind === "http") {
    const url = normalizeWebhookUrl(rec?.url);
    if (!url) {
      issues.push({ path: `${path}.url`, message: "HTTP handler needs a public https URL" });
      return { kind: "http", url: "" };
    }
    const auth = rec?.auth === "session" ? "session" : undefined;
    return { kind: "http", url, auth };
  }
  if (kind === "builtin") {
    const id = text(rec?.id);
    if (!id) issues.push({ path: `${path}.id`, message: "Builtin handler id is required" });
    return { kind: "builtin", id: id || "unknown" };
  }
  return { kind: "record" };
}

function parseOutput(raw: unknown): CommandOutputSpec | undefined {
  const rec = asRecord(raw);
  if (!rec) return undefined;
  const renderer = text(rec.renderer);
  const keepHistory = optionalBool(rec.keepHistory ?? rec.keep_history);
  const spec: CommandOutputSpec = {};
  if (COMMAND_OUTPUT_RENDERERS.includes(renderer as CommandOutputSpec["renderer"] extends infer R ? Exclude<R, undefined> : never)) {
    spec.renderer = renderer as NonNullable<CommandOutputSpec["renderer"]>;
  }
  if (keepHistory != null) spec.keepHistory = keepHistory;
  return spec.renderer || spec.keepHistory != null ? spec : undefined;
}

function parseLimits(raw: unknown, path: string, issues: ParseIssue[]): CommandLimits | undefined {
  const rec = asRecord(raw);
  if (!rec) return undefined;
  const maxInvocations = optionalNumber(rec.maxInvocations ?? rec.max_invocations);
  const cooldownS = optionalNumber(rec.cooldownS ?? rec.cooldown_s);
  if (maxInvocations != null && maxInvocations < 1) {
    issues.push({ path: `${path}.maxInvocations`, message: "maxInvocations must be at least 1" });
  }
  if (cooldownS != null && cooldownS < 0) {
    issues.push({ path: `${path}.cooldownS`, message: "cooldownS cannot be negative" });
  }
  const limits: CommandLimits = {};
  if (maxInvocations != null) limits.maxInvocations = Math.floor(maxInvocations);
  if (cooldownS != null) limits.cooldownS = cooldownS;
  return Object.keys(limits).length ? limits : undefined;
}

export function parseCommandDef(raw: unknown, path = "command"): CommandDef | null {
  const issues: ParseIssue[] = [];
  const command = parseCommandDefInner(raw, path, issues);
  if (!command || issues.length) return null;
  return command;
}

function parseCommandDefInner(raw: unknown, path: string, issues: ParseIssue[]): CommandDef | null {
  const rec = asRecord(raw);
  if (!rec) {
    issues.push({ path, message: "Command must be an object" });
    return null;
  }
  const name = text(rec.name);
  const label = text(rec.label);
  if (!name || !COMMAND_NAME_PATTERN.test(name)) {
    issues.push({ path: `${path}.name`, message: "Command name must be snake_case" });
  }
  if (!label) issues.push({ path: `${path}.label`, message: "Command label is required" });
  const inputsRaw = rec.inputs == null ? [] : rec.inputs;
  if (!Array.isArray(inputsRaw)) {
    issues.push({ path: `${path}.inputs`, message: "inputs must be an array" });
  }
  const inputs: FieldSpec[] = [];
  const ids = new Set<string>();
  if (Array.isArray(inputsRaw)) {
    inputsRaw.forEach((item, index) => {
      const field = parseFieldSpecInner(item, `${path}.inputs[${index}]`, issues, new Set());
      if (!field) return;
      if (ids.has(field.id)) {
        issues.push({
          path: `${path}.inputs[${index}].id`,
          message: `Duplicate field id "${field.id}"`,
        });
        return;
      }
      ids.add(field.id);
      inputs.push(field);
    });
  }
  const visibleRaw = rec.visibleTo ?? rec.visible_to;
  let visibleTo: CommandDef["visibleTo"];
  if (visibleRaw != null) {
    if (!Array.isArray(visibleRaw)) {
      issues.push({ path: `${path}.visibleTo`, message: "visibleTo must be an array" });
    } else {
      visibleTo = visibleRaw.filter((item): item is NonNullable<CommandDef["visibleTo"]>[number] =>
        COMMAND_VISIBLE_TO.includes(item as never),
      );
    }
  }
  if (!name || !label) return null;
  return {
    name,
    label,
    description: optionalText(rec.description),
    inputs,
    tab: optionalText(rec.tab),
    handler: parseHandler(rec.handler, `${path}.handler`, issues),
    output: parseOutput(rec.output),
    limits: parseLimits(rec.limits, `${path}.limits`, issues),
    visibleTo,
  };
}

/**
 * Empty / missing commands → null (protocol behaves as today).
 * Invalid JSON that is present throws CommandConfigError on strict parse.
 */
export function parseProblemCommandsConfig(
  raw: unknown,
  options?: { strict?: boolean },
): ProblemCommandsConfig | null {
  if (raw == null || raw === "") return null;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      if (options?.strict) {
        throw new CommandConfigError([{ path: "commands", message: "Commands JSON is not valid" }]);
      }
      return null;
    }
  }
  const rec = asRecord(raw);
  if (!rec) {
    if (options?.strict) {
      throw new CommandConfigError([{ path: "commands", message: "Commands must be an object" }]);
    }
    return null;
  }
  const issues: ParseIssue[] = [];
  const list = rec.commands;
  if (list == null) {
    return null;
  }
  if (!Array.isArray(list)) {
    issues.push({ path: "commands", message: "commands must be an array" });
  }
  const commands: CommandDef[] = [];
  const names = new Set<string>();
  if (Array.isArray(list)) {
    if (list.length === 0) return emptyConfigFrom(rec);
    list.forEach((item, index) => {
      const command = parseCommandDefInner(item, `commands[${index}]`, issues);
      if (!command) return;
      if (names.has(command.name)) {
        issues.push({
          path: `commands[${index}].name`,
          message: `Duplicate command name "${command.name}"`,
        });
        return;
      }
      names.add(command.name);
      commands.push(command);
    });
  }
  const tabsRaw = asRecord(rec.sidePanel ?? rec.side_panel)?.tabs;
  const tabs: { id: string; label: string }[] = [];
  const tabIds = new Set<string>();
  if (tabsRaw != null && !Array.isArray(tabsRaw)) {
    issues.push({ path: "sidePanel.tabs", message: "sidePanel.tabs must be an array" });
  }
  if (Array.isArray(tabsRaw)) {
    tabsRaw.forEach((item, index) => {
      const tab = asRecord(item);
      const id = text(tab?.id);
      const label = text(tab?.label) || id;
      if (!id) {
        issues.push({ path: `sidePanel.tabs[${index}].id`, message: "Tab id is required" });
        return;
      }
      if (tabIds.has(id)) {
        issues.push({ path: `sidePanel.tabs[${index}].id`, message: `Duplicate tab id "${id}"` });
        return;
      }
      tabIds.add(id);
      tabs.push({ id, label });
    });
  }
  const version = optionalNumber(rec.version);
  if (issues.length) {
    if (options?.strict !== false) throw new CommandConfigError(issues);
    return null;
  }
  if (!commands.length) return emptyConfigFrom(rec);
  return {
    version: version != null ? Math.max(1, Math.floor(version)) : 1,
    sidePanel: tabs.length ? { tabs } : undefined,
    commands,
  };
}

function emptyConfigFrom(_rec: Record<string, unknown>): null {
  return null;
}

export function serializeProblemCommandsConfig(
  raw: ProblemCommandsConfig | null | undefined,
): Record<string, unknown> | null {
  const config = parseProblemCommandsConfig(raw, { strict: false });
  if (!config) return null;
  return JSON.parse(JSON.stringify(config)) as Record<string, unknown>;
}

export function nextProblemCommands(
  current: unknown,
  incoming: unknown,
): ProblemCommandsConfig | null {
  if (incoming === undefined) return parseProblemCommandsConfig(current, { strict: false });
  if (incoming === null) return null;
  return parseProblemCommandsConfig(incoming, { strict: true });
}

export function commandsVisibleToLearner(config: ProblemCommandsConfig | null): CommandDef[] {
  if (!config) return [];
  return config.commands.filter((command) => {
    const who = command.visibleTo;
    if (!who || who.length === 0) return true;
    return who.includes("learner") || who.includes("team");
  });
}

export function findCommandDef(
  config: ProblemCommandsConfig | null,
  name: string,
): CommandDef | null {
  const key = text(name);
  if (!config || !key) return null;
  return config.commands.find((command) => command.name === key) ?? null;
}

export function parseCommandInvokeRequest(raw: unknown): CommandInvokeRequest | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const command = text(rec.command);
  const invocation_id = text(rec.invocation_id ?? rec.invocationId);
  const board_id = text(rec.board_id ?? rec.boardId);
  const actorRec = asRecord(rec.actor);
  const actorId = text(actorRec?.id ?? rec.actor_id ?? rec.actorId);
  if (!command || !invocation_id || !board_id || !actorId) return null;
  const inputs = asRecord(rec.inputs) ?? {};
  return {
    command,
    invocation_id,
    board_id,
    actor: { id: actorId, label: optionalText(actorRec?.label) },
    inputs,
    client_time: optionalText(rec.client_time ?? rec.clientTime),
  };
}

export type InputIssue = { field: string; message: string };

export function validateCommandInputs(
  fields: readonly FieldSpec[],
  inputs: Record<string, unknown>,
): { ok: true; values: Record<string, unknown> } | { ok: false; issues: InputIssue[] } {
  const issues: InputIssue[] = [];
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    const result = validateFieldValue(field, inputs[field.id]);
    if (!result.ok) issues.push({ field: field.id, message: result.message });
    else values[field.id] = result.value;
  }
  if (issues.length) return { ok: false, issues };
  return { ok: true, values };
}

function validateFieldValue(
  field: FieldSpec,
  raw: unknown,
): { ok: true; value: unknown } | { ok: false; message: string } {
  if (field.type === "toggle") {
    if (raw == null) return { ok: true, value: field.default === true };
    if (typeof raw !== "boolean") return { ok: false, message: `${field.label} must be on or off` };
    return { ok: true, value: raw };
  }
  const missing = raw == null || raw === "";
  if (missing) {
    if (field.type === "rows") {
      if (field.required) return { ok: false, message: `${field.label} needs at least one row` };
      return { ok: true, value: [] };
    }
    if ("required" in field && field.required) {
      return { ok: false, message: `${field.label} is required` };
    }
    return { ok: true, value: field.type === "number" ? null : field.type === "choice" && field.multiple ? [] : "" };
  }
  if (field.type === "number") {
    const n = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(n)) return { ok: false, message: `${field.label} must be a number` };
    if (field.min != null && n < field.min) {
      return { ok: false, message: `${field.label} must be at least ${field.min}${field.unit ? ` ${field.unit}` : ""}` };
    }
    if (field.max != null && n > field.max) {
      return { ok: false, message: `${field.label} must be at most ${field.max}${field.unit ? ` ${field.unit}` : ""}` };
    }
    return { ok: true, value: n };
  }
  if (field.type === "text") {
    if (typeof raw !== "string") return { ok: false, message: `${field.label} must be text` };
    if (field.maxLength != null && raw.length > field.maxLength) {
      return { ok: false, message: `${field.label} is too long` };
    }
    return { ok: true, value: raw };
  }
  if (field.type === "choice") {
    const allowed = new Set(field.options.map((option) => option.id));
    if (field.multiple) {
      const list = Array.isArray(raw) ? raw.map((item) => String(item)) : [String(raw)];
      if (field.required && list.length === 0) {
        return { ok: false, message: `${field.label} is required` };
      }
      if (list.some((id) => !allowed.has(id))) {
        return { ok: false, message: `${field.label} has an unknown option` };
      }
      return { ok: true, value: list };
    }
    const id = String(raw);
    if (!allowed.has(id)) return { ok: false, message: `${field.label} has an unknown option` };
    return { ok: true, value: id };
  }
  if (!Array.isArray(raw)) return { ok: false, message: `${field.label} must be a list of rows` };
  if (field.maxRows != null && raw.length > field.maxRows) {
    return { ok: false, message: `${field.label} has too many rows` };
  }
  if (field.required && raw.length === 0) {
    return { ok: false, message: `${field.label} needs at least one row` };
  }
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const row = asRecord(raw[i]) ?? {};
    const validated = validateCommandInputs(field.columns, row);
    if (!validated.ok) {
      return { ok: false, message: `${field.label} row ${i + 1}: ${validated.issues[0]?.message}` };
    }
    rows.push(validated.values);
  }
  return { ok: true, value: rows };
}

export function parseCommandTraceStore(raw: unknown): CommandTraceStore {
  const rec = asRecord(raw);
  const recordsRaw = Array.isArray(rec?.records) ? rec.records : [];
  const records = recordsRaw
    .map(parseCommandTraceRecord)
    .filter((item): item is CommandTraceRecord => Boolean(item));
  const last = optionalNumber(rec?.last_seq ?? rec?.lastSeq);
  const maxSeq = records.reduce((max, item) => Math.max(max, item.seq), 0);
  return {
    last_seq: Math.max(maxSeq, last != null ? Math.floor(last) : 0),
    records,
  };
}

export function parseCommandTraceRecord(raw: unknown): CommandTraceRecord | null {
  const rec = asRecord(raw);
  if (!rec) return null;
  const command = text(rec.command);
  const seq = optionalNumber(rec.seq);
  const status = text(rec.status) as CommandInvokeStatus;
  if (!command || seq == null || !COMMAND_INVOKE_STATUSES.includes(status)) return null;
  const actor = asRecord(rec.actor);
  const actorId = text(actor?.id ?? rec.participant_id);
  if (!actorId) return null;
  return {
    kind: COMMAND_TRACE_KIND,
    seq: Math.floor(seq),
    trace_id: text(rec.trace_id) || `cmd-${seq}`,
    participant_id: text(rec.participant_id) || actorId,
    actor: { id: actorId, label: optionalText(actor?.label) },
    command,
    command_version: Math.max(1, Math.floor(optionalNumber(rec.command_version) ?? 1)),
    inputs: asRecord(rec.inputs) ?? {},
    output: rec.output ?? null,
    status,
    server_time: text(rec.server_time) || new Date().toISOString(),
    client_time: optionalText(rec.client_time),
    duration_ms: Math.max(0, Math.floor(optionalNumber(rec.duration_ms) ?? 0)),
  };
}

export function labeledCommandInputs(
  command: CommandDef,
  inputs: Record<string, unknown>,
): { id: string; label: string; unit?: string; value: unknown }[] {
  return command.inputs.map((field) => ({
    id: field.id,
    label: field.label,
    unit: field.type === "number" ? field.unit : undefined,
    value: inputs[field.id],
  }));
}
