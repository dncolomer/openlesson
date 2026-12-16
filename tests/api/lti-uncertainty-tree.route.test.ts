import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encodeLaunchCookie } from "@/lib/lti/cookie";
import type { LtiLaunchSession } from "@/lib/lti/session";

let cookieValue = "";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => (cookieValue ? { value: cookieValue } : undefined),
    getAll: () => [],
  })),
}));

import { GET } from "@/app/api/lti/catalog/problems/[id]/uncertainty-tree/route";

function instructorSession(overrides: Partial<LtiLaunchSession> = {}): LtiLaunchSession {
  return {
    launchId: "launch-1",
    platformId: "platform-1",
    organizationId: "org-1",
    issuer: "https://moodle.example",
    clientId: "cid",
    sub: "teacher-1",
    identity: "lti:https://moodle.example:teacher-1",
    displayName: "Ada",
    email: "ada@school.edu",
    instructor: true,
    contextId: "ctx-1",
    deploymentId: "dep-1",
    resourceLinkId: "",
    deepLinking: { deep_link_return_url: "https://moodle.example/mod/lti/contentitem_return.php" },
    ...overrides,
  };
}

async function setSession(session: LtiLaunchSession | null) {
  cookieValue = session ? await encodeLaunchCookie(session) : "";
}

describe("GET /api/lti/catalog/problems/{id}/uncertainty-tree", () => {
  beforeEach(() => {
    cookieValue = "";
  });

  it("requires an instructor launch", async () => {
    const res = await GET(
      new NextRequest("http://localhost/api/lti/catalog/problems/rprob_stub_ready/uncertainty-tree"),
      { params: Promise.resolve({ id: "rprob_stub_ready" }) },
    );
    expect(res.status).toBe(403);
  });

  it("returns the service tree for display and never POSTs one", async () => {
    await setSession(instructorSession());
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const res = await GET(
      new NextRequest("http://localhost/api/lti/catalog/problems/rprob_stub_ready/uncertainty-tree"),
      { params: Promise.resolve({ id: "rprob_stub_ready" }) },
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      problemId: string;
      treeId: string;
      model: { rootId: string; branches: unknown[] };
      host_response?: unknown;
      tree_source?: unknown;
    };
    expect(body.problemId).toBe("rprob_stub_ready");
    expect(body.treeId).toContain("utree_");
    expect(body.model.rootId).toBe("root");
    expect(body.model.branches.length).toBeGreaterThan(0);
    expect(body.host_response).toBeUndefined();
    expect(body.tree_source).toBeUndefined();
    const treeCalls = fetchSpy.mock.calls.filter(([input]) => String(input).includes("/uncertainty-tree"));
    expect(treeCalls.length).toBeGreaterThan(0);
    for (const [, init] of treeCalls) {
      expect(String(init?.method || "GET").toUpperCase()).toBe("GET");
    }
  });

  it("returns 404 when the host has no such problem", async () => {
    await setSession(instructorSession());
    const res = await GET(
      new NextRequest("http://localhost/api/lti/catalog/problems/missing/uncertainty-tree"),
      { params: Promise.resolve({ id: "missing" }) },
    );
    expect(res.status).toBe(404);
  });
});
