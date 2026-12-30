import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sealString } from "@/lib/crypto/seal";
import * as orgHostKey from "@/lib/embeddings/org-host-key";
import {
  DEFAULT_EMBEDDINGS_MONTHLY_LIMIT,
  EMBEDDINGS_API_KEY_PREFIX,
  embeddingsPeriodNeedsReset,
  embeddingsRemaining,
  evaluateEmbeddingsAuthorization,
  isMissingEmbeddingsApiKeysTable,
  isPlatformEmbeddingsApiKey,
  mintEmbeddingsApiKey,
  resolveOrgEmbeddingsApiKey,
} from "@/lib/embeddings/org-keys";
import { requestFlowcfgEmbeddings } from "@/lib/flowcfg-embeddings-api";
import * as admin from "@/lib/supabase/admin";

const ROOT = join(__dirname, "../..");
const FIXTURE_RAW = {
  flowKind: "verify" as const,
  genModel: {
    chapterTitle: "Quadratic",
    rootId: "root",
    branches: [
      {
        id: "root",
        parentId: null,
        title: "Quadratic",
        question: "What is Quadratic?",
        territory: "quadratic",
        observation: "Quadratic is open.",
        depth: 0,
        status: "open",
        edges: [],
      },
    ],
  },
  projectedPolicy: { sequence: ["root"], steps: 1, excess: 0, distance: 0 },
  pow: [],
};

