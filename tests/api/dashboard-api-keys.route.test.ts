import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockGetUser } = vi.hoisted(() => ({ mockGetUser: vi.fn() }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: { id: "u-1", is_admin: false, organization_id: "org-1", is_org_admin: true },
            error: null,
          }),
          eq: async () => ({ count: 0, error: null }),
        }),
      }),
    }),
  })),
}));

vi.mock("@/lib/organization/dashboard-organization", () => ({
  resolveDashboardOrganizationId: vi.fn(async () => ({ ok: true, organizationId: "org-1" })),
}));

import { POST } from "@/app/api/dashboard/api-keys/route";

describe("POST /api/dashboard/api-keys (credits-only + new scopes)", () => {
  beforeEach(() => {
    mockGetUser.mockReset();
  });

  it("returns 401 when unauthenticated", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null });
    const res = await POST(
      new NextRequest("http://localhost/api/dashboard/api-keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: "Test" }),
      }),
    );
    expect(res.status).toBe(401);
  });

  it("rejects legacy workspaces:read scope with 400 validation_error", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u-1", email: "dev@example.com" } },
      error: null,
    });
    const res = await POST(
      new NextRequest("http://localhost/api/dashboard/api-keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: "Legacy", scopes: ["workspaces:read"] }),
      }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("validation_error");
    expect(body.error.message).toContain("workspaces:read");
  });
});
