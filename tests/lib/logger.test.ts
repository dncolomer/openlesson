import { describe, expect, it, vi } from "vitest";
import {
  getCurrentRequestId,
  logger,
  runWithRequestLogContext,
  sanitizeLogFields,
} from "@/lib/observability/logger";

describe("structured JSON logger", () => {
  it("propagates requestId through AsyncLocalStorage and emits structured JSON", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});
    try {
      runWithRequestLogContext({ requestId: "req-123", route: "/api/test" }, () => {
        expect(getCurrentRequestId()).toBe("req-123");
        logger.info("verify.claim", { sessionId: "s-1", apiKey: "sk_secret_123" });
      });
      expect(spy).toHaveBeenCalledTimes(1);
      const parsed = JSON.parse(String(spy.mock.calls[0]?.[0])) as Record<string, unknown>;
      expect(parsed.requestId).toBe("req-123");
      expect(parsed.route).toBe("/api/test");
      expect(parsed.msg).toBe("verify.claim");
      expect(parsed.sessionId).toBe("s-1");
      expect(parsed.apiKey).toBe("[REDACTED]");
    } finally {
      spy.mockRestore();
    }
  });

  it("redacts sensitive field names and serializes Error instances", () => {
    const out = sanitizeLogFields({
      authorization: "Bearer abc",
      privateToken: "tok",
      err: new Error("boom"),
      ok: true,
    });
    expect(out.authorization).toBe("[REDACTED]");
    expect(out.privateToken).toBe("[REDACTED]");
    expect(out.err).toEqual({ name: "Error", message: "boom" });
    expect(out.ok).toBe(true);
  });
});
