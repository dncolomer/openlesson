import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ltiMacSecret } from "@/lib/lti/cookie";
import { paginateCollection } from "@/lib/api/cursor-page";
import { PUBLIC_RATE_LIMITS } from "@/lib/api/public-rate-limit";
import { parseOrganizationIdValue } from "@/lib/organization/request-organization";
import { hasScope } from "@/lib/pow-api/scopes";
import { frameAncestorsDirective } from "@/lib/security/frame-ancestors";
import { buildPathAlignmentLineItem } from "@/lib/lti/ags";
import { resetSignedLaunchConsumeStore } from "@/lib/signed-launch/consume-store";
import {
  consumeSignedLaunchToken,
  parseSignedLaunchRole,
  signSignedLaunchToken,
} from "@/lib/signed-launch/token";
import { postSignedLaunchWebhook } from "@/lib/signed-launch/webhook";
import { checkRateLimitAsync } from "@/lib/pow-api/rate-limit";

const ROOT = join(__dirname, "../..");

describe("integration interfaces", () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = {
    NODE_ENV: env.NODE_ENV,
    LTI_COOKIE_SECRET: env.LTI_COOKIE_SECRET,
    ORG_SECRETS_ENCRYPTION_KEY: env.ORG_SECRETS_ENCRYPTION_KEY,
    SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
  };

  afterEach(() => {
    resetSignedLaunchConsumeStore();
    vi.unstubAllGlobals();
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete env[key];
      else env[key] = value;
    }
  });

  it("refuses the database admin key for launch signing", () => {
    env.NODE_ENV = "production";
    delete env.LTI_COOKIE_SECRET;
    delete env.ORG_SECRETS_ENCRYPTION_KEY;
    env.SUPABASE_SERVICE_ROLE_KEY = "service-role-must-not-sign";
    expect(() => ltiMacSecret()).toThrow(/service role key/);
  });

  it("consumes a signed launch once", async () => {
    const minted = await signSignedLaunchToken({
      organizationId: "11111111-1111-4111-8111-111111111111",
      role: "user",
      externalUserId: "person-1",
      displayName: "Jordan",
      externalContextId: "group-1",
      activityId: "22222222-2222-4222-8222-222222222222",
      returnUrl: "https://partner.example/done",
      webhookUrl: "https://partner.example/hooks",
    });
    expect(parseSignedLaunchRole("candidate")).toBe("user");
    expect(minted.webhookSecret.startsWith("whsec_")).toBe(true);
    expect(await consumeSignedLaunchToken(minted.token)).toMatchObject({ role: "user" });
    expect(await consumeSignedLaunchToken(minted.token)).toBeNull();
  });

  it("signs webhooks once and retries a failed post", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("no", { status: 500 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const first = await postSignedLaunchWebhook({
      url: "https://partner.example/hooks",
      secret: "whsec_test",
      event: "activity.completed",
      idempotencyKey: "emb-1",
      payload: { activity_id: "act", external_user_id: "person-1", path_alignment: 80 },
    });
    expect(first).toBe("pending");
    const again = await postSignedLaunchWebhook({
      url: "https://partner.example/hooks",
      secret: "whsec_test",
      event: "activity.completed",
      idempotencyKey: "emb-1",
      payload: { activity_id: "act", external_user_id: "person-1", path_alignment: 80 },
    });
    expect(again).toBe("delivered");
    const header = String(fetchMock.mock.calls[0]?.[1]?.headers?.["Idempotency-Key"] || "");
    expect(header).toBe("emb-1");
    expect(fetchMock.mock.calls[1]?.[1]?.headers?.["Idempotency-Key"]).toBe("emb-1");
  });

  it("keeps public rate limits above a normal canvas session", async () => {
    expect(PUBLIC_RATE_LIMITS.chatPerIp).toBeGreaterThanOrEqual(120);
    expect(PUBLIC_RATE_LIMITS.resultsPerIp).toBeGreaterThanOrEqual(60);
    for (let i = 0; i < 30; i += 1) {
      const result = await checkRateLimitAsync("tok:public-chat:demo-token", PUBLIC_RATE_LIMITS.chatPerToken);
      expect(result.allowed).toBe(true);
    }
  });

  it("frames only this site plus an explicit allowlist", () => {
    expect(frameAncestorsDirective(["https://lms.example/path", "not a url"])).toBe(
      "frame-ancestors 'self' https://lms.example",
    );
  });

  it("rejects non-uuid organization ids and keeps scope aliases", () => {
    expect(parseOrganizationIdValue("org-1")).toBeNull();
    expect(parseOrganizationIdValue("11111111-1111-4111-8111-111111111111")).toBe(
      "11111111-1111-4111-8111-111111111111",
    );
    expect(hasScope(["protocols:write"], "launches:write")).toBe(true);
    expect(hasScope(["activities:read"], "protocols:read")).toBe(true);
    expect(hasScope(["regions:read"], "knowledge-regions:read")).toBe(true);
  });

  it("posts one 0-100 line item for a new launch", () => {
    const item = buildPathAlignmentLineItem({ flowName: "Ohm" });
    expect(item.scoreMaximum).toBe(100);
    expect(item.tag).toBe("path_alignment");
  });

  it("paginates a collection without dropping the first page", () => {
    const items = [{ id: "b" }, { id: "a" }, { id: "c" }];
    const first = paginateCollection(items, { get: (name) => (name === "limit" ? "2" : null) });
    expect(first.page.map((row) => row.id)).toEqual(["a", "b"]);
    expect(first.next_cursor).toBe("b");
    const second = paginateCollection(items, {
      get: (name) => (name === "limit" ? "2" : "b"),
    });
    expect(second.page.map((row) => row.id)).toEqual(["c"]);
    expect(second.next_cursor).toBeNull();
  });

  it("documents org isolation in the migration", () => {
    const sql = readFileSync(
      join(ROOT, "supabase/migrations/20261214120000_integration_interfaces.sql"),
      "utf8",
    );
    expect(sql).toContain("signed_launch_tokens");
    expect(sql).toContain("UNIQUE");
    expect(sql).toContain("outbound_webhook_events");
    expect(sql).toContain("delivery_status");
    expect(sql).toContain("organization_members");
    expect(sql).toContain("storage.objects.name LIKE");
  });
});
