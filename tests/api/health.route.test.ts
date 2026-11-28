import { describe, expect, it } from "vitest";
import { getPublicEnv } from "@/lib/env.public";
import { getServerEnv, validateProductionEnv } from "@/lib/env";
import { GET } from "@/app/api/health/route";

describe("env schema & /api/health", () => {
  it("normalizes blank env strings to undefined", () => {
    const pub = getPublicEnv({
      NEXT_PUBLIC_APP_URL: "  ",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    });
    expect(pub.NEXT_PUBLIC_APP_URL).toBeUndefined();
    expect(pub.NEXT_PUBLIC_SUPABASE_URL).toBe("https://example.supabase.co");
    expect(getServerEnv({ NODE_ENV: "test" }).NODE_ENV).toBe("test");
  });

  it("reports missing required production keys without leaking secret values", () => {
    const result = validateProductionEnv({
      NODE_ENV: "test",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "super-secret-value-never-expose",
    });
    expect(result.ok).toBe(false);
    expect(result.missing).toContain("ORG_SECRETS_ENCRYPTION_KEY");
    expect(JSON.stringify(result)).not.toContain("super-secret-value-never-expose");
  });

  it("GET /api/health returns 200 JSON without exposing secrets", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(typeof body.timestamp).toBe("string");
    expect(JSON.stringify(body)).not.toContain("sk-test-flowcfg");
  });
});