describe("org embeddings keys", () => {
  const prevSeal = process.env.ORG_SECRETS_ENCRYPTION_KEY;
  const prevPlatform = process.env.FLOWCFG_EMBEDDINGS_API_KEY;

  afterEach(() => {
    if (prevSeal === undefined) delete process.env.ORG_SECRETS_ENCRYPTION_KEY;
    else process.env.ORG_SECRETS_ENCRYPTION_KEY = prevSeal;
    if (prevPlatform === undefined) delete process.env.FLOWCFG_EMBEDDINGS_API_KEY;
    else process.env.FLOWCFG_EMBEDDINGS_API_KEY = prevPlatform;
    vi.restoreAllMocks();
  });

  it("mints emb_ keys with hash, prefix, last four, and sealed plaintext", async () => {
    process.env.ORG_SECRETS_ENCRYPTION_KEY = "embeddings-org-key-test-secret";
    const minted = await mintEmbeddingsApiKey(sealString);
    expect(minted.plaintext.startsWith(EMBEDDINGS_API_KEY_PREFIX)).toBe(true);
    expect(minted.keyPrefix).toBe(minted.plaintext.slice(0, 12));
    expect(minted.lastFour).toBe(minted.plaintext.slice(-4));
    expect(minted.keyHash).toMatch(/^[a-f0-9]{64}$/);
    expect(minted.ciphertext.length).toBeGreaterThan(20);
    expect(minted.ciphertext).not.toContain(minted.plaintext);
  });

  it("resets the usage window on a new UTC month and enforces the cap", () => {
    expect(DEFAULT_EMBEDDINGS_MONTHLY_LIMIT).toBe(100_000);
    expect(embeddingsPeriodNeedsReset("2026-10-01T00:00:00.000Z", new Date("2026-11-01T00:00:00.000Z"))).toBe(
      true,
    );
    expect(embeddingsPeriodNeedsReset("2026-11-02T00:00:00.000Z", new Date("2026-11-29T00:00:00.000Z"))).toBe(
      false,
    );
    expect(embeddingsRemaining(100, 100)).toBe(0);
    expect(embeddingsRemaining(100, 40)).toBe(60);

    const denied = evaluateEmbeddingsAuthorization({
      row: {
        organization_id: "org-1",
        is_active: true,
        monthly_limit: 2,
        period_start: "2026-11-01T00:00:00.000Z",
        period_used: 2,
      },
      now: new Date("2026-11-15T00:00:00.000Z"),
    });
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.status).toBe(429);

    const reset = evaluateEmbeddingsAuthorization({
      row: {
        organization_id: "org-1",
        is_active: true,
        monthly_limit: 2,
        period_start: "2026-10-01T00:00:00.000Z",
        period_used: 2,
      },
      now: new Date("2026-11-15T00:00:00.000Z"),
    });
    expect(reset.ok).toBe(true);
    if (reset.ok) {
      expect(reset.periodUsed).toBe(1);
      expect(reset.remaining).toBe(1);
    }

    expect(evaluateEmbeddingsAuthorization({ row: null }).ok).toBe(false);
    expect(
      evaluateEmbeddingsAuthorization({
        row: {
          organization_id: "org-1",
          is_active: false,
          monthly_limit: 10,
          period_start: "2026-11-01T00:00:00.000Z",
          period_used: 0,
        },
      }).ok,
    ).toBe(false);
  });

  it("falls back to the platform key when the org has no stored embeddings key", async () => {
    process.env.FLOWCFG_EMBEDDINGS_API_KEY = "sk-platform-fallback-test";
    vi.spyOn(orgHostKey, "resolveOrgEmbeddingsHostKey").mockResolvedValue(null);
    vi.spyOn(admin, "isSupabaseAdminConfigured").mockReturnValue(true);
    vi.spyOn(admin, "createAdminClient").mockReturnValue({
      from() {
        return {
          select() {
            return {
              eq() {
                return {
                  eq() {
                    return {
                      order() {
                        return {
                          limit() {
                            return {
                              maybeSingle: async () => ({ data: null, error: null }),
                            };
                          },
                        };
                      },
                    };
                  },
                };
              },
            };
          },
        };
      },
    } as never);
    const key = await resolveOrgEmbeddingsApiKey("org-without-host-key");
    expect(key).toBe("sk-platform-fallback-test");
    expect(isPlatformEmbeddingsApiKey(key ?? "")).toBe(true);
  });

  it("treats the platform env key as break-glass and ignores garbage prefixes", () => {
    process.env.FLOWCFG_EMBEDDINGS_API_KEY = "sk-platform-break-glass";
    expect(isPlatformEmbeddingsApiKey("sk-platform-break-glass")).toBe(true);
    expect(isPlatformEmbeddingsApiKey("emb_not-the-platform-key")).toBe(false);
    expect(isMissingEmbeddingsApiKeysTable({ code: "42P01", message: "relation embeddings_api_keys does not exist" })).toBe(
      true,
    );
  });

  it("requestFlowcfgEmbeddings sends an explicit org emb_ bearer when provided", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await requestFlowcfgEmbeddings(FIXTURE_RAW, { apiKey: "emb_org_test_key" });
    const call = fetchSpy.mock.calls.find(([input]) => String(input).includes("/v1/embed"));
    expect(call).toBeTruthy();
    const init = call![1] as RequestInit;
    expect(String((init.headers as Record<string, string>).Authorization)).toBe(
      "Bearer emb_org_test_key",
    );
    const body = JSON.parse(String(init.body)) as { model?: string };
    expect(body.model).toBeUndefined();
  });

  it("operator provision CLI covers create, keys, and companion commands", () => {
    const path = join(ROOT, "scripts/provision-org.mjs");
    expect(existsSync(path)).toBe(true);
    const src = readFileSync(path, "utf8");
    expect(src).toContain("embeddings_api_keys");
    expect(src).toContain("emb_");
    expect(src).toContain("agent_api_keys");
    expect(src).toContain("sk_");
    expect(src).toContain("Uncertain Systems");
    expect(src).toContain("organization_members");
    expect(src).toContain("cmdCreate");
    expect(src).toContain("cmdAddUser");
    expect(src).toContain("cmdSetBackend");
    expect(src).toContain("cmdSetEmbeddingsCap");
    expect(src).toContain("cmdSetEmbeddingsHostKey");
    expect(src).toContain("embeddings_host_api_key_ciphertext");
    expect(src).toContain("cmdRotateKey");
    expect(src).toContain("cmdRevoke");
    expect(src).toContain("ORG_SECRETS_ENCRYPTION_KEY");

    const apply = readFileSync(join(ROOT, "scripts/apply-migrations.mjs"), "utf8");
    expect(apply).toContain("supabase/upgrade");
    expect(apply).toContain("Applying upgrade");
  });
});
