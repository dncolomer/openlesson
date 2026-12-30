#!/usr/bin/env node
/**
 * One-shot backfill: create/link an embeddings-service problem (published
 * version 1) for each verify_flows activity that has no embeddings_problem_id.
 *
 * Does not run automatically. Do not run against production from an agent.
 *
 * How to run (staging example):
 *
 *   1. Apply supabase/migrations/20261230130000_problem_catalog_v2.sql (or the
 *      matching file in supabase/upgrade/) to that environment yourself.
 *   2. For each app organization, mint an embeddings-service org key and store
 *      it:
 *        node scripts/provision-org.mjs set-embeddings-host-key --target=staging \
 *          --org-id=... --key=emb_...
 *   3. Dry-run first:
 *        node scripts/backfill-problem-catalog-v2.mjs --target=staging
 *   4. Apply:
 *        node scripts/backfill-problem-catalog-v2.mjs --target=staging --apply
 *
 * Uses the owning org's embeddings host key when configured. If an org has no
 * stored key, uses FLOWCFG_EMBEDDINGS_API_KEY (platform) so production orgs
 * without a minted host key still backfill. Already-linked rows are left alone.
 *
 * Secrets are never printed.
 */
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { loadEnvFile } from "./db-connection.mjs";

const ALGO = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

function usage(exit = 1) {
  console.error(`Usage:
  node scripts/backfill-problem-catalog-v2.mjs --target=staging|prod [--apply]
      [--embeddings-base-url https://...]
Dry-run is the default. --apply writes verify_flows and creates host problems.
Do not pass --target=prod unless you intend to write production.
`);
  process.exit(exit);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--help" || token === "-h") args.help = true;
    else if (token === "--apply") args.apply = true;
    else if (token.startsWith("--")) {
      const eq = token.indexOf("=");
      if (eq !== -1) args[token.slice(2, eq)] = token.slice(eq + 1);
      else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (!next || next.startsWith("--")) args[key] = true;
        else {
          args[key] = next;
          i += 1;
        }
      }
    } else args._.push(token);
  }
  return args;
}

function deriveKey(secret) {
  return crypto.createHash("sha256").update(secret, "utf8").digest();
}

function openSealedString(payload, secret) {
  const raw = Buffer.from(String(payload || ""), "base64");
  if (raw.length < IV_LENGTH + TAG_LENGTH + 1) throw new Error("sealed value is too short");
  const iv = raw.subarray(0, IV_LENGTH);
  const tag = raw.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const encrypted = raw.subarray(IV_LENGTH + TAG_LENGTH);
  const decipher = crypto.createDecipheriv(ALGO, deriveKey(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

function targetEnv(target) {
  const env = loadEnvFile(".env.local");
  const isStaging = target === "staging";
  const supabaseUrl = isStaging
    ? env.STAGING_NEXT_PUBLIC_SUPABASE_URL
    : env.PROD_NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = isStaging
    ? env.STAGING_SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY
    : env.PROD_SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  const sealSecret = env.ORG_SECRETS_ENCRYPTION_KEY;
  const embeddingsBase =
    String(env.FLOWCFG_EMBEDDINGS_BASE_URL || "").replace(/\/+$/, "") ||
    "https://embeddings.flowcfg.com";
  if (!supabaseUrl || !serviceRole || !sealSecret) {
    throw new Error("Need Supabase URL, service role, and ORG_SECRETS_ENCRYPTION_KEY in .env.local");
  }
  return { supabaseUrl, serviceRole, sealSecret, embeddingsBase, env };
}

async function hostJson(origin, apiKey, path, method, body) {
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && payload.error && typeof payload.error.message === "string"
        ? payload.error.message
        : `HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) usage(0);
  const target = String(args.target || "").trim();
  if (target !== "staging" && target !== "prod") usage();
  const apply = args.apply === true;
  const cfg = targetEnv(target);
  const origin = String(args["embeddings-base-url"] || cfg.embeddingsBase).replace(/\/+$/, "");
  const admin = createClient(cfg.supabaseUrl, cfg.serviceRole, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });

  const { data: flows, error } = await admin
    .from("verify_flows")
    .select("id, name, topic, organization_id, embeddings_problem_id, opening_canvas_scene, archived_at")
    .is("archived_at", null);
  if (error) throw new Error(error.message);

  const { data: orgs, error: orgError } = await admin
    .from("organizations")
    .select("id, embeddings_host_api_key_ciphertext");
  if (orgError) throw new Error(orgError.message);

  const keys = new Map();
  const platformKey = String(cfg.env.FLOWCFG_EMBEDDINGS_API_KEY || "").trim();
  for (const org of orgs || []) {
    const sealed = String(org.embeddings_host_api_key_ciphertext || "");
    if (!sealed) continue;
    try {
      const opened = openSealedString(sealed, cfg.sealSecret).trim();
      if (opened) keys.set(org.id, opened);
    } catch {
      console.error(`skip org ${org.id}: could not open sealed host key`);
    }
  }

  const rows = flows || [];
  const linked = rows.filter((row) => String(row.embeddings_problem_id || "").trim());
  const pending = rows.filter((row) => !String(row.embeddings_problem_id || "").trim());
  const summary = {
    target,
    apply,
    total: rows.length,
    already_linked: linked.length,
    pending: pending.length,
    created: 0,
    skipped_no_org_key: 0,
    failed: 0,
  };

  for (const flow of pending) {
    const orgId = String(flow.organization_id || "").trim();
    const apiKey = keys.get(orgId) || platformKey;
    if (!apiKey) {
      summary.skipped_no_org_key += 1;
      console.log(JSON.stringify({ skip: flow.id, reason: "no_org_embeddings_key" }));
      continue;
    }
    const title = String(flow.name || "").trim() || "Problem";
    const statement = String(flow.topic || title).trim();
    const body = {
      title,
      statement,
      visibility: "org",
      draft_only: true,
      external_ref: flow.id,
      ...(flow.opening_canvas_scene ? { starting_canvas: flow.opening_canvas_scene } : {}),
    };
    if (!apply) {
      console.log(JSON.stringify({ would_create: flow.id, title }));
      summary.created += 1;
      continue;
    }
    try {
      const created = await hostJson(origin, apiKey, "/v1/problems", "POST", body);
      const problemId = String(created.id || "").trim();
      if (!problemId) throw new Error("missing problem id");
      const published = await hostJson(origin, apiKey, `/v1/problems/${encodeURIComponent(problemId)}/publish`, "POST", {});
      const version = Number(published.published_version ?? published.version ?? 1);
      const { error: updateError } = await admin
        .from("verify_flows")
        .update({
          embeddings_problem_id: problemId,
          embeddings_problem_version: Number.isInteger(version) ? version : 1,
          embeddings_visibility: published.visibility || "org",
          embeddings_tags: Array.isArray(published.tags) ? published.tags : [],
          embeddings_starting_canvas: published.starting_canvas ?? flow.opening_canvas_scene ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", flow.id);
      if (updateError) throw updateError;
      summary.created += 1;
      console.log(JSON.stringify({ created: flow.id, embeddings_problem_id: problemId, version }));
    } catch (err) {
      summary.failed += 1;
      console.error(JSON.stringify({ failed: flow.id, error: err instanceof Error ? err.message : String(err) }));
    }
  }

  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
