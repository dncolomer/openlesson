import { jsonError } from "@/lib/api-error-envelope";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { hashPrivateToken } from "@/lib/verify-session/verify-session-brief";
import {
  commandsVisibleToLearner,
  findCommandDef,
  parseCommandInvokeRequest,
  parseProblemCommandsConfig,
  validateCommandInputs,
} from "@/lib/extended-commands/parse";
import { sameOriginFetchSiteAllowed } from "@/lib/extended-commands/csrf";
import { runCommandHandler } from "@/lib/extended-commands/handlers";
import {
  appendCommandTrace,
  commandLimitsReached,
  loadSessionCommandTrace,
} from "@/lib/extended-commands/trace";
import type { CommandInvokeResponse, ProblemCommandsConfig } from "@/lib/extended-commands/types";
import { NextResponse } from "next/server";

export type InvokeSession = {
  id: string;
  identity: string;
  verifyFlowId: string | null;
  privateToken: string | null;
};

const MEMORY_SESSIONS = "__openlessonCommandInvokeSessions";

type MemorySessions = Map<string, InvokeSession>;

function memorySessions(): MemorySessions {
  const scope = globalThis as typeof globalThis & { [MEMORY_SESSIONS]?: MemorySessions };
  if (!scope[MEMORY_SESSIONS]) scope[MEMORY_SESSIONS] = new Map();
  return scope[MEMORY_SESSIONS];
}

export function rememberInvokeSession(session: InvokeSession): void {
  memorySessions().set(session.id, session);
  if (session.privateToken) memorySessions().set(`tok:${session.privateToken}`, session);
}

export function resetInvokeSessions(): void {
  memorySessions().clear();
}

export function forgetInvokeSessionsForIdentity(identity: string): void {
  const target = String(identity || "").trim();
  if (!target) return;
  const store = memorySessions();
  for (const [key, session] of [...store.entries()]) {
    if (session.identity === target) store.delete(key);
  }
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function resolveInvokeSession(input: {
  sessionId?: unknown;
  privateToken?: unknown;
}): Promise<InvokeSession | null> {
  const sessionId = text(input.sessionId);
  const privateToken = text(input.privateToken);
  if (sessionId) {
    const mem = memorySessions().get(sessionId);
    if (mem) return mem;
  }
  if (privateToken) {
    const mem = memorySessions().get(`tok:${privateToken}`);
    if (mem) return mem;
  }
  if (!isSupabaseAdminConfigured()) return sessionId ? memorySessions().get(sessionId) ?? null : null;
  const supabase = createAdminClient();
  if (privateToken) {
    const { data } = await supabase
      .from("sessions")
      .select("id, identity, verify_flow_id")
      .eq("kind", "verify")
      .eq("private_token_hash", hashPrivateToken(privateToken))
      .maybeSingle();
    if (data) {
      return {
        id: String(data.id),
        identity: text(data.identity) || "learner",
        verifyFlowId: text(data.verify_flow_id) || null,
        privateToken,
      };
    }
  }
  if (sessionId) {
    const { data } = await supabase
      .from("sessions")
      .select("id, identity, verify_flow_id")
      .eq("id", sessionId)
      .eq("kind", "verify")
      .maybeSingle();
    if (data) {
      return {
        id: String(data.id),
        identity: text(data.identity) || "learner",
        verifyFlowId: text(data.verify_flow_id) || null,
        privateToken: privateToken || null,
      };
    }
  }
  return null;
}

export async function loadProtocolCommands(flowId: string | null): Promise<ProblemCommandsConfig | null> {
  const id = text(flowId);
  if (!id) return null;
  const { getVerificationFlowById } = await import(
    "@/lib/protocols/verification-flow-repository"
  );
  const flow = await getVerificationFlowById(id);
  return parseProblemCommandsConfig(flow?.commands, { strict: false });
}

export async function invokeExtendedCommand(input: {
  request: { headers: { get(name: string): string | null } };
  body: unknown;
  preview?: boolean;
}): Promise<{ response: CommandInvokeResponse; httpStatus: number } | { error: NextResponse }> {
  if (!sameOriginFetchSiteAllowed(input.request)) {
    return { error: jsonError(403, "Cross-site command invokes are refused") };
  }
  const parsed = parseCommandInvokeRequest(input.body);
  if (!parsed) {
    return { error: jsonError(400, "command, invocation_id, board_id, and actor.id are required") };
  }
  const body = (input.body && typeof input.body === "object" ? input.body : {}) as Record<
    string,
    unknown
  >;
  const preview = input.preview === true || body.preview === true || body.store === false;
  const session = preview
    ? null
    : await resolveInvokeSession({
        sessionId: body.session_id ?? body.sessionId,
        privateToken: body.private_token ?? body.privateToken,
      });
  if (!preview && !session) {
    return { error: jsonError(401, "Session is required to run a command") };
  }

  const configRaw = body.commands_config ?? body.commandsConfig;
  const protocolCommands = preview
    ? parseProblemCommandsConfig(configRaw, { strict: false })
    : await loadProtocolCommands(session?.verifyFlowId ?? null);
  const commands = commandsVisibleToLearner(protocolCommands);
  const def = findCommandDef({ version: 1, commands }, parsed.command);
  if (!def) {
    return { error: jsonError(404, "Unknown command") };
  }

  const started = Date.now();
  const existing = session ? await loadSessionCommandTrace(session.id) : { store: { last_seq: 0, records: [] }, metadata: {}, powCount: 0 };
  const replay = existing.store.records.find((row) => row.trace_id === parsed.invocation_id);
  if (replay) {
    return {
      httpStatus: 200,
      response: {
        invocation_id: parsed.invocation_id,
        status: replay.status,
        output: replay.output,
        trace_seq: replay.seq,
      },
    };
  }

  const limited = commandLimitsReached(existing.store.records, def.name, def.limits);
  let status = limited ?? ("ok" as const);
  let output: unknown = null;
  let fieldErrors: Record<string, string> | undefined;
  let values: Record<string, unknown> = parsed.inputs;

  if (!limited) {
    const validated = validateCommandInputs(def.inputs, parsed.inputs);
    if (!validated.ok) {
      status = "invalid_input";
      output = { issues: validated.issues };
      fieldErrors = Object.fromEntries(validated.issues.map((issue) => [issue.field, issue.message]));
    } else {
      values = validated.values;
      const handled = await runCommandHandler({
        invocationId: parsed.invocation_id,
        boardId: parsed.board_id,
        sessionId: session?.id ?? null,
        privateToken: session?.privateToken ?? null,
        actor: parsed.actor,
        command: def,
        inputs: values,
        preview,
      });
      status = handled.status;
      output = handled.output;
    }
  } else {
    output = { error: "This command cannot be run again yet." };
  }

  const record = await appendCommandTrace({
    sessionId: preview ? null : session?.id ?? null,
    preview,
    participantId: session?.identity || parsed.actor.id,
    actor: parsed.actor,
    command: def.name,
    commandVersion: protocolCommands?.version ?? 1,
    inputs: values,
    output,
    status,
    clientTime: parsed.client_time,
    durationMs: Date.now() - started,
    invocationId: parsed.invocation_id,
    powCount: existing.powCount,
  });

  return {
    httpStatus: status === "ok" ? 200 : status === "invalid_input" || status === "limit_reached" ? 200 : 200,
    response: {
      invocation_id: parsed.invocation_id,
      status,
      output,
      trace_seq: record.seq,
      fieldErrors,
    },
  };
}
