import { beforeEach, describe, expect, it, vi } from "vitest";
import { CompactSign } from "jose";
import { ltiMacSecret } from "@/lib/lti/cookie";
import { resetSignedLaunchConsumeStore } from "@/lib/signed-launch/consume-store";
import {
  consumeSignedLaunchToken,
  parseSignedLaunchRole,
  signedLaunchSignatureHeader,
  signedLaunchTtlMs,
  signSignedLaunchToken,
  verifySignedLaunchSignature,
  verifySignedLaunchToken,
} from "@/lib/signed-launch/token";
import { signedLaunchSessionFromClaims } from "@/lib/signed-launch/session";
import { appendReturnQuery, signedLaunchUrl } from "@/lib/signed-launch/urls";
import { createSignedLaunch } from "@/lib/signed-launch/create";
import { SIGNED_LAUNCH_DEFAULT_TTL_MS, SIGNED_LAUNCH_MAX_TTL_MS } from "@/lib/signed-launch/types";

vi.mock("@/lib/pow-api/agent-flow-management", () => ({
  getAgentProtocol: vi.fn(async (_w: unknown, id: string, _owner: unknown, org: string) => {
    if (id === "missing") return null;
    if (org === "other-org") return null;
    return {
      id,
      public_token: "pub-token",
      owner_user_id: "owner-1",
      organization_id: org,
    };
  }),
}));

describe("signed launch tokens", () => {
  beforeEach(() => {
    resetSignedLaunchConsumeStore();
  });

  it("parses roles and clamps ttl", () => {
    expect(parseSignedLaunchRole("author")).toBe("author");
    expect(parseSignedLaunchRole("CANDIDATE")).toBe("user");
    expect(parseSignedLaunchRole("user")).toBe("user");
    expect(parseSignedLaunchRole("reviewer")).toBe("reviewer");
    expect(parseSignedLaunchRole("admin")).toBeNull();
    expect(signedLaunchTtlMs(undefined)).toBe(SIGNED_LAUNCH_DEFAULT_TTL_MS);
    expect(signedLaunchTtlMs(120)).toBe(120_000);
    expect(signedLaunchTtlMs(7_200)).toBe(SIGNED_LAUNCH_MAX_TTL_MS);
  });

  it("signs a short-lived org-bound token with no secret besides the one-time value", async () => {
    const minted = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "candidate",
      externalUserId: "cand-9",
      displayName: "Jordan",
      externalContextId: "job-44",
      activityId: "act-1",
      returnUrl: "https://recruit.example/done",
      webhookUrl: "https://hooks.example/unsys",
    });
    expect(minted.token).not.toContain("whsec_");
    expect(minted.token).not.toContain("sk_");
    expect(minted.webhookSecret.startsWith("whsec_")).toBe(true);
    const claims = await verifySignedLaunchToken(minted.token);
    expect(claims?.organizationId).toBe("org-1");
    expect(claims?.role).toBe("user");
    expect(claims?.externalUserId).toBe("cand-9");
    expect(signedLaunchUrl("https://uncertain.systems", minted.token)).toContain("/launch/");
  });

  it("consumes a token once and rejects expiry or reuse", async () => {
    const minted = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "author",
      externalUserId: "author-1",
      displayName: "Ada",
      externalContextId: "job-1",
      returnUrl: "https://recruit.example/return",
      ttlMs: 60_000,
    });
    const first = await consumeSignedLaunchToken(minted.token);
    expect(first?.jti).toBe(minted.claims.jti);
    expect(await consumeSignedLaunchToken(minted.token)).toBeNull();

    const expired = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "author",
      externalUserId: "author-1",
      displayName: "Ada",
      externalContextId: "job-1",
      returnUrl: "https://recruit.example/return",
      now: Date.now() - 20 * 60 * 1000,
      ttlMs: 60_000,
    });
    expect(await verifySignedLaunchToken(expired.token)).toBeNull();
  });

  it("rejects a token signed for a different purpose", async () => {
    const bytes = new TextEncoder().encode(
      JSON.stringify({
        purpose: "other",
        jti: "x",
        organizationId: "org-1",
        role: "author",
        externalUserId: "u",
        displayName: "A",
        externalContextId: "c",
        activityId: null,
        returnUrl: "https://example.com",
        webhookUrl: null,
        exp: Math.floor(Date.now() / 1000) + 600,
      }),
    );
    const token = await new CompactSign(bytes)
      .setProtectedHeader({ alg: "HS256" })
      .sign(ltiMacSecret());
    expect(await verifySignedLaunchToken(token)).toBeNull();
  });

  it("maps claims onto the same launch session cookie the LTI screens already read", async () => {
    const minted = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "reviewer",
      externalUserId: "rev-1",
      displayName: "Riley",
      externalContextId: "job-9",
      activityId: "act-1",
    });
    const session = signedLaunchSessionFromClaims(minted.claims, { flowToken: "pub-token" });
    expect(session.instructor).toBe(true);
    expect(session.flowToken).toBe("pub-token");
    expect(session.signedLaunch?.role).toBe("reviewer");
    expect(session.identity).toContain("rev-1");
    expect(session.returnUrl).toBeNull();
  });

  it("stores return_label on claims and the launch session", async () => {
    const minted = await signSignedLaunchToken({
      organizationId: "org-1",
      role: "user",
      externalUserId: "cand-9",
      displayName: "Jordan",
      externalContextId: "job-44",
      activityId: "act-1",
      returnUrl: "https://recruit.example/done",
      returnLabel: "PROVEN",
    });
    expect(minted.claims.returnLabel).toBe("PROVEN");
    const session = signedLaunchSessionFromClaims(minted.claims);
    expect(session.returnLabel).toBe("PROVEN");
    expect(session.signedLaunch?.returnLabel).toBe("PROVEN");
  });

  it("verifies webhook signatures", () => {
    const body = JSON.stringify({ event: "activity.completed", path_alignment: 88 });
    const header = signedLaunchSignatureHeader("whsec_test", body, 1_700_000_000_000);
    expect(
      verifySignedLaunchSignature({
        secret: "whsec_test",
        body,
        header,
        nowMs: 1_700_000_000_000,
      }),
    ).toBe(true);
    expect(
      verifySignedLaunchSignature({
        secret: "whsec_other",
        body,
        header,
        nowMs: 1_700_000_000_000,
      }),
    ).toBe(false);
  });

  it("appends activity id on the return URL", () => {
    expect(
      appendReturnQuery("https://recruit.example/return", {
        activity_id: "act-1",
        public_token: "tok",
      }),
    ).toBe("https://recruit.example/return?activity_id=act-1&public_token=tok");
  });
});

