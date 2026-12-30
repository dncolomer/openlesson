import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockAuthorize } = vi.hoisted(() => ({
  mockAuthorize: vi.fn(),
}));

vi.mock("@/lib/embeddings/org-keys", () => ({
  authorizeEmbeddingsApiKey: mockAuthorize,
}));

import { POST } from "@/app/api/internal/embeddings/authorize/route";

function request(init: { secret?: string; body?: unknown }) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.secret) headers.authorization = `Bearer ${init.secret}`;
  return new NextRequest("http://localhost/api/internal/embeddings/authorize", {
    method: "POST",
    headers,
    body: JSON.stringify(init.body ?? { api_key: "emb_test" }),
  });
}

describe("/api/internal/embeddings/authorize", () => {
  const prev = process.env.EMBEDDINGS_INTERNAL_SECRET;

  beforeEach(() => {
    mockAuthorize.mockReset();
    process.env.EMBEDDINGS_INTERNAL_SECRET = "embeddings-internal-secret-123";
  });

  afterEach(() => {
    if (prev === undefined) delete process.env.EMBEDDINGS_INTERNAL_SECRET;
    else process.env.EMBEDDINGS_INTERNAL_SECRET = prev;
  });

  it("rejects requests without the internal secret", async () => {
    const res = await POST(request({ body: { api_key: "emb_test" } }));
    expect(res.status).toBe(401);
    expect(mockAuthorize).not.toHaveBeenCalled();
  });

  it("returns 503 when the internal secret is not configured", async () => {
    delete process.env.EMBEDDINGS_INTERNAL_SECRET;
    const res = await POST(
      request({ secret: "embeddings-internal-secret-123", body: { api_key: "emb_test" } }),
    );
    expect(res.status).toBe(503);
    expect(mockAuthorize).not.toHaveBeenCalled();
  });

  it("authorizes an org emb_ key", async () => {
    mockAuthorize.mockResolvedValue({
      ok: true,
      organization_id: "org-1",
      remaining: 99,
      limit: 100,
    });
    const res = await POST(
      request({ secret: "embeddings-internal-secret-123", body: { api_key: "emb_live" } }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      organization_id: "org-1",
      remaining: 99,
      limit: 100,
      deprecated: true,
    });
    expect(res.headers.get("Deprecation")).toBe("true");
    expect(mockAuthorize).toHaveBeenCalledWith({ apiKey: "emb_live" });
  });

  it("returns 401 for a garbage key and 429 when the cap is exceeded", async () => {
    mockAuthorize.mockResolvedValueOnce({
      ok: false,
      status: 401,
      code: "unauthorized",
      message: "Invalid embeddings API key",
    });
    const denied = await POST(
      request({ secret: "embeddings-internal-secret-123", body: { api_key: "nope" } }),
    );
    expect(denied.status).toBe(401);

    mockAuthorize.mockResolvedValueOnce({
      ok: false,
      status: 429,
      code: "usage_limit_reached",
      message: "Embeddings monthly usage cap exceeded",
    });
    const capped = await POST(
      request({ secret: "embeddings-internal-secret-123", body: { api_key: "emb_live" } }),
    );
    expect(capped.status).toBe(429);
    const body = await capped.json();
    expect(body.error.code).toBe("usage_limit_reached");
  });

  it("authorizes the platform break-glass key", async () => {
    mockAuthorize.mockResolvedValue({
      ok: true,
      organization_id: null,
      remaining: null,
      limit: null,
      platform: true,
    });
    const res = await POST(
      request({
        secret: "embeddings-internal-secret-123",
        body: { api_key: "sk-test-flowcfg" },
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, platform: true });
  });
});
