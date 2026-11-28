import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EMBEDDING_MODELS_V1,
  embeddingModelIdForFamily,
  FLOW_EMBEDDING_ALGORITHM_V1,
  parseSessionKind,
  parseSessionResult,
  SESSION_KINDS,
  VERIFY_EMBEDDING_MODEL_ID,
} from "@/lib/core-data-model";

const ROOT = join(__dirname, "../..");

describe("core data model contract", () => {
  it("registers the verification embedding family on the shared algorithm", () => {
    expect(EMBEDDING_MODELS_V1.map((row) => row.family)).toEqual(["verify"]);
    expect(EMBEDDING_MODELS_V1.every((row) => row.algorithmId === FLOW_EMBEDDING_ALGORITHM_V1)).toBe(
      true,
    );
    expect(embeddingModelIdForFamily("verify")).toBe(VERIFY_EMBEDDING_MODEL_ID);
    expect(VERIFY_EMBEDDING_MODEL_ID).toBe("verify-flowcfg-v1-d96");
    expect(SESSION_KINDS).toEqual(["verify"]);
  });

  it("parses Verify session results and rejects retired kinds", () => {
    expect(
      parseSessionResult({
        kind: "verify",
        projectedPolicy: { sequence: ["r1"], steps: 1, excess: 1, distance: 2 },
        knowledgeRegionId: "region-1",
      })?.kind,
    ).toBe("verify");
    expect(parseSessionResult({ kind: "learn" })).toBeNull();
    expect(parseSessionResult({ kind: "calibrate" })).toBeNull();
    expect(parseSessionResult({ kind: "solve" })).toBeNull();
    expect(parseSessionKind("learn")).toBeNull();
    expect(parseSessionKind("solve")).toBeNull();
    expect(parseSessionKind("verify")).toBe("verify");
  });

  it("keeps the contract document next to the types", () => {
    const path = join(ROOT, "docs/core-data-model.md");
    expect(existsSync(path)).toBe(true);
    const doc = readFileSync(path, "utf8");
    expect(doc).toContain("Embeddable Knowledge Verification Protocols");
    expect(doc).toContain("The Protocol Challenge");
    expect(doc).toContain("raw corpus");
    expect(doc).not.toContain("two product flows");
  });

  it("foundation migration registers models, session result columns, and drops empty leftover tables", () => {
    const sql = readFileSync(
      join(ROOT, "supabase/archive/migrations-pre-20261128/20261025200000_core_data_model_foundation.sql"),
      "utf8",
    );
    expect(sql).toContain("create table if not exists public.embedding_models");
    expect(sql).toContain("learn-flowcfg-v1-d96");
    expect(sql).toContain("add column if not exists field_model jsonb");
    expect(sql).toContain("add column if not exists result jsonb");
    expect(sql).toContain("drop table if exists public.partners cascade");
    expect(sql).toContain("drop table if exists public.user_solana_wallets cascade");
    expect(sql).not.toContain("drop table if exists public.workspace_proof_of_work");
    expect(sql).not.toContain("drop table if exists public.sessions");
  });

  it("adds owner-scoped Solve flows and session/region foreign keys", () => {
    const sql = readFileSync(
      join(ROOT, "supabase/archive/migrations-pre-20261128/20261030200000_solve_flows.sql"),
      "utf8",
    );
    expect(sql).toContain("create table if not exists public.solve_flows");
    expect(sql).toContain("owner_user_id uuid not null references auth.users(id)");
    expect(sql).toContain("add column if not exists solve_flow_id uuid");
    expect(sql).toContain("sessions_solve_flow_id_fkey");
    expect(sql).toContain("knowledge_regions_solve_flow_id_fkey");
    expect(sql).toContain("'solve'::text");
    expect(sql).toContain("solve-flowcfg-v1-d96");
  });

  it("drops retired AYCL shop tables and Stripe Connect payout columns", () => {
    const sql = readFileSync(
      join(ROOT, "supabase/archive/migrations-pre-20261128/20261110120000_drop_learning_map_shop_payouts.sql"),
      "utf8",
    );
    expect(sql).toContain("drop table if exists public.aycl_purchases cascade");
    expect(sql).toContain("drop table if exists public.aycl_complimentary_links cascade");
    expect(sql).toContain("drop column if exists is_all_you_can_learn");
    expect(sql).toContain("drop column if exists aycl_category");
    expect(sql).toContain("drop column if exists stripe_connect_account_id");
    expect(sql).toContain("drop column if exists stripe_connect_charges_enabled");
    expect(sql).not.toContain("drop table if exists public.workspaces");
    expect(sql).not.toContain("drop table if exists public.blocks");
    expect(sql).not.toContain("drop table if exists public.sessions");
    expect(sql).not.toContain("drop table if exists public.credit_ledger");
  });

  it("stripe webhook handles credit packs only and ignores legacy checkouts", () => {
    const webhook = readFileSync(join(ROOT, "app/api/stripe/webhook/route.ts"), "utf8");
    expect(webhook).toContain("isCreditPackSkuId");
    expect(webhook).toContain("grantCreditPack");
    expect(webhook).not.toContain("fulfillAyclPurchase");
  });
});