describe("createSignedLaunch", () => {
  it("requires role, external ids, and return_url for author and candidate", async () => {
    const missingRole = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {},
    });
    expect(missingRole.ok).toBe(false);

    const author = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {
        role: "author",
        external_user_id: "hiring-1",
        external_context_id: "job-1",
        return_url: "https://recruit.example/activities",
      },
    });
    expect(author.ok).toBe(true);
    if (author.ok) {
      expect(author.launch.launch_url).toContain("/launch/");
      expect(author.launch.webhook_secret).toBeNull();
      expect(author.launch.activity_id).toBeNull();
    }

    const candidateNeedsActivity = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {
        role: "candidate",
        external_user_id: "cand-1",
        external_context_id: "job-1",
        return_url: "https://recruit.example/done",
      },
    });
    expect(candidateNeedsActivity.ok).toBe(false);

    const candidate = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {
        role: "candidate",
        external_user_id: "cand-1",
        display_name: "Jordan",
        external_context_id: "job-1",
        activity_id: "act-1",
        return_url: "https://recruit.example/done",
        webhook_url: "https://hooks.example/unsys",
      },
    });
    expect(candidate.ok).toBe(true);
    if (candidate.ok) expect(candidate.launch.webhook_secret?.startsWith("whsec_")).toBe(true);

    const privateHook = await createSignedLaunch({
      organizationId: "org-1",
      origin: "https://uncertain.systems",
      body: {
        role: "author",
        external_user_id: "hiring-1",
        external_context_id: "job-1",
        return_url: "https://recruit.example/activities",
        webhook_url: "http://127.0.0.1/hook",
      },
    });
    expect(privateHook.ok).toBe(false);
  });
});
