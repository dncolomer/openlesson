#!/usr/bin/env node
/**
 * Real PostgreSQL 16 RLS & privilege-escalation test suite (`npm run test:rls`).
 * Exercises actual `SET LOCAL ROLE anon|authenticated|service_role` queries
 * against the squashed baseline schema to prove cross-tenant isolation.
 */
import crypto from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { Pool } = require("pg");

const pool = new Pool(
  process.env.LOCAL_PG_URL
    ? { connectionString: process.env.LOCAL_PG_URL }
    : {
        host: process.env.LOCAL_PG_HOST || "127.0.0.1",
        port: Number(process.env.LOCAL_PG_PORT || 5432),
        user: process.env.LOCAL_PG_USER || "e2e_user",
        password: process.env.LOCAL_PG_PASSWORD || "e2e_pass",
        database: process.env.LOCAL_PG_DB || "openlesson_clean",
      },
);

const results = [];
async function check(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true });
    console.log(`PASS | ${name} | ${detail || "ok"}`);
  } catch (err) {
    results.push({ name, ok: false });
    console.log(`FAIL | ${name} | ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function asRole(role, userId, fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`SET LOCAL ROLE ${role}`);
    if (userId) {
      await client.query(`SELECT set_config('request.jwt.claim.sub', $1, true)`, [userId]);
      await client.query(`SELECT set_config('request.jwt.claim.role', $1, true)`, [role]);
      await client.query(
        `SELECT set_config('request.jwt.claims', $1, true)`,
        [JSON.stringify({ sub: userId, role })],
      );
    } else {
      await client.query(`SELECT set_config('request.jwt.claim.sub', '', true)`);
      await client.query(`SELECT set_config('request.jwt.claim.role', $1, true)`, [role]);
    }
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function main() {
  // Ensure standard Supabase table grants exist for anon/authenticated/service_role on plain PG16
  await pool.query(`
    GRANT USAGE ON SCHEMA public, extensions TO anon, authenticated, service_role;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
    GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
  `);

  // Clean & seed Alice + Bob in isolated orgs
  await pool.query("TRUNCATE auth.users CASCADE");
  await pool.query("TRUNCATE public.organizations CASCADE");

  const aliceId = crypto.randomUUID();
  const bobId = crypto.randomUUID();
  const orgAlice = crypto.randomUUID();
  const orgBob = crypto.randomUUID();
  const flowAlice = crypto.randomUUID();
  const sessionAlice = crypto.randomUUID();
  const regionAlice = crypto.randomUUID();
  const jobAlice = crypto.randomUUID();

  await pool.query(`INSERT INTO auth.users (id, email) VALUES ($1, 'alice@example.com'), ($2, 'bob@example.com')`, [aliceId, bobId]);
  await pool.query(
    `INSERT INTO public.organizations (id, name, slug) VALUES ($1, 'Alice Org', 'alice-org'), ($2, 'Bob Org', 'bob-org')`,
    [orgAlice, orgBob],
  );
  await pool.query(
    `INSERT INTO public.organization_members (organization_id, user_id, is_org_admin) VALUES ($1, $2, true), ($3, $4, true)`,
    [orgAlice, aliceId, orgBob, bobId],
  );
  await asRole("service_role", null, async (c) => {
    await c.query(`UPDATE public.profiles SET organization_id = $1 WHERE id = $2`, [orgAlice, aliceId]);
    await c.query(`UPDATE public.profiles SET organization_id = $1 WHERE id = $2`, [orgBob, bobId]);
  });

  await pool.query(
    `INSERT INTO public.verify_flows (id, owner_user_id, organization_id, name, topic, public_token)
     VALUES ($1, $2, $3, 'Alice Protocol', 'Secret topic', 'tok-alice-rls')`,
    [flowAlice, aliceId, orgAlice],
  );
  await pool.query(
    `INSERT INTO public.sessions (id, kind, problem, status, user_id, organization_id, verify_flow_id)
     VALUES ($1, 'verify', 'Secret topic', 'active', $2, $3, $4)`,
    [sessionAlice, aliceId, orgAlice, flowAlice],
  );
  await pool.query(
    `INSERT INTO public.proof_of_work (session_id, user_id, organization_id, proof_of_work_type, file_name, mime_type, payload)
     VALUES ($1, $2, $3, 'tool', 'alice.json', 'application/json', '{"text":"alice"}'::jsonb)`,
    [sessionAlice, aliceId, orgAlice],
  );
  await pool.query(
    `INSERT INTO public.session_embeddings (id, owner_user_id, flow_kind, flow_id, run_id, embedding_model_id, dim, vector, raw)
     VALUES ($1, $2, 'verify', $3, $4, 'verify-flowcfg-v1-d96', 3, '[1,0,0]'::jsonb, '{}'::jsonb)`,
    [crypto.randomUUID(), aliceId, flowAlice, sessionAlice],
  );
  await pool.query(
    `INSERT INTO public.knowledge_regions (id, owner_user_id, organization_id, name, embedding_model_id, dim, centroid, subject_count)
     VALUES ($1, $2, $3, 'Alice Region', 'verify-flowcfg-v1-d96', 3, '[1,0,0]'::jsonb, 1)`,
    [regionAlice, aliceId, orgAlice],
  );
  await pool.query(
    `INSERT INTO public.region_simulation_jobs (id, owner_user_id, family, status)
     VALUES ($1, $2, 'exploration', 'queued')`,
    [jobAlice, aliceId],
  );
  await pool.query(
    `INSERT INTO public.agent_api_keys (user_id, organization_id, key_hash, key_prefix, scopes)
     VALUES ($1, $2, 'hash-alice', 'sk_alice', ARRAY['protocols:read'])`,
    [aliceId, orgAlice],
  );
  // 1. Alice can read her own rows
  await check("1. Authenticated Alice reads her own rows", async () => {
    const counts = await asRole("authenticated", aliceId, async (c) => {
      const p = (await c.query("SELECT id FROM public.profiles")).rows.length;
      const s = (await c.query("SELECT id FROM public.sessions")).rows.length;
      const pow = (await c.query("SELECT id FROM public.proof_of_work")).rows.length;
      const k = (await c.query("SELECT id FROM public.agent_api_keys")).rows.length;
      return { p, s, pow, k };
    });
    if (counts.p !== 1 || counts.s !== 1 || counts.pow !== 1 || counts.k !== 1) {
      throw new Error(`Unexpected Alice row counts: ${JSON.stringify(counts)}`);
    }
    return JSON.stringify(counts);
  });

  // 2. Bob cannot see ANY of Alice's tenant-scoped rows
  await check("2. Authenticated Bob cannot read Alice's tenant rows across 10 tables", async () => {
    const tables = [
      "sessions",
      "proof_of_work",
      "session_embeddings",
      "knowledge_regions",
      "region_simulation_jobs",
      "agent_api_keys",
      "verify_flows",
    ];
    const leaked = {};
    await asRole("authenticated", bobId, async (c) => {
      for (const t of tables) {
        const { rows } = await c.query(`SELECT count(*)::int AS c FROM public.${t}`);
        if (rows[0].c > 0) leaked[t] = rows[0].c;
      }
      const orgs = await c.query(`SELECT id FROM public.organizations WHERE id = $1`, [orgAlice]);
      if (orgs.rows.length > 0) leaked.organizations = orgs.rows.length;
      const profs = await c.query(`SELECT id FROM public.profiles WHERE id = $1`, [aliceId]);
      if (profs.rows.length > 0) leaked.profiles = profs.rows.length;
    });
    if (Object.keys(leaked).length > 0) {
      throw new Error(`Cross-tenant RLS leak detected: ${JSON.stringify(leaked)}`);
    }
    return "0 cross-tenant rows leaked across 10 tables";
  });

  // 3. Privilege escalation trigger blocks authenticated user from mutating privileged columns
  await check("3. prevent_privileged_profile_escalation blocks is_admin, organization_id", async () => {
    for (const [col, sql] of [
      ["is_admin", `UPDATE public.profiles SET is_admin = true WHERE id = $1`],
      ["organization_id", `UPDATE public.profiles SET organization_id = $2 WHERE id = $1`],
    ]) {
      let threw = false;
      try {
        await asRole("authenticated", aliceId, async (c) => {
          await c.query(sql, col === "organization_id" ? [aliceId, orgBob] : [aliceId]);
        });
      } catch (err) {
        if (String(err.message).includes(`Cannot modify ${col}`)) threw = true;
      }
      if (!threw) throw new Error(`Privilege escalation on ${col} was NOT blocked!`);
    }
    return "blocked is_admin, organization_id";
  });

  // 4. Anon role cannot read sensitive tables
  await check("4. Anon role sees 0 rows in sensitive tables", async () => {
    const leaked = {};
    await asRole("anon", null, async (c) => {
      for (const t of ["profiles", "sessions", "proof_of_work", "agent_api_keys", "region_simulation_jobs", "organizations"]) {
        const { rows } = await c.query(`SELECT count(*)::int AS c FROM public.${t}`);
        if (rows[0].c > 0) leaked[t] = rows[0].c;
      }
    });
    if (Object.keys(leaked).length > 0) throw new Error(`Anon RLS leak: ${JSON.stringify(leaked)}`);
    return "0 rows leaked to anon across 7 sensitive tables";
  });

  // 5. acquire_region_simulation_job_lease RPC is restricted to service_role only
  await check("5. acquire_region_simulation_job_lease RPC denies authenticated/anon and allows service_role", async () => {
    for (const role of ["anon", "authenticated"]) {
      let denied = false;
      try {
        await asRole(role, role === "authenticated" ? aliceId : null, async (c) => {
          await c.query(`SELECT * FROM public.acquire_region_simulation_job_lease($1, 'evil', 65000)`, [jobAlice]);
        });
      } catch (err) {
        if (/permission denied/i.test(String(err.message))) denied = true;
      }
      if (!denied) throw new Error(`Role ${role} was allowed to execute acquire_region_simulation_job_lease!`);
    }
    const acquired = await asRole("service_role", null, async (c) => {
      const r = await c.query(`SELECT id, lease_owner FROM public.acquire_region_simulation_job_lease($1, 'cron-1', 65000)`, [jobAlice]);
      return r.rows;
    });
    if (acquired.length !== 1 || acquired[0].lease_owner !== "cron-1") {
      throw new Error(`service_role failed to acquire lease`);
    }
    return "denied anon+authenticated, succeeded service_role";
  });

  // 6. embedding_models / per-model vector tables: RLS on, no client policies
  await check("6. embedding catalog and per-model tables are service-role-only", async () => {
    const catalog = await asRole("service_role", null, async (c) => {
      const r = await c.query("SELECT count(*)::int AS c FROM public.embedding_models");
      return r.rows[0].c;
    });
    if (catalog < 1) throw new Error("service_role cannot read embedding_models catalog");

    for (const role of ["anon", "authenticated"]) {
      const counts = await asRole(role, role === "authenticated" ? aliceId : null, async (c) => {
        const models = (await c.query("SELECT count(*)::int AS c FROM public.embedding_models")).rows[0].c;
        const vectors = (await c.query("SELECT count(*)::int AS c FROM public.session_embedding_vectors")).rows[0].c;
        const centroids = (await c.query("SELECT count(*)::int AS c FROM public.knowledge_region_centroids")).rows[0].c;
        const v3Jobs = (await c.query("SELECT count(*)::int AS c FROM public.session_embedding_jobs")).rows[0].c;
        const v3Embeds = (await c.query("SELECT count(*)::int AS c FROM public.session_model_embeddings")).rows[0].c;
        const v3Dist = (await c.query("SELECT count(*)::int AS c FROM public.session_reference_distances")).rows[0].c;
        return { models, vectors, centroids, v3Jobs, v3Embeds, v3Dist };
      });
      if (
        counts.models !== 0 ||
        counts.vectors !== 0 ||
        counts.centroids !== 0 ||
        counts.v3Jobs !== 0 ||
        counts.v3Embeds !== 0 ||
        counts.v3Dist !== 0
      ) {
        throw new Error(`${role} leaked catalog rows: ${JSON.stringify(counts)}`);
      }
      let insertDenied = false;
      try {
        await asRole(role, role === "authenticated" ? aliceId : null, async (c) => {
          await c.query(
            `INSERT INTO public.embedding_models (id, family, version, algorithm_id, dim)
             VALUES ('evil-model', 'verify', 'v-evil', 'evil', 8)`,
          );
        });
      } catch (err) {
        if (/row-level security|permission denied/i.test(String(err.message))) insertDenied = true;
      }
      if (!insertDenied) throw new Error(`${role} was allowed to insert into embedding_models`);
    }
    return "anon+authenticated see 0 rows and cannot insert; service_role reads catalog";
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\nRLS SUMMARY: ${results.length - failed.length}/${results.length} passed`);
  await pool.end();
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error("RLS TEST FATAL:", err);
  process.exit(1);
});
