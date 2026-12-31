#!/usr/bin/env node
/**
 * Zero-config local dev orchestrator (macOS & Linux):
 *   npm run dev:local        — boot Supabase + mocks + seed + next dev
 *   npm run dev:local:reset  — reset local Supabase DB + reseed
 *   npm run dev:local:stop   — stop local Supabase & any lingering mocks
 *
 * Flags:
 *   --real-ai          keep existing XAI_API_KEY / AI_BASE_URL / OPENROUTER_BASE_URL
 *   --real-embeddings  keep existing FLOWCFG_EMBEDDINGS_BASE_URL / API_KEY
 */
import { execSync, spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const ENV_LOCAL = path.join(ROOT, ".env.local");

const args = new Set(process.argv.slice(2));
const MODE_STOP = args.has("--stop");
const MODE_RESET = args.has("--reset");
const REAL_AI = args.has("--real-ai");
const REAL_EMBEDDINGS = args.has("--real-embeddings");

function run(cmd, opts = {}) {
  return execSync(cmd, { cwd: ROOT, encoding: "utf8", stdio: opts.stdio ?? "pipe" });
}

function checkDocker() {
  const res = spawnSync("docker", ["info"], { stdio: "ignore" });
  if (res.status !== 0) {
    console.error(
      "\n[dev:local] Docker is not running or not installed.\n" +
        "Please install and start Docker Desktop (macOS) or the Docker daemon (Linux), then re-run `npm run dev:local`.\n",
    );
    process.exit(1);
  }
}

function supabaseBin() {
  const local = spawnSync("supabase", ["--version"], { stdio: "ignore" });
  return local.status === 0 ? "supabase" : "npx --yes supabase";
}

function parseEnvFile(text) {
  const map = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) map.set(m[1], m[2].replace(/^["']|["']$/g, ""));
  }
  return map;
}

function isLocalValue(val) {
  if (!val) return true;
  return (
    val.includes("127.0.0.1") ||
    val.includes("localhost") ||
    val.startsWith("local-mock-") ||
    val.startsWith("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1v")
  );
}

function updateEnvLocal(supaEnv) {
  const existingText = fs.existsSync(ENV_LOCAL) ? fs.readFileSync(ENV_LOCAL, "utf8") : "";
  const existing = parseEnvFile(existingText);

  if (existingText) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupPath = `${ENV_LOCAL}.bak.${stamp}`;
    fs.writeFileSync(backupPath, existingText);
    console.log(`[dev:local] Backed up existing .env.local -> ${path.basename(backupPath)}`);
  }

  const randHex = (bytes = 24) => crypto.randomBytes(bytes).toString("hex");
  const desired = new Map([
    ["NEXT_PUBLIC_APP_URL", "http://localhost:3000"],
    ["NEXT_PUBLIC_SUPABASE_URL", supaEnv.get("API_URL") || "http://127.0.0.1:54321"],
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", supaEnv.get("ANON_KEY") || ""],
    ["SUPABASE_SERVICE_ROLE_KEY", supaEnv.get("SERVICE_ROLE_KEY") || ""],
    ["SUPABASE_DB_URL", supaEnv.get("DB_URL") || "postgresql://postgres:postgres@127.0.0.1:54322/postgres"],
    ["ORG_SECRETS_ENCRYPTION_KEY", existing.get("ORG_SECRETS_ENCRYPTION_KEY") || randHex(16)],
    ["CRON_SECRET", existing.get("CRON_SECRET") || randHex(16)],
    ["MCP_OAUTH_SECRET", existing.get("MCP_OAUTH_SECRET") || randHex(24)],
    ["LTI_COOKIE_SECRET", existing.get("LTI_COOKIE_SECRET") || randHex(24)],
    ["BLOB_STORE", "fs"],
    ["BLOB_STORE_DIR", path.join(os.tmpdir(), "openlesson-local-blobs")],
  ]);

  if (!REAL_EMBEDDINGS) {
    desired.set("FLOWCFG_EMBEDDINGS_BASE_URL", "http://127.0.0.1:4101");
    desired.set("FLOWCFG_EMBEDDINGS_API_KEY", "local-mock-embed-key");
  }
  if (!REAL_AI) {
    desired.set("OPENROUTER_BASE_URL", "http://127.0.0.1:4102");
    desired.set("AI_BASE_URL", "http://127.0.0.1:4103/v1");
    desired.set("AI_API_KEY", "local-mock-ai-key");
    desired.set("AI_MODEL", "mock-chat-model");
  }

  // Merge: never overwrite non-local manual values the user already set
  const merged = new Map(existing);
  for (const [k, v] of desired.entries()) {
    const prev = existing.get(k);
    if (!prev || isLocalValue(prev) || k.startsWith("NEXT_PUBLIC_SUPABASE_") || k === "SUPABASE_SERVICE_ROLE_KEY" || k === "SUPABASE_DB_URL") {
      merged.set(k, v);
    }
  }

  const out = [...merged.entries()].map(([k, v]) => `${k}=${v}`).join("\n") + "\n";
  fs.writeFileSync(ENV_LOCAL, out);
  console.log("[dev:local] Updated .env.local with local Supabase + mock endpoints");
  return merged;
}

async function seedDemoData(env) {
  const supaUrl = env.get("NEXT_PUBLIC_SUPABASE_URL");
  const serviceKey = env.get("SUPABASE_SERVICE_ROLE_KEY");
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  async function ensureUser(email, password, isAdmin) {
    const createRes = await fetch(`${supaUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { username: email.split("@")[0] } }),
    });
    let userId = null;
    if (createRes.ok) {
      const created = await createRes.json();
      userId = created.id;
    } else {
      const listRes = await fetch(`${supaUrl}/auth/v1/admin/users`, { headers });
      const listed = await listRes.json();
      const found = (listed.users || []).find((u) => u.email?.toLowerCase() === email);
      userId = found?.id ?? null;
    }
    if (!userId) return null;

    await fetch(`${supaUrl}/rest/v1/profiles?id=eq.${userId}`, {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({ is_admin: isAdmin }),
    });
    return userId;
  }

  const adminId = await ensureUser("admin@local.test", "localdev123", true);
  const devId = await ensureUser("dev@local.test", "localdev123", false);

  if (devId) {
    const existing = await fetch(`${supaUrl}/rest/v1/verify_flows?owner_user_id=eq.${devId}&select=id,public_token`, { headers });
    const rows = await existing.json().catch(() => []);
    if (Array.isArray(rows) && rows.length === 0) {
      const publicToken = crypto.randomBytes(16).toString("hex");
      await fetch(`${supaUrl}/rest/v1/verify_flows`, {
        method: "POST",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({
          owner_user_id: devId,
          name: "PI-201 · P(sick | +)",
          topic:
            "1% of people have the disease. The test finds it 90% of the time when someone is sick, and gives a false positive 5% of the time when someone is healthy. If a person tests positive, what is P(sick | +)?",
          public_token: publicToken,
          duration_minutes: 10,
          embeddings_problem_id: "rprob_mock_ready",
          embeddings_problem_version: 1,
        }),
      });
      console.log(`[dev:local] Seeded sample protocol -> http://localhost:3000/v/${publicToken}`);
    }
  }
  console.log("[dev:local] Seeded demo accounts:");
  if (adminId) console.log("  Admin:     admin@local.test / localdev123");
  if (devId) console.log("  Non-admin: dev@local.test   / localdev123");
}

async function main() {
  checkDocker();
  const sb = supabaseBin();

  if (MODE_STOP) {
    console.log("[dev:local] Stopping local Supabase...");
    run(`${sb} stop`, { stdio: "inherit" });
    return;
  }

  console.log("[dev:local] Ensuring local Supabase is running...");
  run(`${sb} start`, { stdio: "inherit" });

  if (MODE_RESET) {
    console.log("[dev:local] Resetting local Supabase database from baseline...");
    run(`${sb} db reset`, { stdio: "inherit" });
  }

  const statusEnvRaw = run(`${sb} status -o env`);
  const supaEnv = parseEnvFile(statusEnvRaw);
  const mergedEnv = updateEnvLocal(supaEnv);

  await seedDemoData(mergedEnv);

  if (MODE_RESET) {
    console.log("[dev:local] Reset & reseed complete.");
    return;
  }

  const children = [];
  if (!REAL_AI || !REAL_EMBEDDINGS) {
    const mocks = spawn(process.execPath, [path.join(__dirname, "mock-services.mjs"), "--mocks-only"], {
      cwd: ROOT,
      stdio: "inherit",
      env: { ...process.env, ...Object.fromEntries(mergedEnv.entries()) },
    });
    children.push(mocks);
  }

  const nextDev = spawn(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "dev"], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, ...Object.fromEntries(mergedEnv.entries()) },
  });
  children.push(nextDev);

  const shutdown = () => {
    for (const c of children) c.kill("SIGTERM");
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  nextDev.on("exit", (code) => {
    for (const c of children) c.kill("SIGTERM");
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error("[dev:local] Failed:", err);
  process.exit(1);
});
