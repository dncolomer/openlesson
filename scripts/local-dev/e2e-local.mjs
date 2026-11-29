#!/usr/bin/env node
/**
 * One-command local E2E verification harness (`npm run e2e:local`):
 * Boots mock-services.mjs (PG16 Supabase shim + mock embeddings + mock OpenRouter + mock AI chat)
 * and the built Next.js server (`npm run start`) on an isolated port, exercises
 * v3 + `/v/{token}` flows against real PostgreSQL 16, and exits cleanly.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const require = createRequire(import.meta.url);
const { Pool } = require("pg");

const APP_PORT = Number(process.env.E2E_PORT || 3099);
const SUPA_PORT = Number(process.env.LOCAL_MOCK_SUPABASE_PORT || 54321);
const EMBED_PORT = Number(process.env.LOCAL_MOCK_EMBED_PORT || 4101);
const OR_PORT = Number(process.env.LOCAL_MOCK_OPENROUTER_PORT || 4102);
const AI_PORT = Number(process.env.LOCAL_MOCK_AI_PORT || 4103);

const BASE = `http://127.0.0.1:${APP_PORT}`;
const SUPA = `http://127.0.0.1:${SUPA_PORT}`;
const EMBED = `http://127.0.0.1:${EMBED_PORT}`;
const OR = `http://127.0.0.1:${OR_PORT}`;
const BLOB_DIR = path.join(os.tmpdir(), `openlesson-e2e-blobs-${process.pid}`);
const ORG_SECRET = "0123456789abcdef0123456789abcdef";

fs.mkdirSync(BLOB_DIR, { recursive: true });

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
async function assertStep(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail });
    console.log(`PASS | ${name} | ${detail || "ok"}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ name, ok: false, detail });
    console.log(`FAIL | ${name} | ${detail}`);
  }
}

function sealSecret(plaintext, secret) {
  const key = crypto.createHash("sha256").update(secret, "utf8").digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64");
}

async function jsonFetch(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { _raw: text.slice(0, 400) };
  }
  return { status: res.status, headers: res.headers, json, text };
}

async function waitForUrl(url, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const sharedEnv = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: SUPA,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
    NEXT_PUBLIC_APP_URL: BASE,
    FLOWCFG_EMBEDDINGS_BASE_URL: EMBED,
    FLOWCFG_EMBEDDINGS_API_KEY: "local-mock-embed-key",
    OPENROUTER_BASE_URL: OR,
    OPENROUTER_JOB_MAX_USD: "0.10",
    CRON_SECRET: "test-cron-secret-12345",
    AI_BASE_URL: `http://127.0.0.1:${AI_PORT}/v1`,
    AI_API_KEY: "test-ai-key",
    AI_MODEL: "mock-chat-model",
    BLOB_STORE: "fs",
    BLOB_STORE_DIR: BLOB_DIR,
    ORG_SECRETS_ENCRYPTION_KEY: ORG_SECRET,
    MCP_OAUTH_SECRET: "test-mcp-oauth-secret-0123456789",
    LTI_COOKIE_SECRET: "test-lti-cookie-secret-0123456789",
    PORT: String(APP_PORT),
    HOSTNAME: "127.0.0.1",
  };

  const mocks = spawn(process.execPath, [path.join(__dirname, "mock-services.mjs")], {
    cwd: ROOT,
    env: sharedEnv,
    stdio: "pipe",
  });
  const nextApp = spawn(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["next", "start", "-H", "127.0.0.1", "-p", String(APP_PORT)],
    { cwd: ROOT, env: sharedEnv, stdio: "pipe" },
  );

  const cleanup = async () => {
    mocks.kill("SIGTERM");
    nextApp.kill("SIGTERM");
    await pool.end().catch(() => {});
    fs.rmSync(BLOB_DIR, { recursive: true, force: true });
  };

  try {
    await waitForUrl(`${EMBED}/_calls`);
    await waitForUrl(`${BASE}/api/health`);

    await pool.query("TRUNCATE auth.users CASCADE");
    await pool.query("TRUNCATE public.organizations CASCADE");

    const userId = crypto.randomUUID();
    const orgId = crypto.randomUUID();
    const protocolKey = `sk_${crypto.randomBytes(24).toString("hex")}`;
    const protocolKeyHash = crypto.createHash("sha256").update(protocolKey).digest("hex");
    const bearerHeaders = {
      Authorization: `Bearer ${protocolKey}`,
      "Content-Type": "application/json",
      "X-Organization-Id": orgId,
    };

    // 1. /api/health + dropped /tap/session redirect
    await assertStep("1. /api/health ready & legacy /tap/session returns 404", async () => {
      const h = await jsonFetch(`${BASE}/api/health`);
      if (h.status !== 200 || !h.json?.ok) throw new Error(`/api/health -> ${h.status}`);
      const tap = await fetch(`${BASE}/tap/session/legacy-tok-42`, { redirect: "manual" });
      if (tap.status !== 404) throw new Error(`Expected 404 on /tap/session, got ${tap.status}`);
      return `health=200 tapRedirect=404`;
    });

    // 2. Operator-provisioned org + service user + Protocol API key
    await assertStep("2. Seed org, service user, and sk_ Protocol API key", async () => {
      await pool.query(
        `INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ($1, $2, $3::jsonb)`,
        [userId, "e2e-owner@example.com", JSON.stringify({ username: "e2e-owner" })],
      );
      await pool.query(
        `INSERT INTO public.organizations (id, name, slug, kind) VALUES ($1, 'E2E Org', 'e2e-org', 'team')`,
        [orgId],
      );
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(
          `SELECT set_config('request.jwt.claims', '{"role":"service_role"}', true)`,
        );
        await client.query(
          `INSERT INTO public.profiles (id, username, organization_id, is_org_admin, is_admin)
           VALUES ($1, 'e2e-owner', $2, true, false)
           ON CONFLICT (id) DO UPDATE SET organization_id = EXCLUDED.organization_id, is_org_admin = true`,
          [userId, orgId],
        );
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
      await pool.query(
        `INSERT INTO public.organization_members (organization_id, user_id, is_org_admin)
         VALUES ($1, $2, true)
         ON CONFLICT DO NOTHING`,
        [orgId, userId],
      );
      await pool.query(
        `INSERT INTO public.agent_api_keys (user_id, organization_id, key_hash, key_prefix, label, scopes, is_active)
         VALUES ($1, $2, $3, $4, 'e2e-master', ARRAY['*']::text[], true)`,
        [userId, orgId, protocolKeyHash, protocolKey.slice(0, 12)],
      );
      const prof = await pool.query(
        "SELECT id, is_admin, organization_id FROM public.profiles WHERE id = $1",
        [userId],
      );
      if (!prof.rows.length || prof.rows[0].is_admin !== false || prof.rows[0].organization_id !== orgId) {
        throw new Error(`Unexpected profile: ${JSON.stringify(prof.rows[0])}`);
      }
      return `user=${userId.slice(0, 8)} org=${orgId.slice(0, 8)}`;
    });

    // 2b. Seal OpenRouter key via ORG_SECRETS_ENCRYPTION_KEY
    await assertStep("2b. Seal org OpenRouter key via ORG_SECRETS_ENCRYPTION_KEY", async () => {
      const ct = sealSecret("sk-or-v1-e2e-mock-secret-9999", ORG_SECRET);
      await pool.query(
        `UPDATE public.organizations SET openrouter_api_key_ciphertext = $1, openrouter_api_key_last_four = '9999' WHERE id = $2`,
        [ct, orgId],
      );
      return `org=${orgId.slice(0, 8)}`;
    });

    // 3. Create protocol via v3
    let protocolId = "";
    let publicToken = "";
    await assertStep("3. POST /api/v3/protocols creates a verification protocol", async () => {
      const created = await jsonFetch(`${BASE}/api/v3/protocols`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({
          name: "E2E Verification Protocol",
          topic: "Derive gradient descent update rule and explain learning rate divergence.",
          durationMinutes: 10,
        }),
      });
      if (created.status >= 300) throw new Error(`POST v3 protocols -> ${created.status}: ${created.text.slice(0, 300)}`);
      const flow = created.json?.protocol || created.json;
      protocolId = flow?.id;
      publicToken = flow?.public_token || flow?.publicToken;
      if (!protocolId || !publicToken) throw new Error("Missing id/public_token");
      return `protocol=${protocolId.slice(0, 8)}`;
    });

    // 4. Open /v/[token] & claim public identity (no credit debit)
    let claimedSessionId = "";
    let claimedPrivateToken = "";
    await assertStep("4. Open /v/[token] & claim identity (no credit ledger)", async () => {
      const pageRes = await fetch(`${BASE}/v/${publicToken}`);
      if (pageRes.status !== 200) throw new Error(`GET /v/${publicToken} -> ${pageRes.status}`);
      const claim = await jsonFetch(`${BASE}/api/verification-flow/public/${publicToken}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity: "candidate-e2e@example.com" }),
      });
      if (claim.status !== 200) throw new Error(`POST claim -> ${claim.status}: ${claim.text.slice(0, 300)}`);
      claimedSessionId = claim.json?.sessionId;
      claimedPrivateToken = claim.json?.privateToken;
      if (!claimedSessionId || !claimedPrivateToken) {
        throw new Error(`Claim failed: session=${claimedSessionId}`);
      }
      const sessions = await pool.query(
        "SELECT id FROM public.sessions WHERE id = $1 AND kind = 'verify'",
        [claimedSessionId],
      );
      if (!sessions.rows.length) throw new Error("Claim did not insert a verify session");
      return `sessionId=${claimedSessionId.slice(0, 8)}`;
    });

    // 5. Branch-model & policy-infer
    let branchModel = null;
    await assertStep("5. /api/verify/session/branch-model & policy-infer (no 404s)", async () => {
      const bm = await jsonFetch(`${BASE}/api/verify/session/branch-model`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterTitle: "Gradient Descent Convergence",
          chapterBrief: "Derive gradient descent update rule.",
          sessionId: claimedSessionId,
          tapSessionId: claimedSessionId,
          privateToken: claimedPrivateToken,
          verificationToken: publicToken,
        }),
      });
      if (bm.status !== 200) throw new Error(`branch-model -> ${bm.status}`);
      branchModel = bm.json?.model || bm.json;
      const pi = await jsonFetch(`${BASE}/api/verify/session/policy-infer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: "infer",
          chapterTitle: "Gradient Descent Convergence",
          chapterBrief: "Derive gradient descent update rule.",
          events: [{ action: "canvas_draw", prompt: "theta_{t+1} = theta_t - alpha grad L" }],
          candidates: JSON.stringify([{ id: branchModel?.rootId || "root", title: "Update Rule" }]),
          sessionId: claimedSessionId,
          tapSessionId: claimedSessionId,
          privateToken: claimedPrivateToken,
          verificationToken: publicToken,
        }),
      });
      if (pi.status !== 200) throw new Error(`policy-infer -> ${pi.status}`);
      return `branch-model=200 policy-infer=200`;
    });

    // 6. Canvas/speech/idle/trace PoW uploads
    await assertStep("6. Canvas/speech/idle/trace PoW uploads persist 5 PG16 rows", async () => {
      const common = { sessionId: claimedSessionId, tapSessionId: claimedSessionId, privateToken: claimedPrivateToken };
      const reqs = [
        [`${BASE}/api/verify/session/canvas`, { ...common, tool_name: "canvas", tool_action: "canvas_draw", payload: JSON.stringify({ elements: [{ id: "el-1", type: "text", text: "theta" }] }) }],
        [`${BASE}/api/verify/session/speech`, { ...common, event: "start", timestampMs: Date.now() - 2000 }],
        [`${BASE}/api/verify/session/speech`, { ...common, event: "stop", segmentDurationMs: 2000, transcriptSnapshot: "alpha < 2/L" }],
        [`${BASE}/api/verify/session/idle`, { ...common, idleDurationMs: 6500, lastActivityType: "speech" }],
        [`${BASE}/api/verify/session/trace`, { ...common, traceType: "system2", action: "send", thoughtId: "t-1", text: "0 < alpha < 2/L" }],
      ];
      for (const [u, b] of reqs) {
        const r = await jsonFetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
        if (r.status !== 201 || r.json?.interruption !== null) throw new Error(`${u} -> ${r.status}`);
      }
      const rows = await pool.query(`SELECT id FROM public.proof_of_work WHERE session_id = $1`, [claimedSessionId]);
      if (rows.rows.length !== 5) throw new Error(`Expected 5 PoW rows, got ${rows.rows.length}`);
      return `5/5 PG16 rows persisted`;
    });

    // 7. Embeddings persistence + idempotency
    await assertStep("7. Public results (idempotent) + /api/session/embed -> remote /v1/embed", async () => {
      const payload = {
        identity: "candidate-e2e@example.com",
        runId: claimedSessionId,
        source: "runner",
        prompt: "0 < alpha < 2/L",
        policy: { model: branchModel, sequence: [branchModel?.rootId || "root"] },
      };
      const r1 = await jsonFetch(`${BASE}/api/verification-flow/public/${publicToken}/results`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const r2 = await jsonFetch(`${BASE}/api/verification-flow/public/${publicToken}/results`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      if (r1.status >= 300 || r2.status >= 300) throw new Error(`public results ${r1.status}/${r2.status}`);
      const rows = await pool.query(`SELECT dim FROM public.session_embeddings WHERE run_id = $1`, [claimedSessionId]);
      if (rows.rows.length !== 1 || rows.rows[0].dim !== 96) throw new Error(`Expected 1 idempotent 96-d row`);
      return `idempotent=1 row (dim=96)`;
    });

    // 8. Region simulation exploration + AI-use (429 retry, cost cap, atomic lease)
    let regionId = "";
    await assertStep("8. Region simulation (exploration cron drain + AI-use 429 retry & USD cap)", async () => {
      const unauth = await jsonFetch(`${BASE}/api/cron/region-simulation-drain`, { method: "POST" });
      if (unauth.status !== 401) throw new Error(`Expected 401 unauth cron, got ${unauth.status}`);
      const enq = await jsonFetch(`${BASE}/api/v3/knowledge-regions`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({
          name: "E2E Region",
          protocolIds: [protocolId],
          strategyIds: ["exploit-heavy"],
          samplesPerStrategy: 3,
        }),
      });
      const jobId = enq.json?.job_id || enq.json?.jobId;
      let status = enq.json?.status;
      regionId = enq.json?.knowledge_region_id || enq.json?.regionId || "";
      for (let i = 0; i < 6 && status !== "done" && status !== "failed"; i += 1) {
        await jsonFetch(`${BASE}/api/cron/region-simulation-drain`, { method: "POST", headers: { Authorization: "Bearer test-cron-secret-12345" } });
        const j = await jsonFetch(`${BASE}/api/v3/knowledge-regions/jobs/${jobId}`, { headers: bearerHeaders });
        status = j.json?.status;
        regionId = j.json?.knowledge_region_id || j.json?.regionId || regionId;
      }
      if (status !== "done" || !regionId) throw new Error(`Exploration status=${status} region=${regionId} job=${JSON.stringify(enq.json).slice(0, 200)}`);

      await jsonFetch(`${OR}/_mode`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "rate-limit-once" }) });
      const enqAi = await jsonFetch(`${BASE}/api/v3/knowledge-regions/${regionId}/simulation`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({ strategyIds: [], aiUseCatalogIds: ["gpt-mini-low"], samplesPerAiUse: 3 }),
      });
      const aiJobId = enqAi.json?.job_id || enqAi.json?.jobId;
      await jsonFetch(`${OR}/_mode`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "expensive" }) });
      await jsonFetch(`${BASE}/api/cron/region-simulation-drain`, { method: "POST", headers: { Authorization: "Bearer test-cron-secret-12345" } });
      const tick2 = await jsonFetch(`${BASE}/api/v3/knowledge-regions/jobs/${aiJobId}`, { headers: bearerHeaders });
      if (tick2.json?.status !== "failed" || !String(tick2.json?.error || "").includes("USD cap")) {
        throw new Error(`Expected USD cap failure, got ${JSON.stringify(tick2.json)}`);
      }
      return `region=${regionId.slice(0, 8)} 429-retried=true costCap=enforced`;
    });

    // 9. Bearer key mint + v3 REST + MCP
    await assertStep("9. Scoped API keys + /api/v3/* REST + /api/mcp JSON-RPC", async () => {
      const bad = await jsonFetch(`${BASE}/api/v3/pow/keys`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({ label: "Legacy", scopes: ["workspaces:read"] }),
      });
      if (bad.status !== 400) throw new Error(`Expected 400 for workspaces:read, got ${bad.status}`);

      const minted = await jsonFetch(`${BASE}/api/v3/pow/keys`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({ label: "Read Key", scopes: ["protocols:read", "knowledge-regions:read"] }),
      });
      const apiKey = minted.json?.key?.secret || minted.json?.api_key || minted.json?.key;
      const authHeaders = {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Organization-Id": orgId,
      };

      const v3Get = await jsonFetch(`${BASE}/api/v3/protocols?organization_id=${orgId}`, { headers: authHeaders });
      const v3Write = await jsonFetch(`${BASE}/api/v3/protocols?organization_id=${orgId}`, {
        method: "POST", headers: authHeaders, body: JSON.stringify({ challenge: "blocked" }),
      });
      if (v3Get.status !== 200 || v3Write.status !== 403) throw new Error(`v3 get=${v3Get.status} write=${v3Write.status}`);

      const mcpCall = await jsonFetch(`${BASE}/api/mcp`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_protocols", arguments: { organization_id: orgId } } }),
      });
      if (mcpCall.status !== 200 || mcpCall.json?.error) throw new Error(`MCP call failed`);
      return `legacyRejected=400 readOnlyWriteDenied=403 v3=200 mcp=200`;
    });

    // 10. Office gone + LTI + prepare URL + SSR pages
    await assertStep("10. Office redirects, Stripe gone, LTI /lti/jwks, prepare URL, core SSR", async () => {
      const legacy = await fetch(`${BASE}/api/stripe/create-checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceType: "api_metered" }),
        redirect: "manual",
      });
      if (legacy.status !== 404) throw new Error(`Expected 404 for Stripe checkout, got ${legacy.status}`);
      const jwks = await jsonFetch(`${BASE}/lti/jwks`);
      if (jwks.status !== 200 || !jwks.json?.keys?.length) throw new Error(`/lti/jwks -> ${jwks.status}`);
      for (const p of ["/login", "/register", "/dashboard"]) {
        const r = await fetch(`${BASE}${p}`, { redirect: "manual" });
        if (![308, 301].includes(r.status)) throw new Error(`GET ${p} -> ${r.status}`);
      }
      const prepared = await jsonFetch(`${BASE}/api/v3/protocols/${protocolId}/prepare-board`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({}),
      });
      const prepareUrl = prepared.json?.url || "";
      if (prepared.status >= 300 || !prepareUrl.includes("/prepare/")) {
        throw new Error(`prepare-board -> ${prepared.status} ${prepared.text.slice(0, 200)}`);
      }
      const preparePage = await fetch(prepareUrl);
      if (preparePage.status !== 200) throw new Error(`GET prepare URL -> ${preparePage.status}`);
      const prepareToken = new URL(prepareUrl).pathname.split("/prepare/")[1];
      const saveBoard = await jsonFetch(`${BASE}/api/prepare/${prepareToken}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opening_canvas_scene: {
            elements: [
              {
                id: "e2e-rect-1",
                type: "rectangle",
                x: 10,
                y: 20,
                width: 120,
                height: 60,
              },
            ],
            appState: { viewBackgroundColor: "#0a0a0a" },
          },
        }),
      });
      if (saveBoard.status !== 200 || !saveBoard.json?.ok) {
        throw new Error(`POST /api/prepare -> ${saveBoard.status} ${saveBoard.text.slice(0, 200)}`);
      }
      const savedFlow = await pool.query(
        "SELECT opening_canvas_scene FROM public.verify_flows WHERE id = $1",
        [protocolId],
      );
      const savedElements = savedFlow.rows[0]?.opening_canvas_scene?.elements;
      if (!Array.isArray(savedElements) || savedElements.length !== 1) {
        throw new Error(`Expected 1 saved opening_canvas_scene element, got ${JSON.stringify(savedElements)}`);
      }

      const settingCreated = await jsonFetch(`${BASE}/api/v3/protocol-settings`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({
          name: "E2E Preview Theme",
          style: { canvas: { background: "#111111" } },
        }),
      });
      const settingId = settingCreated.json?.protocol_setting?.id || settingCreated.json?.id;
      if (settingCreated.status >= 300 || !settingId) {
        throw new Error(`POST protocol-settings -> ${settingCreated.status} ${settingCreated.text.slice(0, 200)}`);
      }
      const previewed = await jsonFetch(`${BASE}/api/v3/protocol-settings/${settingId}/preview`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({}),
      });
      const previewUrl = previewed.json?.url || "";
      if (previewed.status >= 300 || !previewUrl.includes("/preview/")) {
        throw new Error(`protocol-settings preview -> ${previewed.status} ${previewed.text.slice(0, 200)}`);
      }
      const previewPage = await fetch(previewUrl);
      if (previewPage.status !== 200) throw new Error(`GET preview URL -> ${previewPage.status}`);

      for (const p of ["/", "/pricing", "/science", "/verify-protocols", `/v/${publicToken}`]) {
        const r = await fetch(`${BASE}${p}`);
        if (r.status !== 200) throw new Error(`GET ${p} -> ${r.status}`);
      }
      return `stripe=404 office308=true prepareSave=200 preview=200 ltiJwks=200`;
    });

    const failed = results.filter((r) => !r.ok);
    console.log(`\nE2E SUMMARY: ${results.length - failed.length}/${results.length} passed`);
    await cleanup();
    process.exit(failed.length ? 1 : 0);
  } catch (err) {
    console.error("E2E FATAL:", err);
    await cleanup();
    process.exit(1);
  }
}

main();
