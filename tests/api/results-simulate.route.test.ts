import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
    getAll: () => [],
  })),
}));

vi.mock("@/lib/lti/request-session", () => ({
  readLtiLaunchSession: vi.fn(async () => null),
}));

import { GET, POST } from "@/app/api/results/[token]/simulate/route";

describe("results simulation routes", () => {
  it("requires a launch session", async () => {
    const get = await GET(new NextRequest("http://localhost/api/results/sample-token/simulate"), {
      params: Promise.resolve({ token: "sample-token" }),
    });
    expect(get.status).toBe(401);

    const post = await POST(
      new NextRequest("http://localhost/api/results/sample-token/simulate", {
        method: "POST",
        body: JSON.stringify({ archetypes: ["balanced"] }),
      }),
      { params: Promise.resolve({ token: "sample-token" }) },
    );
    expect(post.status).toBe(401);
  });
});
