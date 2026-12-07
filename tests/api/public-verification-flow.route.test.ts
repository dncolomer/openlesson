import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
    getAll: () => [],
  })),
}));

vi.mock("@/lib/organization/protocol-settings-store", () => ({
  resolveSidebarStyleForProtocol: vi.fn(async () => null),
}));

vi.mock("@/lib/supabase/admin", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabase/admin")>();
  return {
    ...actual,
    createAdminClient: vi.fn(() => ({}) as never),
  };
});

import { GET, POST } from "@/app/api/verification-flow/public/[token]/route";
import { POST as POST_RESULTS } from "@/app/api/verification-flow/public/[token]/results/route";
import { runVerificationCommand } from "@/lib/protocols/verification-flow-repository";

describe("public verification flow routes (/api/verification-flow/public/[token])", () => {
  it("serves public metadata, mints sessionId+privateToken on claim, and persists results embedding", async () => {
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-pub-route",
      topic: "Explain eigenvectors geometrically.",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const token = created.flow.publicToken;

    const getRes = await GET(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}`),
      { params: Promise.resolve({ token }) },
    );
    expect(getRes.status).toBe(200);
    const meta = await getRes.json();
    expect(meta.topic).toContain("eigenvectors");

    const blankClaim = await POST(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identity: "   " }),
      }),
      { params: Promise.resolve({ token }) },
    );
    expect(blankClaim.status).toBe(400);

    const claimRes = await POST(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identity: "candidate@example.com" }),
      }),
      { params: Promise.resolve({ token }) },
    );
    expect(claimRes.status).toBe(200);
    const claimed = await claimRes.json();
    expect(claimed.identity).toBe("candidate@example.com");
    expect(claimed.sessionId).toBeTruthy();
    expect(claimed.privateToken).toBeTruthy();

    const badSource = await POST_RESULTS(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}/results`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identity: "candidate@example.com", source: "invalid" }),
      }),
      { params: Promise.resolve({ token }) },
    );
    expect(badSource.status).toBe(400);

    const okResult = await POST_RESULTS(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}/results`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          identity: "candidate@example.com",
          runId: claimed.sessionId,
          source: "runner",
          prompt: "Eigenvectors only scale under linear transformation.",
        }),
      }),
      { params: Promise.resolve({ token }) },
    );
    expect(okResult.status).toBe(200);
  });

  it("keeps the session result when the embeddings host returns 422", async () => {
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-pub-catalog",
      topic: "Explain eigenvectors geometrically.",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const token = created.flow.publicToken;

    const claimRes = await POST(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identity: "candidate@example.com" }),
      }),
      { params: Promise.resolve({ token }) },
    );
    expect(claimRes.status).toBe(200);

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).includes("/v1/embed")) {
        return Response.json(
          { error: { message: "Unknown PoW catalog version" } },
          { status: 422 },
        );
      }
      return Response.json({});
    });

    const okResult = await POST_RESULTS(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}/results`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          identity: "candidate@example.com",
          source: "runner",
          prompt: "Eigenvectors only scale under linear transformation.",
        }),
      }),
      { params: Promise.resolve({ token }) },
    );
    fetchSpy.mockRestore();
    errorSpy.mockRestore();
    expect(okResult.status).toBe(200);
    const payload = await okResult.json();
    expect(payload.result).toBeTruthy();
    expect(payload.embedding_skipped).toBe(true);
    expect(String(payload.warning || "")).toMatch(/catalog/i);
  });

  it("keeps the session result when the embeddings host fails or times out", async () => {
    const created = await runVerificationCommand({
      type: "create",
      ownerUserId: "owner-pub-embed-timeout",
      topic: "Explain eigenvectors geometrically.",
    });
    expect(created.ok).toBe(true);
    if (!created.ok || !created.flow) return;
    const token = created.flow.publicToken;

    const claimRes = await POST(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identity: "candidate@example.com" }),
      }),
      { params: Promise.resolve({ token }) },
    );
    expect(claimRes.status).toBe(200);

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (String(input).includes("/v1/embed")) {
        throw new Error("flowcfg embeddings: timed out after 15000ms");
      }
      return Response.json({});
    });

    const okResult = await POST_RESULTS(
      new NextRequest(`http://localhost/api/verification-flow/public/${token}/results`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          identity: "candidate@example.com",
          source: "runner",
          prompt: "Eigenvectors only scale under linear transformation.",
        }),
      }),
      { params: Promise.resolve({ token }) },
    );
    fetchSpy.mockRestore();
    errorSpy.mockRestore();
    expect(okResult.status).toBe(200);
    const payload = await okResult.json();
    expect(payload.result).toBeTruthy();
    expect(payload.embedding_skipped).toBe(true);
  });

  it("returns 404 on unknown public token", async () => {
    const res = await GET(
      new NextRequest("http://localhost/api/verification-flow/public/does-not-exist"),
      { params: Promise.resolve({ token: "does-not-exist" }) },
    );
    expect(res.status).toBe(404);
  });
});
