import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encodeLaunchCookie } from "@/lib/lti/cookie";
import { resetActivityEditorDraftStore } from "@/lib/activity-editor/draft-store";
import { resetDeepLinkHandoffs } from "@/lib/lti/handoff-store";
import { signDeepLinkHandoffToken, verifyDeepLinkHandoffToken } from "@/lib/lti/handoff";
import { readLtiInstructorSession } from "@/lib/lti/request-session";
import type { LtiLaunchSession } from "@/lib/lti/session";

let cookieValue = "";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => (cookieValue ? { value: cookieValue } : undefined),
    getAll: () => [],
  })),
}));

import { GET as GET_CATALOG } from "@/app/api/lti/catalog/route";
import { readWebhookEvent, resetDurableIntegrationStore } from "@/lib/signed-launch/durable-store";
import {
  DELETE as DELETE_HANDOFF,
  GET as GET_HANDOFF,
  POST as POST_HANDOFF,
} from "@/app/api/lti/deep-link/handoff/route";
import { POST as POST_COMPLETE } from "@/app/api/lti/deep-link/handoff/complete/route";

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

describe("LTI deep-link handoff routes", () => {
  beforeEach(() => {
    cookieValue = "";
    resetDeepLinkHandoffs();
    resetActivityEditorDraftStore("memory");
  });

  it("refuses to mint a handoff without an instructor deep-link launch cookie", async () => {
    const res = await POST_HANDOFF(new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }));
    expect(res.status).toBe(403);

    await setSession(instructorSession({ instructor: false }));
    const learner = await POST_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }),
    );
    expect(learner.status).toBe(403);
  });

  it("mints a token, completes from the editor tab without cookies, and lets the modal poll", async () => {
    await setSession(instructorSession());
    const created = await POST_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }),
    );
    expect(created.status).toBe(200);
    const payload = (await created.json()) as {
      handoffId: string;
      token: string;
      draftToken: string;
      url: string;
      channel: string;
    };
    expect(payload.url).toContain("/author/");
    expect(payload.draftToken).toBeTruthy();
    expect(payload.url).toContain(payload.draftToken);
    expect(payload.channel).toBe(`us-lti-dl:${payload.handoffId}`);
    const parsed = await verifyDeepLinkHandoffToken(payload.token);
    expect(parsed?.launchId).toBe("launch-1");

    cookieValue = "";
    const complete = await POST_COMPLETE(
      new NextRequest("http://localhost/api/lti/deep-link/handoff/complete", {
        method: "POST",
        headers: {
          authorization: `Bearer ${payload.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          type: "protocol",
          id: "flow-1",
          name: "Ohm",
          publicToken: "pub-1",
        }),
      }),
    );
    expect(complete.status).toBe(200);
    const finished = (await complete.json()) as { status: string; item: { publicToken: string } };
    expect(finished.status).toBe("complete");
    expect(finished.item.publicToken).toBe("pub-1");

    await setSession(instructorSession());
    const polled = await GET_HANDOFF(
      new NextRequest(`http://localhost/api/lti/deep-link/handoff?id=${payload.handoffId}`),
    );
    expect(polled.status).toBe(200);
    const pollBody = (await polled.json()) as { status: string; item: { name: string } };
    expect(pollBody.status).toBe("complete");
    expect(pollBody.item.name).toBe("Ohm");
  });

  it("does not leak another launch's selection, and does not 404 when the cache is cold", async () => {
    await setSession(instructorSession());
    const created = await POST_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }),
    );
    const payload = (await created.json()) as { handoffId: string; token: string };
    cookieValue = "";
    await POST_COMPLETE(
      new NextRequest("http://localhost/api/lti/deep-link/handoff/complete", {
        method: "POST",
        headers: {
          authorization: `Bearer ${payload.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          type: "protocol",
          id: "flow-1",
          name: "Ohm",
          publicToken: "pub-1",
        }),
      }),
    );
    await setSession(instructorSession({ launchId: "launch-2" }));
    const polled = await GET_HANDOFF(
      new NextRequest(`http://localhost/api/lti/deep-link/handoff?id=${payload.handoffId}`),
    );
    expect(polled.status).toBe(200);
    const pollBody = (await polled.json()) as { status: string; item: unknown };
    expect(pollBody.status).toBe("open");
    expect(pollBody.item).toBeNull();

    resetDeepLinkHandoffs();
    await setSession(instructorSession());
    const cold = await GET_HANDOFF(
      new NextRequest(`http://localhost/api/lti/deep-link/handoff?id=${payload.handoffId}`),
    );
    expect(cold.status).toBe(200);
    expect(await cold.json()).toMatchObject({ status: "open", item: null });
    const cancelled = await DELETE_HANDOFF(
      new NextRequest(`http://localhost/api/lti/deep-link/handoff?id=${payload.handoffId}`, {
        method: "DELETE",
      }),
    );
    expect(cancelled.status).toBe(200);
    expect(await cancelled.json()).toMatchObject({ status: "cancelled" });
  });

  it("completes from the signed token even when the in-memory handoff row is gone", async () => {
    const token = await signDeepLinkHandoffToken({
      session: instructorSession(),
      handoffId: "h-stateless",
    });
    const complete = await POST_COMPLETE(
      new NextRequest("http://localhost/api/lti/deep-link/handoff/complete", {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          type: "protocol",
          id: "flow-9",
          name: "Bayes",
          publicToken: "pub-9",
        }),
      }),
    );
    expect(complete.status).toBe(200);
    expect(await complete.json()).toMatchObject({
      status: "complete",
      done: true,
      item: { publicToken: "pub-9" },
    });
  });

  it("prefers the handoff token org over a first-party launch cookie", async () => {
    await setSession(instructorSession({ organizationId: "org-cookie", launchId: "launch-cookie" }));
    const token = await signDeepLinkHandoffToken({
      session: instructorSession({ organizationId: "org-handoff" }),
      handoffId: "h-org",
    });
    const session = await readLtiInstructorSession(
      new NextRequest("http://localhost/api/lti/catalog", {
        headers: { authorization: `Bearer ${token}` },
      }),
    );
    expect(session?.organizationId).toBe("org-handoff");
    expect(session?.launchId).toBe("launch-1");
  });

  it("cancels from the modal cookie session", async () => {
    await setSession(instructorSession());
    const created = await POST_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }),
    );
    const payload = (await created.json()) as { handoffId: string };
    const cancelled = await DELETE_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: payload.handoffId }),
      }),
    );
    expect(cancelled.status).toBe(200);
    const body = (await cancelled.json()) as { status: string };
    expect(body.status).toBe("cancelled");
  });

  it("lets the catalog load with a handoff bearer token", async () => {
    await setSession(instructorSession());
    const created = await POST_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }),
    );
    const payload = (await created.json()) as { token: string };
    cookieValue = "";
    const catalog = await GET_CATALOG(
      new NextRequest("http://localhost/api/lti/catalog", {
        headers: { authorization: `Bearer ${payload.token}` },
      }),
    );
    expect([200, 500]).toContain(catalog.status);
    if (catalog.status === 500) {
      const body = (await catalog.json()) as { error?: { message?: string } };
      expect(body.error?.message || "").not.toMatch(/Instructor launch required/i);
    }
  });

  it("sends the author back with the activity query and posts activity.saved", async () => {
    const previousFetch = global.fetch;
    global.fetch = vi.fn(async () => new Response("ok", { status: 200 })) as typeof fetch;
    resetDurableIntegrationStore();
    await setSession({
      ...instructorSession(),
      signedLaunch: {
        role: "author",
        returnUrl: "https://partner.example/done",
        webhookUrl: "https://partner.example/hooks",
        webhookSecret: "whsec_author",
        externalContextId: "job_1",
        externalUserId: "author_1",
        activityId: null,
      },
    });
    const created = await POST_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }),
    );
    const payload = (await created.json()) as { handoffId: string; token: string; draftToken: string };
    cookieValue = "";
    const completed = await POST_COMPLETE(
      new NextRequest("http://localhost/api/lti/deep-link/handoff/complete", {
        method: "POST",
        headers: {
          authorization: `Bearer ${payload.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          type: "protocol",
          id: "flow-1",
          name: "Ohm",
          publicToken: "pub-1",
          draftToken: payload.draftToken,
          durationMinutes: "20",
        }),
      }),
    );
    global.fetch = previousFetch;
    expect(completed.status).toBe(200);
    const body = (await completed.json()) as { return_url: string; summary_url: string | null };
    const back = new URL(body.return_url);
    expect(back.origin).toBe("https://partner.example");
    expect(back.searchParams.get("activity_id")).toBe("flow-1");
    expect(back.searchParams.get("public_token")).toBe("pub-1");
    expect(body.summary_url).toBe(`/author/${payload.draftToken}/ready`);
    const saved = await readWebhookEvent(`activity.saved:${payload.handoffId}:flow-1`);
    expect(saved?.status).toBe("delivered");
    expect(JSON.parse(saved?.body || "{}").event).toBe("activity.saved");
  });
});
