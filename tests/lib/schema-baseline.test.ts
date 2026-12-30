import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { PublicTableName } from "@/lib/supabase/database.types";

const ROOT = join(__dirname, "../..");

const EXPECTED_TABLES: readonly PublicTableName[] = [
  "activity_editor_drafts",
  "agent_api_keys",
  "embedding_models",
  "embeddings_api_keys",
  "flow_links",
  "interface_tokens",
  "knowledge_regions",
  "lti_context_regions",
  "lti_launches",
  "lti_oidc_state",
  "lti_platforms",
  "lti_tool_keys",
  "mcp_oauth_authorization_codes",
  "mcp_oauth_clients",
  "mcp_oauth_tokens",
  "organization_guest_users",
  "organization_invites",
  "organization_members",
  "organizations",
  "profiles",
  "proof_of_work",
  "protocol_settings",
  "region_simulation_jobs",
  "session_embeddings",
  "sessions",
  "verify_flows",
];

describe("verification-only database schema baseline & upgrade contract", () => {
  it("keeps supabase/migrations/ to the single clean-start squashed baseline", () => {
    const entries = readdirSync(join(ROOT, "supabase/migrations")).filter((f) =>
      f.endsWith(".sql"),
    );
    expect(entries).toEqual([
      "20261128120000_baseline.sql",
      "20261214120000_integration_interfaces.sql",
      "20261216120000_proof_of_work_payload.sql",
      "20261216180000_session_v3_embedding_jobs.sql",
      "20261216200000_rename_unsys_model_seed.sql",
      "20261217120000_drop_xai_file_columns.sql",
      "20261230120000_activity_content_revision.sql",
      "20261230130000_problem_catalog_v2.sql",
    ]);
  });

  it("baseline defines all 26 active tables, privilege trigger, 2 storage buckets, and no dropped legacy tables/columns", () => {
    const sql = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );

    for (const table of EXPECTED_TABLES) {
      expect(sql, `missing table public.${table}`).toContain(`CREATE TABLE public.${table} (`);
    }

    expect(sql).not.toContain("CREATE TABLE public.blocks");
    expect(sql).not.toContain("CREATE TABLE public.workspaces");
    expect(sql).not.toContain("match_transcript_chunks");
    expect(sql).not.toContain("get_group_workspace_sessions");
    expect(sql).not.toContain("get_org_workspace_analytics");
    expect(sql).not.toContain("get_personal_workspace_analytics");
    expect(sql).not.toContain("chapter_map");
    expect(sql).not.toContain("planning_prompt");
    expect(sql).not.toContain("extra_lessons");
    expect(sql).not.toContain("extra_workspaces");
    expect(sql).not.toContain("token_tier");
    expect(sql).not.toContain("token_validity_expires_at");
    expect(sql).not.toContain("credit_ledger");
    expect(sql).not.toContain("pending_checkouts");
    expect(sql).not.toContain("credit_balance");
    expect(sql).not.toContain("stripe_customer_id");
    expect(sql).not.toContain("workos_user_id");
    expect(sql).not.toContain("workos_organization_id");
    expect(sql).toContain("CONSTRAINT embedding_models_family_check CHECK ((family = 'verify'::text))");

    for (const fn of [
      "public.accept_organization_invite",
      "public.acquire_region_simulation_job_lease",
      "public.handle_new_user",
      "public.is_admin_user",
      "public.prevent_privileged_profile_escalation",
    ]) {
      expect(sql, `missing function ${fn}`).toContain(fn);
    }

    expect(sql).toContain("idx_session_embeddings_owner_run_uidx");

    expect(sql).toContain("'org-logos'");
    expect(sql).toContain("'org-aesthetics'");
    expect(sql).toContain("'verify-flowcfg-v1-d96'");
  });

  it("ships transactional forward drop migration for existing staging/prod environments", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261128120000_drop_legacy_non_verification_schema.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("DROP TABLE IF EXISTS public.blocks CASCADE;");
    expect(sql).toContain("DROP TABLE IF EXISTS public.workspaces CASCADE;");
    expect(sql).toContain("DROP COLUMN IF EXISTS workspace_id");
    expect(sql).toContain("DROP COLUMN IF EXISTS block_id");
    expect(sql).toContain("DROP COLUMN IF EXISTS chapter_map");
    expect(sql).toContain("DROP COLUMN IF EXISTS probes");
    expect(sql).toContain("DROP COLUMN IF EXISTS planning_prompt");
    expect(sql).toContain("DROP EXTENSION IF EXISTS vector;");
  });

  it("ships an idempotent upgrade that adds embeddings_api_keys for existing databases", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261129120000_embeddings_api_keys.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.embeddings_api_keys");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("CREATE TABLE public.embeddings_api_keys (");
  });

  it("ships an additive upgrade for per-model vectors and region centroids", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261202190000_embedding_model_versions.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.session_embedding_vectors");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.knowledge_region_centroids");
    expect(sql).not.toMatch(/\b(DROP|TRUNCATE)\b|^\s*(DELETE|UPDATE)\b/m);
    expect(sql).not.toMatch(/ALTER TABLE (ONLY )?public\.(session_embeddings|knowledge_regions)\b/);
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("CREATE TABLE IF NOT EXISTS public.session_embedding_vectors");
    expect(baseline).toContain("CREATE TABLE IF NOT EXISTS public.knowledge_region_centroids");
  });

  it("ships an idempotent upgrade that drops leftover billing and office columns", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261129160000_drop_billing_office_schema.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("DROP TABLE IF EXISTS public.credit_ledger CASCADE;");
    expect(sql).toContain("DROP TABLE IF EXISTS public.pending_checkouts CASCADE;");
    expect(sql).toContain("DROP COLUMN IF EXISTS stripe_customer_id");
    expect(sql).toContain("DROP COLUMN IF EXISTS credit_balance");
    expect(sql).toContain("DROP COLUMN IF EXISTS workos_user_id");
    expect(sql).toContain("DROP COLUMN IF EXISTS workos_organization_id");
    expect(sql).not.toContain("Cannot modify stripe_customer_id");
    expect(sql).not.toContain("Cannot modify credit_balance");
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).not.toContain("CREATE TABLE public.credit_ledger");
    expect(baseline).not.toContain("CREATE TABLE public.pending_checkouts");
  });

  it("ships an idempotent upgrade that adds interface_tokens for existing databases", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261129140000_interface_tokens.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.interface_tokens");
    expect(sql).toContain("prepare_board");
    expect(sql).toContain("settings_preview");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("CREATE TABLE public.interface_tokens (");
  });

  it("ships an idempotent upgrade that locks embedding catalog tables to the service role", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261202220000_embedding_models_rls.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("ALTER TABLE public.embedding_models ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("ALTER TABLE public.session_embedding_vectors ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("ALTER TABLE public.knowledge_region_centroids ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("REVOKE ALL ON TABLE public.embedding_models FROM anon, authenticated");
    expect(sql).not.toContain("CREATE POLICY");
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("ALTER TABLE public.embedding_models ENABLE ROW LEVEL SECURITY");
    expect(baseline).toContain("REVOKE ALL ON TABLE public.embedding_models FROM anon, authenticated");
  });

  it("ships an idempotent upgrade that drops unused org OpenRouter key columns", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261202221000_drop_organization_openrouter_key.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("DROP COLUMN IF EXISTS openrouter_api_key_ciphertext");
    expect(sql).toContain("DROP COLUMN IF EXISTS openrouter_api_key_last_four");
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).not.toContain("openrouter_api_key_ciphertext");
    expect(baseline).not.toContain("openrouter_api_key_last_four");
  });

  it("ships an additive upgrade for study_code and require_study_code", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261204120000_study_code_and_require_study_code.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS study_code text");
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS require_study_code boolean");
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("study_code text");
    expect(baseline).toContain("require_study_code boolean");
  });

  it("ships an additive upgrade for proof_of_work.pow_catalog_version", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261204160000_pow_catalog_version.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS pow_catalog_version text");
    expect(sql).toContain("DEFAULT 'pow-v1'");
    expect(sql).not.toMatch(/\b(DROP|TRUNCATE)\b|^\s*(DELETE|UPDATE)\b/m);
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("pow_catalog_version text DEFAULT 'pow-v1'");
  });

  it("ships an idempotent upgrade that adds activity_editor_drafts", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261214180000_activity_editor_drafts.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.activity_editor_drafts");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("CREATE TABLE public.activity_editor_drafts (");
  });

  it("ships an additive upgrade for verify_flows.commands", () => {
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261213120000_protocol_commands.sql",
    );
    expect(existsSync(upgradePath)).toBe(true);
    const sql = readFileSync(upgradePath, "utf8");
    expect(sql).toContain("BEGIN;");
    expect(sql).toContain("COMMIT;");
    expect(sql).toContain("ADD COLUMN IF NOT EXISTS commands jsonb");
    expect(sql).not.toMatch(/\b(DROP|TRUNCATE)\b|^\s*(DELETE|UPDATE)\b/m);
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("commands jsonb");
  });

  it("ships additive M1 for proof_of_work.payload and nullable xai_file_id", () => {
    const migrationPath = join(
      ROOT,
      "supabase/migrations/20261216120000_proof_of_work_payload.sql",
    );
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261216120000_proof_of_work_payload.sql",
    );
    expect(existsSync(migrationPath)).toBe(true);
    expect(existsSync(upgradePath)).toBe(true);
    for (const sqlPath of [migrationPath, upgradePath]) {
      const sql = readFileSync(sqlPath, "utf8");
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS payload jsonb");
      expect(sql).toContain("ALTER COLUMN xai_file_id DROP NOT NULL");
      expect(sql).toContain("ALTER COLUMN file_name SET DEFAULT");
      expect(sql).toContain("ALTER COLUMN mime_type SET DEFAULT");
      expect(sql).toContain("ALTER COLUMN file_size SET DEFAULT");
      expect(sql).not.toContain("DROP COLUMN");
      expect(sql).not.toContain("DROP TABLE");
    }
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("payload jsonb");
  });

  it("drops leftover proof_of_work xAI file columns", () => {
    const migrationPath = join(
      ROOT,
      "supabase/migrations/20261217120000_drop_xai_file_columns.sql",
    );
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261217120000_drop_xai_file_columns.sql",
    );
    expect(existsSync(migrationPath)).toBe(true);
    expect(existsSync(upgradePath)).toBe(true);
    for (const sqlPath of [migrationPath, upgradePath]) {
      const sql = readFileSync(sqlPath, "utf8");
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
      expect(sql).toContain("DROP COLUMN IF EXISTS xai_file_id");
      expect(sql).toContain("DROP COLUMN IF EXISTS xai_collection_id");
      expect(sql).toContain("DROP COLUMN IF EXISTS xai_collection_name");
      expect(sql).toContain("DROP COLUMN IF EXISTS xai_collection_status");
      expect(sql).toContain("DROP COLUMN IF EXISTS xai_collection_error");
      expect(sql).not.toContain("DROP TABLE public.organizations");
      expect(sql).not.toContain("CREATE TABLE IF NOT EXISTS public.protocol_files");
      expect(sql).not.toContain("DROP TABLE public.proof_of_work");
      expect(sql).not.toMatch(/DELETE FROM public\.proof_of_work/i);
    }
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).not.toContain("CREATE TABLE public.protocol_files (");
    expect(baseline).not.toMatch(/proof_of_work[\s\S]{0,800}xai_file_id/);
  });

  it("ships additive v3 embedding jobs, per-model embeddings, and stored host distances", () => {
    const migrationPath = join(
      ROOT,
      "supabase/migrations/20261216180000_session_v3_embedding_jobs.sql",
    );
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261216180000_session_v3_embedding_jobs.sql",
    );
    expect(existsSync(migrationPath)).toBe(true);
    expect(existsSync(upgradePath)).toBe(true);
    for (const sqlPath of [migrationPath, upgradePath]) {
      const sql = readFileSync(sqlPath, "utf8");
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS embeddings_problem_id text");
      expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.session_embedding_jobs");
      expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.session_model_embeddings");
      expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.session_reference_distances");
      expect(sql).toContain("flowcfg-v3-skill-d96");
      expect(sql).toContain("flowcfg-v3-aiuse-d96");
      expect(sql).toContain("uncertainty_tree");
      expect(sql).toContain("reference_embeddings_sent");
      expect(sql).toContain("reference_embeddings_returned");
      expect(sql).toContain("problem_snapshot");
      expect(sql).not.toMatch(/\bDROP TABLE\b|\bDROP COLUMN\b|\bTRUNCATE\b|^\s*RENAME\b/m);
      expect(sql.toLowerCase()).not.toContain("reference solutions");
    }
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("CREATE TABLE IF NOT EXISTS public.session_embedding_jobs");
    expect(baseline).toContain("embeddings_problem_id text");
    expect(baseline).toContain("session_model_embeddings");
    expect(baseline).toContain("session_reference_distances");
  });

  it("ships an idempotent rename of verify_flows.answers_model_seed to unsys_model_seed", () => {
    const migrationPath = join(
      ROOT,
      "supabase/migrations/20261216200000_rename_unsys_model_seed.sql",
    );
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261216200000_rename_unsys_model_seed.sql",
    );
    expect(existsSync(migrationPath)).toBe(true);
    expect(existsSync(upgradePath)).toBe(true);
    for (const sqlPath of [migrationPath, upgradePath]) {
      const sql = readFileSync(sqlPath, "utf8");
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
      expect(sql).toContain("RENAME COLUMN answers_model_seed TO unsys_model_seed");
      expect(sql).toContain("column_name = 'answers_model_seed'");
      expect(sql).toContain("column_name = 'unsys_model_seed'");
      expect(sql).toContain("COMMENT ON COLUMN public.verify_flows.unsys_model_seed");
    }
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("unsys_model_seed jsonb");
    expect(baseline).toContain("COMMENT ON COLUMN public.verify_flows.unsys_model_seed");
    expect(baseline).not.toContain("answers_model_seed");
  });

  it("ships an additive upgrade for verify_flows.content_revision", () => {
    const migrationPath = join(
      ROOT,
      "supabase/migrations/20261230120000_activity_content_revision.sql",
    );
    const upgradePath = join(
      ROOT,
      "supabase/upgrade/20261230120000_activity_content_revision.sql",
    );
    expect(existsSync(migrationPath)).toBe(true);
    expect(existsSync(upgradePath)).toBe(true);
    for (const sqlPath of [migrationPath, upgradePath]) {
      const sql = readFileSync(sqlPath, "utf8");
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS content_revision integer");
      expect(sql).not.toMatch(/\bDROP TABLE\b|\bDROP COLUMN\b|\bTRUNCATE\b/);
    }
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("content_revision integer DEFAULT 1 NOT NULL");
    expect(baseline).toContain("COMMENT ON COLUMN public.verify_flows.content_revision");
  });

  it("ships additive problem catalog v2 columns for host keys, mirrors, and session pins", () => {
    const migrationPath = join(ROOT, "supabase/migrations/20261230130000_problem_catalog_v2.sql");
    const upgradePath = join(ROOT, "supabase/upgrade/20261230130000_problem_catalog_v2.sql");
    expect(existsSync(migrationPath)).toBe(true);
    expect(existsSync(upgradePath)).toBe(true);
    for (const sqlPath of [migrationPath, upgradePath]) {
      const sql = readFileSync(sqlPath, "utf8");
      expect(sql).toContain("BEGIN;");
      expect(sql).toContain("COMMIT;");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS embeddings_host_api_key_ciphertext text");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS embeddings_host_api_key_last_four text");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS embeddings_host_org_id text");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS embeddings_problem_version integer");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS embeddings_tags text[]");
      expect(sql).toContain("ADD COLUMN IF NOT EXISTS embeddings_starting_canvas jsonb");
      expect(sql).toContain("sessions_embeddings_problem_idx");
      expect(sql).not.toContain("DROP TABLE");
      expect(sql).not.toContain("DROP COLUMN");
    }
    const baseline = readFileSync(
      join(ROOT, "supabase/migrations/20261128120000_baseline.sql"),
      "utf8",
    );
    expect(baseline).toContain("embeddings_host_api_key_ciphertext text");
    expect(baseline).toContain("embeddings_tags text[] DEFAULT '{}'::text[] NOT NULL");
    expect(baseline).toContain("CREATE INDEX sessions_embeddings_problem_idx");
  });
});
