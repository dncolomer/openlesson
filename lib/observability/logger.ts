import { AsyncLocalStorage } from "node:async_hooks";

export type LogLevel = "debug" | "info" | "warn" | "error";

export type RequestLogContext = {
  requestId?: string;
  route?: string;
  userId?: string | null;
  organizationId?: string | null;
};

const requestLogStorage = new AsyncLocalStorage<RequestLogContext>();

const REDACTED_KEY_RE = /api[-_]?key|token|secret|password|authorization|cookie|ciphertext/i;

export function runWithRequestLogContext<T>(ctx: RequestLogContext, fn: () => T): T {
  const parent = requestLogStorage.getStore() ?? {};
  return requestLogStorage.run({ ...parent, ...ctx }, fn);
}

export function getRequestLogContext(): RequestLogContext {
  return requestLogStorage.getStore() ?? {};
}

export function getCurrentRequestId(): string | undefined {
  return requestLogStorage.getStore()?.requestId;
}

export function sanitizeLogFields(
  fields: Record<string, unknown> | undefined,
): Record<string, unknown> {
  if (!fields) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    if (REDACTED_KEY_RE.test(key)) {
      out[key] = "[REDACTED]";
    } else if (value instanceof Error) {
      out[key] = { name: value.name, message: value.message };
    } else {
      out[key] = value;
    }
  }
  return out;
}

function emit(level: LogLevel, msg: string, fields?: Record<string, unknown>): void {
  const ctx = getRequestLogContext();
  const entry: Record<string, unknown> = {
    ts: new Date().toISOString(),
    level,
    msg,
    ...(ctx.requestId ? { requestId: ctx.requestId } : {}),
    ...(ctx.route ? { route: ctx.route } : {}),
    ...(ctx.userId ? { userId: ctx.userId } : {}),
    ...(ctx.organizationId ? { organizationId: ctx.organizationId } : {}),
    ...sanitizeLogFields(fields),
  };

  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const logger = {
  debug: (msg: string, fields?: Record<string, unknown>) => emit("debug", msg, fields),
  info: (msg: string, fields?: Record<string, unknown>) => emit("info", msg, fields),
  warn: (msg: string, fields?: Record<string, unknown>) => emit("warn", msg, fields),
  error: (msg: string, fields?: Record<string, unknown>) => emit("error", msg, fields),
};
