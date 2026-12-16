import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const resolveTapSessionAccess = vi.fn();
const assertCanSubmitProofOfWork = vi.fn(async () => {});

vi.mock("@/lib/verify-session/verify-session-auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/verify-session/verify-session-auth")>(
    "@/lib/verify-session/verify-session-auth",
  );
  return {
    ...actual,
    resolveTapSessionAccess,
  };
});

vi.mock("@/lib/usage-enforcement", async () => {
  const actual = await vi.importActual<typeof import("@/lib/usage-enforcement")>(
    "@/lib/usage-enforcement",
  );
  return {
    ...actual,
    assertCanSubmitProofOfWork,
  };
});

function supabaseStub() {
  const maybeSingle = vi.fn(async () => ({ data: null, error: null }));
  const chain = {
    select: vi.fn(() => chain),
    eq: vi.fn(() => chain),
    maybeSingle,
    single: vi.fn(async () => ({ data: null, error: null })),
  };
  return {
    from: vi.fn(() => chain),
  };
}

describe("POST /api/verify/session/canvas catalog gate", () => {
  beforeEach(() => {
    resolveTapSessionAccess.mockReset();
    assertCanSubmitProofOfWork.mockClear();
    resolveTapSessionAccess.mockResolvedValue({
      supabase: supabaseStub(),
      userId: "user-1",
      guestUserId: null,
      assignedUserId: null,
      workspaceOwnerUserId: "user-1",
      organizationId: null,
      focusSessionId: null,
      tapSessionId: "tap-1",
      postSession: "stay",
      redirectUrl: null,
      completionWebhookUrl: null,
      existingSession: null,
    });
  });

  it("returns 422 pow_catalog_invalid for a non-catalog tool_name", async () => {
    const { POST } = await import("@/app/api/verify/session/canvas/route");
    const req = new NextRequest("http://localhost/api/verify/session/canvas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tapSessionId: "tap-1",
        tool_name: "not-in-catalog",
        tool_action: "draw",
        payload: JSON.stringify({ ok: true }),
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("pow_catalog_invalid");
  });

  it("returns 422 pow_catalog_invalid for canvas_draw", async () => {
    const { POST } = await import("@/app/api/verify/session/canvas/route");
    const req = new NextRequest("http://localhost/api/verify/session/canvas", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tapSessionId: "tap-1",
        tool_name: "canvas",
        tool_action: "canvas_draw",
        payload: JSON.stringify({ ok: true }),
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("pow_catalog_invalid");
  });
});
