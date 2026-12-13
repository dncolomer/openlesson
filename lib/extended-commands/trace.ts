import { randomUUID } from "node:crypto";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";
import {
  parseCommandTraceRecord,
  parseCommandTraceStore,
} from "@/lib/extended-commands/parse";
import {
  COMMAND_TRACE_KIND,
  type CommandInvokeStatus,
  type CommandTraceRecord,
  type CommandTraceStore,
} from "@/lib/extended-commands/types";

const TRACE_GLOBAL = "__openlessonCommandTraceStore";

type MemoryTrace = {
  bySession: Map<string, CommandTraceStore>;
};

function memory(): MemoryTrace {
  const scope = globalThis as typeof globalThis & { [TRACE_GLOBAL]?: MemoryTrace };
  if (!scope[TRACE_GLOBAL]) {
    scope[TRACE_GLOBAL] = { bySession: new Map() };
  }
  return scope[TRACE_GLOBAL];
}

export function resetCommandTraceStore(): void {
  memory().bySession.clear();
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function commandTraceFromMetadata(metadata: unknown): CommandTraceStore {
  const rec = asRecord(metadata);
  return parseCommandTraceStore(rec.command_trace ?? rec.commandTrace);
}

export function withCommandTraceMetadata(
  metadata: unknown,
  store: CommandTraceStore,
): Record<string, unknown> {
  return {
    ...asRecord(metadata),
    command_trace: {
      last_seq: store.last_seq,
      records: store.records,
    },
  };
}

export async function loadSessionCommandTrace(sessionId: string): Promise<{
  store: CommandTraceStore;
  metadata: Record<string, unknown>;
  powCount: number;
}> {
  const id = String(sessionId || "").trim();
  const mem = memory().bySession.get(id);
  if (!isSupabaseAdminConfigured()) {
    return { store: mem ?? { last_seq: 0, records: [] }, metadata: {}, powCount: 0 };
  }
  const supabase = createAdminClient();
  const { data: session } = await supabase
    .from("sessions")
    .select("id, metadata")
    .eq("id", id)
    .maybeSingle();
  const metadata = asRecord(session?.metadata);
  let store = commandTraceFromMetadata(metadata);
  if (!store.records.length && mem) store = mem;
  const { count } = await supabase
    .from("proof_of_work")
    .select("id", { count: "exact", head: true })
    .eq("session_id", id);
  return { store, metadata, powCount: typeof count === "number" ? count : 0 };
}

export async function appendCommandTrace(input: {
  sessionId: string | null;
  preview?: boolean;
  participantId: string;
  actor: { id: string; label?: string };
  command: string;
  commandVersion: number;
  inputs: Record<string, unknown>;
  output: unknown;
  status: CommandInvokeStatus;
  clientTime?: string;
  durationMs: number;
  invocationId: string;
  powCount?: number;
}): Promise<CommandTraceRecord> {
  const preview = input.preview === true || !input.sessionId;
  const existing = input.sessionId
    ? await loadSessionCommandTrace(input.sessionId)
    : { store: { last_seq: 0, records: [] }, metadata: {}, powCount: 0 };
  const duplicate = existing.store.records.find(
    (row) => row.trace_id === input.invocationId,
  );
  if (duplicate) return duplicate;

  const seq =
    Math.max(existing.store.last_seq, input.powCount ?? existing.powCount, 0) + 1;
  const record: CommandTraceRecord = {
    kind: COMMAND_TRACE_KIND,
    seq,
    trace_id: input.invocationId || randomUUID(),
    participant_id: input.participantId,
    actor: input.actor,
    command: input.command,
    command_version: Math.max(1, input.commandVersion),
    inputs: input.inputs,
    output: input.output,
    status: input.status,
    server_time: new Date().toISOString(),
    client_time: input.clientTime,
    duration_ms: Math.max(0, Math.floor(input.durationMs)),
  };

  const next: CommandTraceStore = {
    last_seq: seq,
    records: [...existing.store.records, record],
  };

  if (preview) return record;

  const sessionId = String(input.sessionId);
  memory().bySession.set(sessionId, next);

  if (isSupabaseAdminConfigured()) {
    const supabase = createAdminClient();
    const metadata = withCommandTraceMetadata(existing.metadata, next) as unknown as Json;
    await supabase.from("sessions").update({ metadata }).eq("id", sessionId);
  }
  return record;
}

export function listCommandTracesForSessions(
  sessions: readonly { id?: string; identity?: string | null; metadata?: unknown }[],
): CommandTraceRecord[] {
  const out: CommandTraceRecord[] = [];
  for (const session of sessions) {
    const fromMeta = commandTraceFromMetadata(session.metadata).records;
    const fromMem = session.id ? memory().bySession.get(session.id)?.records ?? [] : [];
    const merged = new Map<string, CommandTraceRecord>();
    for (const row of [...fromMeta, ...fromMem]) {
      const parsed = parseCommandTraceRecord(row);
      if (parsed) merged.set(parsed.trace_id, parsed);
    }
    out.push(...merged.values());
  }
  out.sort((a, b) => a.seq - b.seq || a.server_time.localeCompare(b.server_time));
  return out;
}

export function commandLimitsReached(
  records: readonly CommandTraceRecord[],
  commandName: string,
  limits: { maxInvocations?: number; cooldownS?: number } | undefined,
  nowMs = Date.now(),
): CommandInvokeStatus | null {
  if (!limits) return null;
  const mine = records.filter((row) => row.command === commandName);
  if (limits.maxInvocations != null && mine.length >= limits.maxInvocations) {
    return "limit_reached";
  }
  if (limits.cooldownS != null && limits.cooldownS > 0 && mine.length) {
    const last = mine[mine.length - 1]!;
    const lastMs = Date.parse(last.server_time);
    if (Number.isFinite(lastMs) && nowMs - lastMs < limits.cooldownS * 1000) {
      return "limit_reached";
    }
  }
  return null;
}
