import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const from = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser },
    from,
  })),
}));

import {
  classifyApiErrorEnvelope,
  errorMessageFromBody,
} from "@/lib/api-error-envelope";
import {
  guardSessionRoute,
  requireAuthenticatedUser,
  requireSessionOwnership,
} from "@/lib/api/require-auth";

describe("require-auth helpers", () => {
  beforeEach(() => {
    getUser.mockReset();
    from.mockReset();
  });

  it("returns 401 when unauthenticated", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    const res = await requireAuthenticatedUser();
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.response.status).toBe(401);
      const body = await res.response.json();
      expect(classifyApiErrorEnvelope(body)).toBe("nested_code");
      expect(errorMessageFromBody(body, "")).toContain("Not authenticated");
    }
  });

  it("verifies session ownership", async () => {
    from.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: { id: "s1", user_id: "u1" }, error: null }),
        }),
      }),
    });
    expect(await requireSessionOwnership({ from } as never, "u1", "s1")).toBeNull();
    const denied = await requireSessionOwnership({ from } as never, "u2", "s1");
    expect(denied?.status).toBe(403);
  });

  it("guardSessionRoute requires sessionId when requireSessionId=true", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "a@b.com" } }, error: null });
    const res = await guardSessionRoute(null, { requireSessionId: true });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(400);
  });
});
