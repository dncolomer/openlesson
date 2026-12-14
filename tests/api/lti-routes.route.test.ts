import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
    getAll: () => [],
  })),
}));

import { GET as GET_LOGIN } from "@/app/lti/login/route";
import { POST as POST_LAUNCH } from "@/app/lti/launch/route";
import { GET as GET_LTI_ME } from "@/app/api/lti/me/route";

describe("LTI 1.3 route resilience", () => {
  it("returns clean 4xx without 500s on missing OIDC/launch/cookie inputs", async () => {
    const login = await GET_LOGIN(new NextRequest("http://localhost/lti/login"));
    expect(login.status).toBeGreaterThanOrEqual(400);
    expect(login.status).toBeLessThan(500);

    const launch = await POST_LAUNCH(
      new NextRequest("http://localhost/lti/launch", { method: "POST" }),
    );
    expect(launch.status).toBeGreaterThanOrEqual(400);
    expect(launch.status).toBeLessThan(500);

    const me = await GET_LTI_ME();
    expect(me.status).toBe(200);
    expect(await me.json()).toMatchObject({ identity: null, flowToken: null });
  });
});
