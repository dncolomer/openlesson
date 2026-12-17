import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { DELETE } from "@/app/api/v3/people/route";
import { POST as CREATE } from "@/app/api/v3/launches/route";
import { GET as RESULTS } from "@/app/api/v3/launches/results/route";

const ORG_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const authenticateRequest = vi.fn();
const requireAgentRequestOrganization = vi.fn();
const deletePersonData = vi.fn();

vi.mock("@/lib/pow-api/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/pow-api/auth")>("@/lib/pow-api/auth");
  return {
    ...actual,
    authenticateRequest: (...args: unknown[]) => authenticateRequest(...args),
  };
});

vi.mock("@/lib/organization/request-organization", async () => {
  const actual = await vi.importActual<
    typeof import("@/lib/organization/request-organization")
  >("@/lib/organization/request-organization");
  return {
    ...actual,
    requireAgentRequestOrganization: (...args: unknown[]) =>
      requireAgentRequestOrganization(...args),
  };
});

vi.mock("@/lib/signed-launch/delete-person", () => ({
  deletePersonData: (...args: unknown[]) => deletePersonData(...args),
}));

describe("DELETE /api/v3/people", () => {
  beforeEach(() => {
    authenticateRequest.mockReset();
    requireAgentRequestOrganization.mockReset();
    deletePersonData.mockReset();
  });

  it("rejects a missing or invalid API key", async () => {
    authenticateRequest.mockResolvedValue(
      NextResponse.json({ error: { code: "unauthorized" } }, { status: 401 }),
    );
    const res = await DELETE(new NextRequest("http://localhost/api/v3/people", { method: "DELETE" }));
    expect(res.status).toBe(401);
    expect(deletePersonData).not.toHaveBeenCalled();
  });

  it("rejects a key bound to a different organization", async () => {
    authenticateRequest.mockResolvedValue({
      auth: { user_id: "u", key_organization_id: ORG_A, scopes: ["*"] },
    });
    requireAgentRequestOrganization.mockResolvedValue({
      ok: false,
      response: NextResponse.json({ error: { code: "forbidden" } }, { status: 403 }),
    });
    const res = await DELETE(
      new NextRequest(`http://localhost/api/v3/people?organization_id=${ORG_A}&external_user_id=cand_9`, {
        method: "DELETE",
        headers: { authorization: "Bearer sk_test" },
      }),
    );
    expect(res.status).toBe(403);
    expect(deletePersonData).not.toHaveBeenCalled();
  });

  it("requires external_user_id", async () => {
    authenticateRequest.mockResolvedValue({
      auth: { user_id: "u", key_organization_id: ORG_A, scopes: ["launches:write"] },
    });
    requireAgentRequestOrganization.mockResolvedValue({ ok: true, organizationId: ORG_A });
    const res = await DELETE(
      new NextRequest(`http://localhost/api/v3/people?organization_id=${ORG_A}`, {
        method: "DELETE",
        headers: { authorization: "Bearer sk_test" },
      }),
    );
    expect(res.status).toBe(400);
    expect(deletePersonData).not.toHaveBeenCalled();
  });

  it("deletes for the calling organization and returns 200 when nothing remains", async () => {
    authenticateRequest.mockResolvedValue({
      auth: { user_id: "u", key_organization_id: ORG_A, scopes: ["launches:write"] },
    });
    requireAgentRequestOrganization.mockResolvedValue({ ok: true, organizationId: ORG_A });
    deletePersonData.mockResolvedValue({
      deleted: true,
      external_user_id: "cand_9",
      identity: `lti:https://signed.uncertain.systems/${ORG_A}:cand_9`,
      identities: [`lti:https://signed.uncertain.systems/${ORG_A}:cand_9`],
      counts: {
        sessions: 0,
        proof_of_work: 0,
        session_embeddings: 0,
        signed_launch_tokens: 0,
        outbound_webhook_events: 0,
        lti_launches: 0,
      },
    });
    const res = await DELETE(
      new NextRequest(
        `http://localhost/api/v3/people?organization_id=${ORG_A}&external_user_id=cand_9`,
        { method: "DELETE", headers: { authorization: "Bearer sk_test" } },
      ),
    );
    expect(res.status).toBe(200);
    expect(deletePersonData).toHaveBeenCalledWith({
      organizationId: ORG_A,
      externalUserId: "cand_9",
    });
    const body = (await res.json()) as { deleted: boolean };
    expect(body.deleted).toBe(true);
  });
});

describe("signed launch routes stay independently exported", () => {
  it("still exports POST launches and GET results", () => {
    expect(typeof CREATE).toBe("function");
    expect(typeof RESULTS).toBe("function");
  });
});
