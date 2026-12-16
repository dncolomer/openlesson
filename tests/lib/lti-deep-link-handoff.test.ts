import { describe, expect, it, beforeEach } from "vitest";
import { CompactSign } from "jose";
import {
  catalogItemFields,
  deepLinkHandoffChannelName,
  parseDeepLinkHandoffMessage,
} from "@/lib/lti/handoff-protocol";
import {
  deepLinkEditorUrl,
  handoffTokenFromRequest,
  isUsableDeepLinkLaunch,
  signDeepLinkHandoffToken,
  verifyDeepLinkHandoffToken,
} from "@/lib/lti/handoff";
import {
  cancelDeepLinkHandoff,
  completeDeepLinkHandoff,
  createDeepLinkHandoff,
  getDeepLinkHandoff,
  publicHandoffState,
  resetDeepLinkHandoffs,
} from "@/lib/lti/handoff-store";
import type { LtiLaunchSession } from "@/lib/lti/session";
import { NextRequest } from "next/server";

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
    theme: "light",
    ...overrides,
  };
}

describe("lti deep-link handoff token", () => {
  it("signs a short-lived token bound to the launch and omits extra query secrets", async () => {
    const session = instructorSession();
    const token = await signDeepLinkHandoffToken({ session, handoffId: "h1" });
    const parsed = await verifyDeepLinkHandoffToken(token);
    expect(parsed?.handoffId).toBe("h1");
    expect(parsed?.launchId).toBe("launch-1");
    expect(parsed?.session.organizationId).toBe("org-1");
    expect(parsed?.session.instructor).toBe(true);
    const url = deepLinkEditorUrl("https://uncertain.systems", token);
    expect(url.startsWith("https://uncertain.systems/lti/deep-link/editor?handoff=")).toBe(true);
    expect(url).not.toContain("LTI_COOKIE_SECRET");
    expect(url).not.toContain("service_role");
    expect(new URL(url).searchParams.get("handoff")).toBe(token);
  });

  it("rejects expired, learner, and unbound tokens", async () => {
    const session = instructorSession();
    const expired = await signDeepLinkHandoffToken({
      session,
      handoffId: "h1",
      now: Date.now() - 20 * 60 * 1000,
      ttlMs: 60_000,
    });
    expect(await verifyDeepLinkHandoffToken(expired)).toBeNull();

    const learner = await signDeepLinkHandoffToken({
      session: instructorSession({ instructor: false }),
      handoffId: "h2",
    });
    expect(await verifyDeepLinkHandoffToken(learner)).toBeNull();

    const bytes = new TextEncoder().encode(
      JSON.stringify({
        purpose: "lti-dl-handoff",
        handoffId: "h3",
        launchId: "other-launch",
        exp: Math.floor(Date.now() / 1000) + 600,
        session,
      }),
    );
    const rebound = await new CompactSign(bytes)
      .setProtectedHeader({ alg: "HS256" })
      .sign(new TextEncoder().encode("not-the-cookie-secret"));
    expect(await verifyDeepLinkHandoffToken(rebound)).toBeNull();
  });

  it("reads the token from Authorization or a header, not cookies", () => {
    const req = new NextRequest("https://uncertain.systems/api/lti/catalog", {
      headers: { authorization: "Bearer tok-1" },
    });
    expect(handoffTokenFromRequest(req)).toBe("tok-1");
    const headerReq = new NextRequest("https://uncertain.systems/api/lti/catalog", {
      headers: { "x-lti-handoff": "tok-2" },
    });
    expect(handoffTokenFromRequest(headerReq)).toBe("tok-2");
  });

  it("requires a deep-link instructor launch", () => {
    expect(isUsableDeepLinkLaunch(instructorSession())).toBe(true);
    expect(isUsableDeepLinkLaunch(instructorSession({ instructor: false }))).toBe(false);
    expect(isUsableDeepLinkLaunch(instructorSession({ deepLinking: null }))).toBe(false);
  });
});

describe("lti deep-link handoff store", () => {
  beforeEach(() => {
    resetDeepLinkHandoffs();
  });

  it("completes once for the bound launch and exposes the catalog item", async () => {
    const session = instructorSession();
    const row = await createDeepLinkHandoff(session);
    expect(row.status).toBe("open");
    const item = {
      type: "protocol" as const,
      id: "flow-1",
      name: "Ohm",
      publicToken: "tok",
    };
    const other = await completeDeepLinkHandoff({
      handoffId: row.handoffId,
      launchId: "other",
      organizationId: "org-1",
      item,
    });
    expect(other).toBeNull();
    const done = await completeDeepLinkHandoff({
      handoffId: row.handoffId,
      launchId: "launch-1",
      organizationId: "org-1",
      item,
    });
    expect(done?.status).toBe("complete");
    expect(publicHandoffState(done!).item).toEqual(item);
    expect(await getDeepLinkHandoff(row.handoffId)).toMatchObject({ status: "complete" });
  });

  it("records a completion from the signed session when no cache row exists", async () => {
    const session = instructorSession();
    const done = await completeDeepLinkHandoff({
      handoffId: "h-new",
      launchId: session.launchId,
      organizationId: session.organizationId,
      item: { type: "protocol", id: "f1", name: "Ohm", publicToken: "tok" },
      session,
    });
    expect(done?.status).toBe("complete");
    expect(await getDeepLinkHandoff("h-new")).toMatchObject({ status: "complete" });
  });

  it("cancels an open handoff", async () => {
    const row = await createDeepLinkHandoff(instructorSession());
    const cancelled = await cancelDeepLinkHandoff({
      handoffId: row.handoffId,
      launchId: "launch-1",
    });
    expect(cancelled?.status).toBe("cancelled");
    expect(
      await completeDeepLinkHandoff({
        handoffId: row.handoffId,
        launchId: "launch-1",
        organizationId: "org-1",
        item: { type: "protocol", id: "f1", name: "Ohm", publicToken: "tok" },
      }),
    ).toBeNull();
  });
});

describe("lti deep-link handoff messages", () => {
  it("parses same-handoff complete messages and catalog fields", () => {
    const item = {
      type: "protocol" as const,
      id: "f1",
      name: "Ohm",
      publicToken: "tok",
    };
    expect(deepLinkHandoffChannelName("h1")).toBe("us-lti-dl:h1");
    expect(
      parseDeepLinkHandoffMessage(
        { type: "us-lti-dl", handoffId: "h1", status: "complete", item },
        "h1",
      )?.item,
    ).toEqual(item);
    expect(
      parseDeepLinkHandoffMessage(
        { type: "us-lti-dl", handoffId: "h1", status: "complete", item },
        "other",
      ),
    ).toBeNull();
    expect(catalogItemFields(item)).toEqual({
      type: "protocol",
      id: "f1",
      name: "Ohm",
      publicToken: "tok",
    });
  });
});
