import fs from "node:fs";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET as GET_UNKNOWN } from "@/app/api/v3/[...slug]/route";
import { GET as GET_LAUNCH } from "@/app/launch/[token]/route";
import { statusToErrorCode } from "@/lib/api/error-codes";
import { initialTeacherTab } from "@/lib/lti/activity-cohort";
import { LTI_AGS_TAG_PATH, ltiAgsComment, ltiUnsysScores } from "@/lib/lti/unsys-score";
import { protocolDeepLinkLineItem } from "@/lib/lti/deep-link";
import { webhookDestinationAllowed } from "@/lib/pow-api/tap-link-config";
import { createSignedLaunch } from "@/lib/signed-launch/create";
import { consumeSignedLaunch } from "@/lib/signed-launch/consume";
import {
  insertWebhookEvent,
  readWebhookEvent,
  resetDurableIntegrationStore,
} from "@/lib/signed-launch/durable-store";
import { signSignedLaunchToken } from "@/lib/signed-launch/token";
import { drainOutboundWebhooks, sessionStateForWebhook } from "@/lib/signed-launch/webhook";
import { deliveryNoteFromMetadata } from "@/lib/sessions/delivery-status";

describe("QA interface fixes", () => {
  beforeEach(() => {
    resetDurableIntegrationStore();
  });

  it("deep links the single path_alignment line item", () => {
    expect(protocolDeepLinkLineItem("Ohm", "tok").tag).toBe(LTI_AGS_TAG_PATH);
    expect(protocolDeepLinkLineItem("Ohm", "tok").tag).not.toBe("unsys_distance");
  });

  it("keeps pending delivery distinct from a failed post", () => {
    expect(sessionStateForWebhook("pending")).toBe("pending");
    expect(sessionStateForWebhook("delivered")).toBe("posted");
    expect(sessionStateForWebhook("failed")).toBe("failed");
    expect(deliveryNoteFromMetadata({ delivery: { webhook: "pending" } })).toBe(
      "Result waiting to be delivered",
    );
    expect(deliveryNoteFromMetadata({ delivery: { webhook: "posted" } })).toBe("Result delivered");
    expect(deliveryNoteFromMetadata({ delivery: { webhook: "failed" } })).toBe("Result not delivered");
  });

  it("drains a webhook that was stored before the first POST", async () => {
    const previous = global.fetch;
    global.fetch = vi.fn(async () => new Response("ok", { status: 200 })) as typeof fetch;
    await insertWebhookEvent({
      id: "evt-stuck",
      idempotencyKey: "stuck-1",
      organizationId: "org-1",
      event: "activity.completed",
      url: "https://partner.example/hooks",
      secret: "whsec_test",
      body: JSON.stringify({ event: "activity.completed", identity: "user-1", activity_id: "flow-1" }),
      status: "pending",
      attempts: 0,
      nextAttemptAtMs: Date.now() - 1000,
      lastStatusCode: null,
      lastError: null,
    });
    const sent = await drainOutboundWebhooks(Date.now());
    global.fetch = previous;
    expect(sent).toBe(1);
    expect((await readWebhookEvent("stuck-1"))?.status).toBe("delivered");
  });

  it("blocks a public hostname that resolves to a private address", async () => {
    await expect(
      webhookDestinationAllowed("https://partner.example/hooks", async () => ["10.1.2.3"]),
    ).resolves.toBe(false);
    await expect(
      webhookDestinationAllowed("https://partner.example/hooks", async () => ["93.184.216.34"]),
    ).resolves.toBe(true);
    await expect(
      webhookDestinationAllowed("https://169.254.169.254/latest", async () => ["169.254.169.254"]),
    ).resolves.toBe(false);
    await expect(webhookDestinationAllowed("http://127.0.0.1/hook", async () => ["127.0.0.1"])).resolves.toBe(
      false,
    );
  });

  it("opens a person link on that person", () => {
    const allowed = ["overview", "learners", "paths", "map"] as const;
    expect(initialTeacherTab({ externalUserId: "student-9", allowed })).toBe("paths");
    expect(initialTeacherTab({ initialTab: "overview", allowed })).toBe("overview");
  });

  it("uses launch_consumed and launch_expired for gone links", async () => {
    expect(statusToErrorCode(410)).toBe("launch_consumed");
    const minted = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "author",
      externalUserId: "author-1",
      displayName: "Ada",
      externalContextId: "job-1",
      activityId: null,
      returnUrl: "https://partner.example/done",
      webhookUrl: null,
      ttlMs: 60_000,
    });
    const url = `http://localhost/launch/${minted.token}`;
    const first = await GET_LAUNCH(new NextRequest(url), { params: Promise.resolve({ token: minted.token }) });
    expect(first.status).toBe(302);
    const replay = await GET_LAUNCH(new NextRequest(url), { params: Promise.resolve({ token: minted.token }) });
    expect(replay.status).toBe(410);
    expect((await replay.json()).error.code).toBe("launch_consumed");

    const fresh = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "author",
      externalUserId: "author-1",
      displayName: "Ada",
      externalContextId: "job-1",
      activityId: null,
      returnUrl: "https://partner.example/done",
      webhookUrl: null,
      ttlMs: 60_000,
    });
    const gone = await consumeSignedLaunch({ token: fresh.token, now: Date.now() + 120_000 });
    expect(gone.ok).toBe(false);
    if (!gone.ok) expect(gone.code).toBe("launch_expired");
  });

  it("rejects expires_in below 60 seconds and http return URLs in production", async () => {
    const created = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {
        role: "author",
        external_user_id: "author-1",
        external_context_id: "job-1",
        return_url: "https://partner.example/done",
        expires_in: 30,
      },
    });
    expect(created.ok).toBe(false);
    if (!created.ok) expect(created.message).toMatch(/at least 60/);

    const env = process.env as Record<string, string | undefined>;
    const previous = env.NODE_ENV;
    env.NODE_ENV = "production";
    let httpReturn: Awaited<ReturnType<typeof createSignedLaunch>>;
    try {
      httpReturn = await createSignedLaunch({
        organizationId: "org-1",
        origin: "https://uncertain.systems",
        body: {
          role: "author",
          external_user_id: "author-1",
          external_context_id: "job-1",
          return_url: "http://partner.example/done",
        },
      });
    } finally {
      env.NODE_ENV = previous;
    }
    expect(httpReturn.ok).toBe(false);
    if (!httpReturn.ok) expect(httpReturn.message).toMatch(/https/);
  });

  it("returns the JSON error envelope for an unknown v3 path", async () => {
    const response = GET_UNKNOWN();
    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body.error.code).toBe("not_found");
  });

  it("uses plain empty values and a single-score grade comment", () => {
    const results = fs.readFileSync("components/lti/lti-activity-results.tsx", "utf8");
    const overview = fs.readFileSync("components/demo/demo-overview.tsx", "utf8");
    expect(results).not.toContain('return "—"');
    expect(results).toContain("Not yet");
    expect(overview).toContain("Not yet");
    const text = ltiAgsComment(ltiUnsysScores({ latestRaw: { projectedPolicy: { distance: 10 } }, distances: [10] }));
    expect(text).toContain("one path alignment score");
    expect(text).not.toMatch(/Latest|Average/);
  });
});
