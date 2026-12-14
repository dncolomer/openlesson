import { normalizeWebhookUrl } from "@/lib/pow-api/tap-link-config";
import type { CommandDef, CommandInvokeStatus } from "@/lib/extended-commands/types";

export type HandlerContext = {
  invocationId: string;
  boardId: string;
  sessionId: string | null;
  privateToken: string | null;
  actor: { id: string; label?: string };
  command: CommandDef;
  inputs: Record<string, unknown>;
  preview?: boolean;
};

export type HandlerResult = {
  status: CommandInvokeStatus;
  output: unknown;
};

export type BuiltinHandler = (ctx: HandlerContext) => Promise<HandlerResult> | HandlerResult;

const builtins = new Map<string, BuiltinHandler>();

export function registerBuiltinCommandHandler(id: string, handler: BuiltinHandler): void {
  const key = String(id || "").trim();
  if (!key) return;
  builtins.set(key, handler);
}

export function unregisterBuiltinCommandHandler(id: string): void {
  builtins.delete(String(id || "").trim());
}

function receiptOutput(ctx: HandlerContext, extra?: Record<string, unknown>) {
  return {
    recorded: true,
    command: ctx.command.name,
    invocation_id: ctx.invocationId,
    received_at: new Date().toISOString(),
    ...extra,
  };
}

export async function runCommandHandler(ctx: HandlerContext): Promise<HandlerResult> {
  const handler = ctx.command.handler ?? { kind: "record" as const };
  if (handler.kind === "record") {
    return { status: "ok", output: receiptOutput(ctx) };
  }
  if (handler.kind === "builtin") {
    const builtin = builtins.get(handler.id);
    if (!builtin) {
      return {
        status: "handler_error",
        output: { error: `Unknown builtin "${handler.id}"` },
      };
    }
    try {
      return await builtin(ctx);
    } catch (error) {
      return {
        status: "handler_error",
        output: { error: error instanceof Error ? error.message : "Builtin handler failed" },
      };
    }
  }
  const url = normalizeWebhookUrl(handler.url);
  if (!url) {
    return { status: "handler_error", output: { error: "HTTP handler URL is not allowed" } };
  }
  try {
    const headers: Record<string, string> = {
      "content-type": "application/json",
      accept: "application/json, text/plain;q=0.8",
    };
    if (handler.auth === "session" && ctx.privateToken) {
      headers.authorization = `Bearer ${ctx.privateToken}`;
    }
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        command: ctx.command.name,
        invocation_id: ctx.invocationId,
        board_id: ctx.boardId,
        actor: ctx.actor,
        inputs: ctx.inputs,
      }),
    });
    const text = await response.text();
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = { text };
    }
    if (!response.ok) {
      return {
        status: "handler_error",
        output: { status: response.status, body: parsed },
      };
    }
    return { status: "ok", output: parsed };
  } catch (error) {
    return {
      status: "handler_error",
      output: { error: error instanceof Error ? error.message : "HTTP handler failed" },
    };
  }
}
