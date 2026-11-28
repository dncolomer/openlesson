import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/api-error-envelope";
import { logger, runWithRequestLogContext } from "@/lib/observability/logger";

export type ParsedBody<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

export const jsonObjectSchema = z.record(z.string(), z.unknown());

/**
 * Parse and validate a JSON request body against a Zod schema, returning a
 * standardized `jsonError(400, ...)` envelope on invalid JSON or schema failure.
 */
export async function parseJsonBody<T extends z.ZodTypeAny>(
  request: NextRequest,
  schema: T,
  options?: { invalidJsonMessage?: string; fallbackMessage?: string; allowEmpty?: boolean },
): Promise<ParsedBody<z.infer<T>>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    if (options?.allowEmpty) {
      raw = {};
    } else {
      return {
        ok: false,
        response: jsonError(400, options?.invalidJsonMessage ?? "Invalid JSON body"),
      };
    }
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const message =
      firstIssue?.message || options?.fallbackMessage || "Invalid request body";
    return {
      ok: false,
      response: jsonError(400, message),
    };
  }

  return { ok: true, data: parsed.data };
}

/** Parse and validate URL query parameters against a Zod schema. */
export function parseQueryParams<T extends z.ZodTypeAny>(
  request: NextRequest,
  schema: T,
  fallbackMessage = "Invalid query parameters",
): ParsedBody<z.infer<T>> {
  const entries = Object.fromEntries(new URL(request.url).searchParams.entries());
  const parsed = schema.safeParse(entries);
  if (!parsed.success) {
    return {
      ok: false,
      response: jsonError(400, parsed.error.issues[0]?.message || fallbackMessage),
    };
  }
  return { ok: true, data: parsed.data };
}

/**
 * Wrap a Next.js App Router handler with AsyncLocalStorage request log context
 * (`x-request-id` + route path) and standardized unhandled error logging.
 */
export function withApiHandler<C = unknown>(
  route: string,
  handler: (req: NextRequest, context: C) => Promise<NextResponse>,
): (req: NextRequest, context: C) => Promise<NextResponse> {
  return async (req: NextRequest, context: C) => {
    const requestId = req.headers.get("x-request-id")?.trim() || crypto.randomUUID();
    return runWithRequestLogContext({ requestId, route }, async () => {
      try {
        const res = await handler(req, context);
        if (!res.headers.has("x-request-id")) {
          res.headers.set("x-request-id", requestId);
        }
        return res;
      } catch (error) {
        logger.error("api.unhandled_error", { route, error });
        const res = jsonError(500, error instanceof Error ? error.message : "Internal server error");
        res.headers.set("x-request-id", requestId);
        return res;
      }
    });
  };
}
