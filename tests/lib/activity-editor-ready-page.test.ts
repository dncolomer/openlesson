import { createElement, type ReactElement } from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { ActivityCreatedSummary } from "@/components/activity-editor/activity-created-summary";
import { AudienceProvider } from "@/components/audience/audience-provider";
import { encodeLaunchCookie } from "@/lib/lti/cookie";
import {
  getActivityEditorDraftByRaw,
  resetActivityEditorDraftStore,
  updateActivityEditorDraft,
} from "@/lib/activity-editor/draft-store";
import { resetDeepLinkHandoffs } from "@/lib/lti/handoff-store";
import type { LtiLaunchSession } from "@/lib/lti/session";
import type { ActivityPublishedSummary } from "@/lib/activity-editor/published";

let cookieValue = "";

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => (cookieValue ? { value: cookieValue } : undefined),
    getAll: () => [],
  })),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import ActivityReadyPage from "@/app/author/[draft]/ready/page";
import { POST as POST_HANDOFF } from "@/app/api/lti/deep-link/handoff/route";
import { POST as POST_COMPLETE } from "@/app/api/lti/deep-link/handoff/complete/route";
import { PATCH as PATCH_DRAFT } from "@/app/api/editor/[draft]/route";

const BANNED = /\b(skill|scoring|profiling|landed|anonymous|proctor|cheat)\b/i;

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
    deepLinking: { deep_link_return_url: "https://partner.example/done" },
    signedLaunch: {
      role: "author",
      returnUrl: "https://partner.example/done",
      webhookUrl: "",
      webhookSecret: "",
      externalContextId: "job_1",
      externalUserId: "author_1",
      activityId: null,
    },
    ...overrides,
  };
}

async function setSession(session: LtiLaunchSession | null) {
  cookieValue = session ? await encodeLaunchCookie(session) : "";
}

function thankYouHtml(summary: ActivityPublishedSummary): string {
  return renderToStaticMarkup(
    createElement(
      AudienceProvider,
      { audience: "signed" },
      createElement(ActivityCreatedSummary, {
        summary,
        origin: "https://uncertain.systems",
        audience: "signed",
        draftToken: "draft-ready",
      }),
    ) as ReactElement,
  );
}

async function publishedFromReadyPage(draftToken: string): Promise<ActivityPublishedSummary> {
  await ActivityReadyPage({ params: Promise.resolve({ draft: draftToken }) });
  const published = (await getActivityEditorDraftByRaw(draftToken))?.payload.published;
  if (!published) throw new Error("ready page rendered without a published summary");
  return published;
}

describe("hosted authoring thank-you page", () => {
  beforeEach(() => {
    cookieValue = "";
    resetDeepLinkHandoffs();
    resetActivityEditorDraftStore("memory");
  });

  it("registers /author/[draft]/ready as its own dynamic page", () => {
    const page = readFileSync("app/author/[draft]/ready/page.tsx", "utf8");
    expect(page).toContain("ActivityReadyView");
    expect(page).toContain('dynamic = "force-dynamic"');
    expect(page).not.toContain("export { default }");
  });

  it("renders /author/[draft]/ready after handoff/complete, including after a later draft save", async () => {
    await setSession(instructorSession());
    const created = await POST_HANDOFF(
      new NextRequest("http://localhost/api/lti/deep-link/handoff", { method: "POST" }),
    );
    expect(created.status).toBe(200);
    const payload = (await created.json()) as {
      handoffId: string;
      token: string;
      draftToken: string;
    };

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
          name: "Medical test Bayes",
          publicToken: "pub-1",
          problem: "A test is 99% accurate. Prevalence is 0.5%.",
          draftToken: payload.draftToken,
          durationMinutes: "20",
          conversationLanguage: "en",
        }),
      }),
    );
    expect(completed.status).toBe(200);
    const body = (await completed.json()) as { status: string; summary_url: string | null };
    expect(body.status).toBe("complete");
    expect(body.summary_url).toBe(`/author/${payload.draftToken}/ready`);
    expect((await getActivityEditorDraftByRaw(payload.draftToken))?.payload.published?.publicToken).toBe(
      "pub-1",
    );

    await expect(
      ActivityReadyPage({ params: Promise.resolve({ draft: "missing-draft" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    await setSession(instructorSession());
    const html = thankYouHtml(await publishedFromReadyPage(payload.draftToken));
    expect(html).toContain("data-activity-editor-thank-you");
    expect(html).toContain("Thank you. This activity is ready.");
    expect(html).toContain("Medical test Bayes");
    expect(html).toContain("20 min");
    expect(html).toContain("English");
    expect(html).toContain("https://uncertain.systems/a/pub-1");
    expect(html).toContain("https://uncertain.systems/results/pub-1");
    expect(html).toContain("iframe src=");
    expect(html).toContain("Create another");
    expect(html).toContain("data-activity-created-edit");
    expect(html).toContain("Edit activity");
    expect(html).toContain("data-hosted-appearance-toggle-inline");
    expect(html).not.toMatch(/openlesson/i);
    expect(html).not.toMatch(BANNED);
    expect(html).not.toMatch(/full privacy/i);
    expect(html).not.toContain("\u2014");

    const patched = await PATCH_DRAFT(
      new NextRequest(`http://localhost/api/editor/${payload.draftToken}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Medical test Bayes", durationMinutes: "20" }),
      }),
      { params: Promise.resolve({ draft: payload.draftToken }) },
    );
    expect(patched.status).toBe(200);
    expect((await patched.json()).draft.published.publicToken).toBe("pub-1");

    const reloadHtml = thankYouHtml(await publishedFromReadyPage(payload.draftToken));
    expect(reloadHtml).toContain("data-activity-editor-thank-you");
    expect(reloadHtml).toContain("/a/pub-1");

    await updateActivityEditorDraft({
      token: payload.draftToken,
      patch: { note: "autosave after complete" },
    });
    expect(thankYouHtml(await publishedFromReadyPage(payload.draftToken))).toContain(
      "Thank you. This activity is ready.",
    );
  });
});
