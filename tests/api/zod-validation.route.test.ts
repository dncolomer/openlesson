import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { parseJsonBody, parseQueryParams, withApiHandler } from "@/lib/api/parse-body";
import {
  canvasPowBodySchema,
  speechPowBodySchema,
  spokenLocaleSchema,
  claimPublicFlowBodySchema,
} from "@/lib/schemas/verify-session";
import { createRegionBodySchema } from "@/lib/schemas/regions";
import { createApiKeyBodySchema } from "@/lib/schemas/api-keys";
import { z } from "zod";
import { NextResponse } from "next/server";

describe("shared Zod edge validation & withApiHandler", () => {
  it("rejects malformed JSON and missing required fields with 400 envelope", async () => {
    const badJson = new NextRequest("http://localhost/api/test", {
      method: "POST",
      body: "{bad",
      headers: { "content-type": "application/json" },
    });
    const res1 = await parseJsonBody(badJson, canvasPowBodySchema);
    expect(res1.ok).toBe(false);
    if (!res1.ok) expect(res1.response.status).toBe(400);

    const missingPayload = new NextRequest("http://localhost/api/test", {
      method: "POST",
      body: JSON.stringify({ tapSessionId: "s-1" }),
      headers: { "content-type": "application/json" },
    });
    const res2 = await parseJsonBody(missingPayload, canvasPowBodySchema);
    expect(res2.ok).toBe(false);
    if (!res2.ok) expect((await res2.response.json()).error.message).toBe("payload is required");
  });

  it("validates speech, claim, region, and API key schemas", () => {
    expect(speechPowBodySchema.safeParse({ tapSessionId: "s-1", event: "start" }).success).toBe(true);
    expect(
      speechPowBodySchema.safeParse({
        tapSessionId: "s-1",
        event: "start",
        language: "pt-PT",
      }).success,
    ).toBe(true);
    expect(
      speechPowBodySchema.safeParse({
        tapSessionId: "s-1",
        event: "stop",
        language: "pt-BR",
      }).success,
    ).toBe(true);
    expect(spokenLocaleSchema.safeParse("pt-PT").success).toBe(true);
    expect(spokenLocaleSchema.safeParse("pt-BR").success).toBe(true);
    expect(spokenLocaleSchema.safeParse("pt").success).toBe(false);
    expect(speechPowBodySchema.safeParse({ tapSessionId: "s-1", event: "bad" }).success).toBe(false);
    expect(claimPublicFlowBodySchema.safeParse({ identity: "  " }).success).toBe(false);
    expect(createRegionBodySchema.safeParse({ name: "My Region" }).success).toBe(true);
    expect(createApiKeyBodySchema.safeParse({ expires_in_days: 400 }).success).toBe(false);
  });

  it("parses query params and propagates x-request-id in withApiHandler", async () => {
    const req = new NextRequest("http://localhost/api/test?limit=25", {
      headers: { "x-request-id": "req-abc" },
    });
    const q = parseQueryParams(req, z.object({ limit: z.coerce.number().int().min(1) }));
    expect(q.ok).toBe(true);
    if (q.ok) expect(q.data.limit).toBe(25);

    const wrapped = withApiHandler("/api/test", async () => NextResponse.json({ ok: true }));
    const res = await wrapped(req, {});
    expect(res.headers.get("x-request-id")).toBe("req-abc");
  });
});
