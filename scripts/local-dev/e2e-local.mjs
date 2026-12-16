#!/usr/bin/env node
/**
 * One-command local E2E verification harness (`npm run e2e:local`):
 * Boots mock-services.mjs (PG16 Supabase shim + mock embeddings + mock OpenRouter + mock AI chat)
 * and the built Next.js server (`npm run start`) on an isolated port, exercises
 * v3 + `/v/{token}` flows against real PostgreSQL 16, and exits cleanly.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { SignJWT, exportJWK, generateKeyPair } from "jose";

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

const LTI_BANNED_COPY = [
  ["openlesson", /openlesson/i],
  ["skill", /\bskill\b/i],
  ["scoring", /\bscoring\b/i],
  ["profiling", /\bprofiling\b/i],
  ["landed", /\blanded\b/i],
  ["full privacy", /full privacy/i],
  ["anonymous", /\banonymous\b/i],
  ["cheating", /\bcheating\b/i],
  ["proctoring", /\bproctoring\b/i],
  ["reference solutions", /reference solutions/i],
];

function ltiResultsHtmlIssues(html) {
  const issues = [];
  if (!html.includes("Three readings")) issues.push("missing 'Three readings'");
  if (!html.includes("data-three-readings")) issues.push("missing three-readings view");
  for (const [term, pattern] of LTI_BANNED_COPY) {
    if (pattern.test(html)) issues.push(`banned term matched: ${term}`);
  }
  return issues;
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
      const withStudyCode = await fetch(`${BASE}/v/${publicToken}?study_code=UNI-E2E-1`);
      if (withStudyCode.status !== 200) throw new Error(`GET /v token?study_code -> ${withStudyCode.status}`);
      const claim = await jsonFetch(`${BASE}/api/verification-flow/public/${publicToken}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity: "UNI-E2E-1", study_code: "UNI-E2E-1" }),
      });
      if (claim.status !== 200) throw new Error(`POST claim -> ${claim.status}: ${claim.text.slice(0, 300)}`);
      claimedSessionId = claim.json?.sessionId;
      claimedPrivateToken = claim.json?.privateToken;
      if (!claimedSessionId || !claimedPrivateToken) {
        throw new Error(`Claim failed: session=${claimedSessionId}`);
      }
      const sessions = await pool.query(
        "SELECT id, metadata FROM public.sessions WHERE id = $1 AND kind = 'verify'",
        [claimedSessionId],
      );
      if (!sessions.rows.length) throw new Error("Claim did not insert a verify session");
      if (sessions.rows[0].metadata?.study_code !== "UNI-E2E-1") {
        throw new Error(`Expected session metadata.study_code, got ${JSON.stringify(sessions.rows[0].metadata)}`);
      }
      return `sessionId=${claimedSessionId.slice(0, 8)} study_code=UNI-E2E-1`;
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
      if (bm.status !== 200 && bm.status !== 202) {
        throw new Error(`branch-model -> ${bm.status}`);
      }
      if (bm.status === 202 && bm.json?.preparing !== true) {
        throw new Error("branch-model 202 without preparing");
      }
      branchModel = bm.json?.model || (bm.status === 202 ? null : bm.json);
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
      return `branch-model=${bm.status} policy-infer=200`;
    });

    // 6. Canvas/speech/idle PoW uploads
    await assertStep("6. Canvas/speech/idle PoW uploads persist 4 PG16 rows", async () => {
      const common = { sessionId: claimedSessionId, tapSessionId: claimedSessionId, privateToken: claimedPrivateToken };
      const reqs = [
        [`${BASE}/api/verify/session/canvas`, { ...common, tool_name: "canvas", tool_action: "draw_text", payload: JSON.stringify({ action: "draw_text", payload: "theta_{t+1} = theta_t - alpha grad L", text: "theta_{t+1} = theta_t - alpha grad L", element_ids: ["el-1"] }) }],
        [`${BASE}/api/verify/session/speech`, { ...common, event: "start", timestampMs: Date.now() - 2000 }],
        [`${BASE}/api/verify/session/speech`, { ...common, event: "stop", segmentDurationMs: 2000, transcriptSnapshot: "alpha < 2/L" }],
        [`${BASE}/api/verify/session/idle`, { ...common, idleDurationMs: 6500, lastActivityType: "speech" }],
      ];
      for (const [u, b] of reqs) {
        const r = await jsonFetch(u, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
        if (r.status !== 201 || r.json?.interruption !== null) throw new Error(`${u} -> ${r.status}`);
      }
      const rows = await pool.query(
        `SELECT id, tool_action, metadata FROM public.proof_of_work WHERE session_id = $1`,
        [claimedSessionId],
      );
      if (rows.rows.length !== 4) throw new Error(`Expected 4 PoW rows, got ${rows.rows.length}`);
      if (!rows.rows.every((row) => row.metadata?.study_code === "UNI-E2E-1")) {
        throw new Error("Expected study_code on every proof_of_work metadata row");
      }
      return `4/4 PG16 rows persisted study_code=UNI-E2E-1`;
    });

    // 7. Embeddings persistence + idempotency (same path as session timeout)
    await assertStep("7. Public results / timeout path (idempotent) + hydrated written work", async () => {
      const payload = {
        identity: "UNI-E2E-1",
        study_code: "UNI-E2E-1",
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
      const written = (r1.json?.raw?.pow || []).some(
        (row) => row?.payload === "theta_{t+1} = theta_t - alpha grad L" && row?.tool_action === "draw_text",
      );
      if (!written) {
        throw new Error(
          `Expected hydrated canvas text in embedding raw.pow, got ${JSON.stringify(r1.json?.raw?.pow || []).slice(0, 400)}`,
        );
      }
      const rows = await pool.query(
        `SELECT dim, study_code FROM public.session_embeddings WHERE run_id = $1`,
        [claimedSessionId],
      );
      if (rows.rows.length !== 1 || rows.rows[0].dim !== 96) throw new Error(`Expected 1 idempotent 96-d row`);
      if (rows.rows[0].study_code !== "UNI-E2E-1") {
        throw new Error(`Expected session_embeddings.study_code=UNI-E2E-1, got ${rows.rows[0].study_code}`);
      }
      return `idempotent=1 row (dim=96) writtenWork=true study_code=UNI-E2E-1`;
    });

    await assertStep("7b. LTI 1.3 launch persists study_code, PoW, and embedding", async () => {
      const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
      const publicJwk = await exportJWK(publicKey);
      publicJwk.kid = "e2e-platform";
      publicJwk.alg = "RS256";
      const jwksServer = http.createServer((_req, res) => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ keys: [publicJwk] }));
      });
      await new Promise((resolve) => jwksServer.listen(0, "127.0.0.1", resolve));
      const jwksPort = jwksServer.address().port;
      try {
        const platformId = crypto.randomUUID();
        const issuer = `https://lms.e2e.example/${platformId.slice(0, 8)}`;
        const clientId = "e2e-lti-client";
        const nonce = `nonce-${crypto.randomUUID()}`;
        const state = `state-${crypto.randomUUID()}`;
        await pool.query(
          `INSERT INTO public.lti_platforms
            (id, organization_id, issuer, client_id, auth_login_url, auth_token_url, keyset_url, deployment_ids)
           VALUES ($1, $2, $3, $4, $5, $6, $7, ARRAY['dep-1']::text[])`,
          [
            platformId,
            orgId,
            issuer,
            clientId,
            `${issuer}/auth`,
            `${issuer}/token`,
            `http://127.0.0.1:${jwksPort}/jwks`,
          ],
        );
        await pool.query(
          `INSERT INTO public.lti_oidc_state (state, nonce, platform_id, iss, client_id, expires_at)
           VALUES ($1, $2, $3, $4, $5, now() + interval '10 minutes')`,
          [state, nonce, platformId, issuer, clientId],
        );
        const now = Math.floor(Date.now() / 1000);
        const jwt = await new SignJWT({
          "https://purl.imsglobal.org/spec/lti/claim/message_type": "LtiResourceLinkRequest",
          "https://purl.imsglobal.org/spec/lti/claim/version": "1.3.0",
          "https://purl.imsglobal.org/spec/lti/claim/deployment_id": "dep-1",
          "https://purl.imsglobal.org/spec/lti/claim/target_link_uri": `${BASE}/lti/launch`,
          "https://purl.imsglobal.org/spec/lti/claim/roles": [
            "http://purl.imsglobal.org/vocab/lis/v2/membership#Learner",
          ],
          "https://purl.imsglobal.org/spec/lti/claim/resource_link": { id: "rl-e2e" },
          "https://purl.imsglobal.org/spec/lti/claim/custom": {
            flow_token: publicToken,
            study_code: "UNI-LTI-E2E",
          },
          nonce,
        })
          .setProtectedHeader({ alg: "RS256", kid: "e2e-platform", typ: "JWT" })
          .setIssuer(issuer)
          .setAudience(clientId)
          .setSubject("learner-e2e")
          .setIssuedAt(now)
          .setExpirationTime(now + 300)
          .sign(privateKey);

        const launch = await fetch(`${BASE}/lti/launch`, {
          method: "POST",
          redirect: "manual",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ id_token: jwt, state }).toString(),
        });
        if (![302, 303, 307].includes(launch.status)) {
          const text = await launch.text();
          throw new Error(`LTI launch -> ${launch.status} ${text.slice(0, 300)}`);
        }
        const location = launch.headers.get("location") || "";
        if (!location.includes(`/a/${publicToken}`) || !location.includes("lti=1")) {
          throw new Error(`Expected redirect to /a/{token}?lti=1, got ${location}`);
        }
        const setCookies = typeof launch.headers.getSetCookie === "function"
          ? launch.headers.getSetCookie()
          : [launch.headers.get("set-cookie")].filter(Boolean);
        const cookie = setCookies
          .map((line) => String(line).split(";")[0])
          .find((part) => part.startsWith("us_lti_launch="));
        if (!cookie) throw new Error("LTI launch did not set us_lti_launch");
        const alias = await fetch(`${BASE}/v/${publicToken}?lti=1`, {
          headers: { Cookie: cookie },
        });
        if (alias.status !== 200) {
          throw new Error(`GET /v alias -> ${alias.status}`);
        }

        const me = await jsonFetch(`${BASE}/api/lti/me`, { headers: { Cookie: cookie } });
        if (me.status !== 200 || me.json?.studyCode !== "UNI-LTI-E2E") {
          throw new Error(`/api/lti/me -> ${me.status} ${JSON.stringify(me.json)}`);
        }

        const claim = await jsonFetch(`${BASE}/api/verification-flow/public/${publicToken}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ identity: me.json.identity, study_code: me.json.studyCode }),
        });
        const ltiSessionId = claim.json?.sessionId;
        const ltiPrivate = claim.json?.privateToken;
        if (claim.status !== 200 || !ltiSessionId || !ltiPrivate) {
          throw new Error(`LTI claim -> ${claim.status} ${claim.text.slice(0, 200)}`);
        }
        const pow = await jsonFetch(`${BASE}/api/verify/session/canvas`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: ltiSessionId,
            tapSessionId: ltiSessionId,
            privateToken: ltiPrivate,
            tool_name: "canvas",
            tool_action: "draw_text",
            payload: JSON.stringify({
              action: "draw_text",
              payload: "LTI written lemma",
              text: "LTI written lemma",
            }),
          }),
        });
        if (pow.status !== 201) throw new Error(`LTI canvas PoW -> ${pow.status}`);
        const timeoutResults = await jsonFetch(`${BASE}/api/verification-flow/public/${publicToken}/results`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identity: "UNI-LTI-E2E",
            study_code: "UNI-LTI-E2E",
            runId: ltiSessionId,
            source: "runner",
            prompt: "timeout complete",
          }),
        });
        if (timeoutResults.status >= 300) {
          throw new Error(`LTI timeout results -> ${timeoutResults.status} ${timeoutResults.text.slice(0, 200)}`);
        }
        const written = (timeoutResults.json?.raw?.pow || []).some(
          (row) => row?.payload === "LTI written lemma",
        );
        if (!written) {
          throw new Error(`Expected LTI written work in embedding payload: ${JSON.stringify(timeoutResults.json?.raw?.pow || []).slice(0, 400)}`);
        }
        const rows = await pool.query(
          `SELECT study_code FROM public.session_embeddings WHERE run_id = $1`,
          [ltiSessionId],
        );
        if (rows.rows[0]?.study_code !== "UNI-LTI-E2E") {
          throw new Error(`Expected LTI session_embeddings.study_code, got ${JSON.stringify(rows.rows)}`);
        }
        return `launch=302 study_code=UNI-LTI-E2E writtenWork=true timeoutEmbed=true`;
      } finally {
        await new Promise((resolve) => jwksServer.close(resolve));
      }
    });

    await assertStep("7c. LTI create activity writes one class map and results resolve it", async () => {
      const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
      const publicJwk = await exportJWK(publicKey);
      publicJwk.kid = "e2e-platform-dl";
      publicJwk.alg = "RS256";
      const jwksServer = http.createServer((_req, res) => {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ keys: [publicJwk] }));
      });
      await new Promise((resolve) => jwksServer.listen(0, "127.0.0.1", resolve));
      const jwksPort = jwksServer.address().port;
      const cookieFrom = (response) => {
        const setCookies = typeof response.headers.getSetCookie === "function"
          ? response.headers.getSetCookie()
          : [response.headers.get("set-cookie")].filter(Boolean);
        return setCookies
          .map((line) => String(line).split(";")[0])
          .find((part) => part.startsWith("us_lti_launch="));
      };
      try {
        const platformId = crypto.randomUUID();
        const issuer = `https://lms.e2e.example/${platformId.slice(0, 8)}`;
        const clientId = "e2e-lti-dl-client";
        const nonce = `nonce-${crypto.randomUUID()}`;
        const state = `state-${crypto.randomUUID()}`;
        await pool.query(
          `INSERT INTO public.lti_platforms
            (id, organization_id, issuer, client_id, auth_login_url, auth_token_url, keyset_url, deployment_ids)
           VALUES ($1, $2, $3, $4, $5, $6, $7, ARRAY['dep-1']::text[])`,
          [
            platformId,
            orgId,
            issuer,
            clientId,
            `${issuer}/auth`,
            `${issuer}/token`,
            `http://127.0.0.1:${jwksPort}/jwks`,
          ],
        );
        await pool.query(
          `INSERT INTO public.lti_oidc_state (state, nonce, platform_id, iss, client_id, expires_at)
           VALUES ($1, $2, $3, $4, $5, now() + interval '10 minutes')`,
          [state, nonce, platformId, issuer, clientId],
        );
        const now = Math.floor(Date.now() / 1000);
        const jwt = await new SignJWT({
          "https://purl.imsglobal.org/spec/lti/claim/message_type": "LtiDeepLinkingRequest",
          "https://purl.imsglobal.org/spec/lti/claim/version": "1.3.0",
          "https://purl.imsglobal.org/spec/lti/claim/deployment_id": "dep-1",
          "https://purl.imsglobal.org/spec/lti/claim/target_link_uri": `${BASE}/lti/launch`,
          "https://purl.imsglobal.org/spec/lti/claim/roles": [
            "http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor",
          ],
          "https://purl.imsglobal.org/spec/lti-dl/claim/deep_linking_settings": {
            deep_link_return_url: `${issuer}/return`,
            accept_types: ["ltiResourceLink"],
            accept_multiple: false,
          },
          nonce,
        })
          .setProtectedHeader({ alg: "RS256", kid: "e2e-platform-dl", typ: "JWT" })
          .setIssuer(issuer)
          .setAudience(clientId)
          .setSubject("instructor-e2e")
          .setIssuedAt(now)
          .setExpirationTime(now + 300)
          .sign(privateKey);

        const launch = await fetch(`${BASE}/lti/launch`, {
          method: "POST",
          redirect: "manual",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ id_token: jwt, state }).toString(),
        });
        if (![302, 303, 307].includes(launch.status)) {
          throw new Error(`DL launch -> ${launch.status} ${(await launch.text()).slice(0, 300)}`);
        }
        const location = launch.headers.get("location") || "";
        if (!location.includes("/lti/deep-link")) {
          throw new Error(`Expected redirect to /lti/deep-link, got ${location}`);
        }
        const cookie = cookieFrom(launch);
        if (!cookie) throw new Error("Deep-link launch did not set us_lti_launch");

        const created = await fetch(`${BASE}/api/lti/deep-link`, {
          method: "POST",
          redirect: "manual",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Cookie: cookie,
          },
          body: new URLSearchParams({
            type: "create_protocol",
            name: "E2E LTI class map",
            problem: "A test is 99% accurate. What is P(disease | positive)?",
            simulateClass: "1",
            classSize: "8",
            approaches: "methodical,trial_and_error",
            includeAiUse: "1",
            createReference: "1",
            commands: JSON.stringify({
              version: 1,
              sidePanel: { tabs: [{ id: "submit", label: "Submit" }, { id: "commands", label: "Tools" }] },
              commands: [
                {
                  name: "submit_choice",
                  label: "Multiple choice",
                  description: "Pick one option.",
                  tab: "submit",
                  handler: { kind: "record" },
                  inputs: [
                    {
                      type: "choice",
                      name: "choice",
                      label: "Choice",
                      required: true,
                      options: [
                        { value: "bayes", label: "Bayes" },
                        { value: "frequentist", label: "Frequentist" },
                      ],
                      default: "bayes",
                    },
                  ],
                },
                {
                  name: "simplify",
                  label: "Simplify",
                  description: "Place a shorter, plainer rewrite next to the original marks.",
                  tab: "commands",
                  handler: { kind: "builtin", id: "simplify" },
                  inputs: [],
                },
              ],
            }),
          }).toString(),
        });
        if (![200, 302, 303].includes(created.status)) {
          throw new Error(`create activity -> ${created.status} ${(await created.text()).slice(0, 400)}`);
        }

        let flow = null;
        for (let i = 0; i < 20; i += 1) {
          const found = await pool.query(
            `SELECT id, public_token FROM public.verify_flows WHERE name = $1 AND organization_id = $2`,
            ["E2E LTI class map", orgId],
          );
          if (found.rows[0]) {
            flow = found.rows[0];
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        if (!flow?.id || !flow.public_token) {
          throw new Error("Created LTI activity was not stored");
        }
        const storedCommands = await pool.query(
          `SELECT commands FROM public.verify_flows WHERE id = $1`,
          [flow.id],
        );
        const commandsJson = JSON.stringify(storedCommands.rows[0]?.commands || {});
        if (!commandsJson.includes("submit_choice") || !commandsJson.includes("Bayes")) {
          throw new Error(`Expected stored choice options, got ${commandsJson.slice(0, 400)}`);
        }
        if (!commandsJson.includes('"id":"simplify"')) {
          throw new Error(`Expected stored simplify tool, got ${commandsJson.slice(0, 400)}`);
        }

        let parents = [];
        for (let i = 0; i < 24; i += 1) {
          const rows = await pool.query(
            `SELECT id, name, description FROM public.knowledge_regions
             WHERE verify_flow_id = $1
               AND coalesce(description, '') NOT LIKE '%region-simulation-cluster:%'`,
            [flow.id],
          );
          parents = rows.rows;
          if (parents.length >= 1) break;
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        if (parents.length !== 1) {
          throw new Error(`Expected 1 class map parent, got ${parents.length} ${JSON.stringify(parents)}`);
        }

        const nonce2 = `nonce-${crypto.randomUUID()}`;
        const state2 = `state-${crypto.randomUUID()}`;
        await pool.query(
          `INSERT INTO public.lti_oidc_state (state, nonce, platform_id, iss, client_id, expires_at)
           VALUES ($1, $2, $3, $4, $5, now() + interval '10 minutes')`,
          [state2, nonce2, platformId, issuer, clientId],
        );
        const now2 = Math.floor(Date.now() / 1000);
        const resultsJwt = await new SignJWT({
          "https://purl.imsglobal.org/spec/lti/claim/message_type": "LtiResourceLinkRequest",
          "https://purl.imsglobal.org/spec/lti/claim/version": "1.3.0",
          "https://purl.imsglobal.org/spec/lti/claim/deployment_id": "dep-1",
          "https://purl.imsglobal.org/spec/lti/claim/target_link_uri": `${BASE}/lti/launch`,
          "https://purl.imsglobal.org/spec/lti/claim/roles": [
            "http://purl.imsglobal.org/vocab/lis/v2/membership#Instructor",
          ],
          "https://purl.imsglobal.org/spec/lti/claim/resource_link": { id: "rl-e2e-results" },
          "https://purl.imsglobal.org/spec/lti/claim/custom": { flow_token: flow.public_token },
          nonce: nonce2,
        })
          .setProtectedHeader({ alg: "RS256", kid: "e2e-platform-dl", typ: "JWT" })
          .setIssuer(issuer)
          .setAudience(clientId)
          .setSubject("instructor-e2e")
          .setIssuedAt(now2)
          .setExpirationTime(now2 + 300)
          .sign(privateKey);
        const resultsLaunch = await fetch(`${BASE}/lti/launch`, {
          method: "POST",
          redirect: "manual",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ id_token: resultsJwt, state: state2 }).toString(),
        });
        if (![302, 303, 307].includes(resultsLaunch.status)) {
          throw new Error(`results launch -> ${resultsLaunch.status}`);
        }
        const resultsLocation = resultsLaunch.headers.get("location") || "";
        if (!resultsLocation.includes(`/results/${flow.public_token}`)) {
          throw new Error(`Expected instructor results redirect, got ${resultsLocation}`);
        }
        const resultsCookie = cookieFrom(resultsLaunch);
        const page = await fetch(`${BASE}/lti/results/${flow.public_token}`, {
          headers: resultsCookie ? { Cookie: resultsCookie } : {},
        });
        if (page.status !== 200) {
          throw new Error(`GET results -> ${page.status}`);
        }
        const html = await page.text();
        const copyIssues = ltiResultsHtmlIssues(html);
        if (copyIssues.length) {
          throw new Error(
            `Results page copy: ${copyIssues.join("; ")} status=${page.status} snippet=${html.slice(0, 280).replace(/\s+/g, " ")}`,
          );
        }
        return `flow=${String(flow.id).slice(0, 8)} classMap=${String(parents[0].id).slice(0, 8)} results=200`;
      } finally {
        await new Promise((resolve) => jwksServer.close(resolve));
      }
    });

    // 8. Region simulation on the host: exploration + AI-use (cost cap, atomic lease)
    let regionId = "";
    await assertStep("8. Region simulation (host job, cron drain + AI-use USD cap)", async () => {
      const unauth = await jsonFetch(`${BASE}/api/cron/region-simulation-drain`, { method: "POST" });
      if (unauth.status !== 401) throw new Error(`Expected 401 unauth cron, got ${unauth.status}`);
      const rejected = await jsonFetch(`${BASE}/api/v3/knowledge-regions`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({
          name: "E2E Region",
          protocolIds: [protocolId],
          strategyIds: ["exploit-heavy"],
          samplesPerStrategy: 3,
        }),
      });
      const rejectedMessage = String(rejected.json?.error?.message || rejected.json?.message || "");
      if (rejected.status !== 400 || !rejectedMessage.includes("strategy_ids")) {
        throw new Error(
          `Expected 400 for strategyIds, got ${rejected.status} ${JSON.stringify(rejected.json).slice(0, 240)}`,
        );
      }
      const enq = await jsonFetch(`${BASE}/api/v3/knowledge-regions`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({
          name: "E2E Region",
          protocolIds: [protocolId],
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

      // AI-use runs on the simulation host (mock), which pays for calls and enforces its own USD cap.
      await jsonFetch(`${OR}/_mode`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "expensive" }) });
      const enqAi = await jsonFetch(`${BASE}/api/v3/knowledge-regions/${regionId}/simulation`, {
        method: "POST",
        headers: bearerHeaders,
        body: JSON.stringify({ aiUseCatalogIds: ["gpt-mini-hints"], samplesPerAiUse: 3 }),
      });
      const aiJobId = enqAi.json?.job_id || enqAi.json?.jobId;
      await jsonFetch(`${BASE}/api/cron/region-simulation-drain`, { method: "POST", headers: { Authorization: "Bearer test-cron-secret-12345" } });
      const tick2 = await jsonFetch(`${BASE}/api/v3/knowledge-regions/jobs/${aiJobId}`, { headers: bearerHeaders });
      if (tick2.json?.status !== "failed" || !String(tick2.json?.error || "").includes("USD cap")) {
        throw new Error(`Expected USD cap failure, got ${JSON.stringify(tick2.json)}`);
      }
      await jsonFetch(`${OR}/_mode`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "normal" }) });
      return `region=${regionId.slice(0, 8)} hostJob=true costCap=enforced`;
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
