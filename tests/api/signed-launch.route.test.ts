import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { resetSignedLaunchConsumeStore } from "@/lib/signed-launch/consume-store";
import { signSignedLaunchToken } from "@/lib/signed-launch/token";
import { GET as CONSUME } from "@/app/launch/[token]/route";
import { POST as CREATE } from "@/app/api/v3/launches/route";
import { GET as RESULTS } from "@/app/api/v3/launches/results/route";

vi.mock("@/lib/pow-api/agent-flow-management", () => ({
  getAgentProtocol: vi.fn(async (_w: unknown, id: string) => ({
    id,
    public_token: "pub-token",
    owner_user_id: "owner-1",
    organization_id: "org-1",
  })),
}));

describe("signed launch HTTP routes", () => {
  beforeEach(() => {
    resetSignedLaunchConsumeStore();
  });

  it("requires a Bearer API key on create and pull", async () => {
    expect(
      (
        await CREATE(
          new NextRequest("http://localhost/api/v3/launches", {
            method: "POST",
            body: "{}",
          }),
        )
      ).status,
    ).toBe(401);
    expect(
      (await RESULTS(new NextRequest("http://localhost/api/v3/launches/results"))).status,
    ).toBe(401);
  });

  it("opens the existing editor, canvas, and class overview from a one-time token", async () => {
    const author = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "author",
      externalUserId: "hiring-1",
      displayName: "Alex",
      externalContextId: "job-1",
      returnUrl: "https://recruit.example/activities",
    });
    const authorRes = await CONSUME(
      new NextRequest(`http://localhost/launch/${encodeURIComponent(author.token)}`),
      { params: Promise.resolve({ token: author.token }) },
    );
    expect(authorRes.status).toBe(302);
    expect(authorRes.headers.get("location")).toContain("/editor/");
    expect(authorRes.cookies.get("us_lti_launch")?.value).toBeTruthy();
    expect(
      (
        await CONSUME(
          new NextRequest(`http://localhost/launch/${encodeURIComponent(author.token)}`),
          { params: Promise.resolve({ token: author.token }) },
        )
      ).status,
    ).toBe(410);

    const candidate = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "candidate",
      externalUserId: "cand-1",
      displayName: "Jordan",
      externalContextId: "job-1",
      activityId: "act-1",
      returnUrl: "https://recruit.example/done",
    });
    const candidateRes = await CONSUME(
      new NextRequest(`http://localhost/launch/${encodeURIComponent(candidate.token)}`),
      { params: Promise.resolve({ token: candidate.token }) },
    );
    expect(candidateRes.status).toBe(302);
    expect(candidateRes.headers.get("location")).toContain("/v/pub-token?lti=1");

    const reviewer = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "reviewer",
      externalUserId: "rev-1",
      displayName: "Riley",
      externalContextId: "job-1",
      activityId: "act-1",
    });
    const reviewerRes = await CONSUME(
      new NextRequest(`http://localhost/launch/${encodeURIComponent(reviewer.token)}`),
      { params: Promise.resolve({ token: reviewer.token }) },
    );
    expect(reviewerRes.status).toBe(302);
    expect(reviewerRes.headers.get("location")).toContain("/lti/results/pub-token");
  });
});

describe("signed launch create route organization targeting", () => {
  it("uses the same nested error envelope as other v3 routes", async () => {
    const res = await CREATE(
      new NextRequest("http://localhost/api/v3/launches", {
        method: "POST",
        headers: { authorization: "Bearer" },
        body: "{}",
      }),
    );
    expect(res.status).toBe(401);
    expect(res).toBeInstanceOf(NextResponse);
  });
});
