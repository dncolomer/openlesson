#!/usr/bin/env node
/**
 * Operator CLI: create an org + service user + sealed backends + embeddings + Protocol API keys.
 *
 *   node scripts/provision-org.mjs create --target=staging --name "Acme" --slug acme \
 *     --admin-email ops@acme.example --llm-key ... --blob-key ... --embeddings-cap 100000
 *
 * Subcommands: create | add-user | set-backend | set-embeddings-cap | rotate-key | revoke | register-lti
 *
 * Prints secrets once. Does not log them after that.
 */
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { loadEnvFile } from "./db-connection.mjs";

const ALGO = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const DEFAULT_EMBEDDINGS_CAP = 100_000;
const DEFAULT_RATE_LIMIT = 120;

function usage(exit = 1) {
  console.error(`Usage:
  node scripts/provision-org.mjs create --target=staging|prod --name "Acme" --slug acme --admin-email ops@acme.example
      [--admin-password ...] [--llm-key ...] [--llm-base-url https://api.x.ai/v1] [--llm-model grok-4]
      [--blob-key ...] [--blob-base-url https://api.x.ai] [--embeddings-cap 100000]
  node scripts/provision-org.mjs add-user --target=... --org-id=... --email=... [--password ...] [--admin]
  node scripts/provision-org.mjs set-backend --target=... --org-id=... [--llm-key] [--llm-base-url] [--llm-model] [--blob-key] [--blob-base-url]
  node scripts/provision-org.mjs set-embeddings-cap --target=... --org-id=... --cap=100000
  node scripts/provision-org.mjs set-embeddings-host-key --target=... --org-id=... --key=emb_... [--host-org-id=org_...]
  node scripts/provision-org.mjs rotate-key --target=... --org-id=... --kind=protocol|embeddings [--user-id=...]
  node scripts/provision-org.mjs revoke --target=... --kind=protocol|embeddings --key-id=...
  node scripts/provision-org.mjs register-lti --target=... --org-id=... --issuer=... --client-id=... --auth-login-url=... --keyset-url=...
      [--auth-token-url ...] [--deployment-ids id1,id2]
`);
  process.exit(exit);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--help" || token === "-h") args.help = true;
    else if (token.startsWith("--")) {
      const eq = token.indexOf("=");
      if (eq !== -1) {
        args[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (!next || next.startsWith("--")) args[key] = true;
        else {
          args[key] = next;
          i += 1;
        }
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function deriveKey(secret) {
  return crypto.createHash("sha256").update(secret, "utf8").digest();
}

function sealString(plaintext, secret) {
  const key = deriveKey(secret);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  if (tag.length !== TAG_LENGTH) throw new Error("unexpected GCM tag length");
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

function hashApiKey(key) {
  return crypto.createHash("sha256").update(key, "utf8").digest("hex");
}

function lastFour(secret) {
  const value = String(secret || "");
  return value.slice(-4);
}

function randomPassword() {
  return `ol_${crypto.randomBytes(18).toString("base64url")}`;
}

function mintSk() {
  return `sk_${crypto.randomBytes(24).toString("hex")}`;
}

function mintEmb() {
  return `emb_${crypto.randomBytes(24).toString("hex")}`;
}

function requireArg(args, key) {
  const value = args[key];
  if (value === undefined || value === true || String(value).trim() === "") {
    console.error(`Missing --${key}`);
    usage();
  }
  return String(value).trim();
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
  if (!supabaseUrl) {
    throw new Error(
      isStaging
        ? "Missing STAGING_NEXT_PUBLIC_SUPABASE_URL in .env.local"
        : "Missing NEXT_PUBLIC_SUPABASE_URL or PROD_NEXT_PUBLIC_SUPABASE_URL in .env.local",
    );
  }
  if (!serviceRole) {
    throw new Error(
      isStaging
        ? "Missing STAGING_SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SERVICE_ROLE_KEY) in .env.local"
        : "Missing SUPABASE_SERVICE_ROLE_KEY in .env.local",
    );
  }
  if (!sealSecret) {
    throw new Error("Missing ORG_SECRETS_ENCRYPTION_KEY in .env.local");
  }
  const publicOrigin = (
    env.NEXT_PUBLIC_APP_URL ||
    (isStaging ? "https://staging.uncertain.systems" : "https://www.uncertain.systems")
  ).replace(/\/+$/, "");
  return { supabaseUrl, serviceRole, sealSecret, publicOrigin, env };
}

function adminClient(cfg) {
  return createClient(cfg.supabaseUrl, cfg.serviceRole, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

async function must(label, result) {
  if (result.error) {
    throw new Error(`${label}: ${result.error.message}`);
  }
  return result.data;
}

async function ensureProfile(admin, userId, email) {
  const existing = await admin.from("profiles").select("id").eq("id", userId).maybeSingle();
  if (existing.data?.id) return;
  const username = email ? email.split("@")[0].slice(0, 64) : null;
  const inserted = await admin.from("profiles").insert({ id: userId, username }).select("id").maybeSingle();
  if (inserted.error && inserted.error.code !== "23505") {
    throw new Error(`profile: ${inserted.error.message}`);
  }
}

async function seedDefaultProtocolSetting(admin, organizationId) {
  const existing = await admin
    .from("protocol_settings")
    .select("id")
    .eq("organization_id", organizationId)
    .limit(1);
  if (existing.error) {
    console.warn(`[provision-org] protocol_settings: ${existing.error.message}`);
    return;
  }
  if ((existing.data || []).length > 0) return;
  const now = new Date().toISOString();
  const inserted = await admin.from("protocol_settings").insert({
    organization_id: organizationId,
    name: "Uncertain Systems",
    style: {},
    is_default: true,
    created_at: now,
    updated_at: now,
  });
  if (inserted.error) {
    console.warn(`[provision-org] default protocol setting: ${inserted.error.message}`);
  }
}

async function createProtocolApiKey(admin, { userId, organizationId, label }) {
  const rawKey = mintSk();
  const row = await must(
    "agent_api_keys",
    await admin
      .from("agent_api_keys")
      .insert({
        user_id: userId,
        organization_id: organizationId,
        key_hash: hashApiKey(rawKey),
        key_prefix: rawKey.slice(0, 12),
        label: label || "operator",
        scopes: ["*"],
        rate_limit: DEFAULT_RATE_LIMIT,
        is_active: true,
      })
      .select("id, key_prefix")
      .single(),
  );
  return { id: row.id, apiKey: rawKey, keyPrefix: row.key_prefix };
}

async function createEmbeddingsKey(admin, { organizationId, sealSecret, monthlyLimit }) {
  const rawKey = mintEmb();
  const row = await must(
    "embeddings_api_keys",
    await admin
      .from("embeddings_api_keys")
      .insert({
        organization_id: organizationId,
        key_hash: hashApiKey(rawKey),
        key_prefix: rawKey.slice(0, 12),
        last_four: lastFour(rawKey),
        key_ciphertext: sealString(rawKey, sealSecret),
        monthly_limit: monthlyLimit,
        period_start: new Date().toISOString(),
        period_used: 0,
        is_active: true,
      })
      .select("id, last_four, monthly_limit")
      .single(),
  );
  return { id: row.id, apiKey: rawKey, lastFour: row.last_four, monthlyLimit: row.monthly_limit };
}

async function deactivateActiveEmbeddingsKeys(admin, organizationId) {
  const result = await admin
    .from("embeddings_api_keys")
    .update({ is_active: false })
    .eq("organization_id", organizationId)
    .eq("is_active", true);
  if (result.error) throw new Error(`deactivate embeddings keys: ${result.error.message}`);
}

async function cmdCreate(args) {
  const target = requireArg(args, "target");
  if (target !== "staging" && target !== "prod") {
    throw new Error("--target must be staging or prod");
  }
  const name = requireArg(args, "name");
  const slug = requireArg(args, "slug");
  const adminEmail = requireArg(args, "admin-email").toLowerCase();
  const adminPassword = args["admin-password"] ? String(args["admin-password"]) : randomPassword();
  const generatedPassword = !args["admin-password"];
  const llmKey = args["llm-key"] ? String(args["llm-key"]).trim() : "";
  const llmBaseUrl = args["llm-base-url"] ? String(args["llm-base-url"]).trim() : "https://api.x.ai/v1";
  const llmModel = args["llm-model"] ? String(args["llm-model"]).trim() : "";
  const blobKey = args["blob-key"] ? String(args["blob-key"]).trim() : "";
  const blobBaseUrl = args["blob-base-url"] ? String(args["blob-base-url"]).trim() : "https://api.x.ai";
  const embeddingsCap = Number(args["embeddings-cap"] || DEFAULT_EMBEDDINGS_CAP);
  if (!Number.isInteger(embeddingsCap) || embeddingsCap < 0) {
    throw new Error("--embeddings-cap must be a non-negative integer");
  }

  const cfg = targetEnv(target);
  const admin = adminClient(cfg);

  const orgInsert = {
    name,
    slug,
    kind: "team",
    billing_email: adminEmail,
  };
  if (llmKey) {
    orgInsert.llm_backend = "custom";
    orgInsert.llm_provider = llmBaseUrl.includes("api.x.ai") ? "xai" : "openai-compatible";
    orgInsert.llm_base_url = llmBaseUrl.replace(/\/+$/, "");
    orgInsert.llm_api_key_ciphertext = sealString(llmKey, cfg.sealSecret);
    orgInsert.llm_api_key_last_four = lastFour(llmKey);
    if (llmModel) orgInsert.llm_model = llmModel;
  }
  if (blobKey) {
    orgInsert.blob_backend = "custom";
    orgInsert.blob_provider = blobBaseUrl.includes("api.x.ai") ? "xai" : "openai-compatible";
    orgInsert.blob_base_url = blobBaseUrl.replace(/\/+$/, "");
    orgInsert.blob_api_key_ciphertext = sealString(blobKey, cfg.sealSecret);
    orgInsert.blob_api_key_last_four = lastFour(blobKey);
  }

  const org = await must(
    "organizations",
    await admin.from("organizations").insert(orgInsert).select("id, slug").single(),
  );

  const created = await admin.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: { username: adminEmail.split("@")[0] },
  });
  if (created.error || !created.data.user) {
    await admin.from("organizations").delete().eq("id", org.id);
    throw new Error(`createUser: ${created.error?.message || "failed"}`);
  }
  const userId = created.data.user.id;
  await ensureProfile(admin, userId, adminEmail);
  await must(
    "profiles link",
    await admin
      .from("profiles")
      .update({ organization_id: org.id, is_org_admin: true })
      .eq("id", userId),
  );
  await must(
    "organization_members",
    await admin.from("organization_members").upsert(
      { user_id: userId, organization_id: org.id, is_org_admin: true },
      { onConflict: "user_id,organization_id" },
    ),
  );
  await seedDefaultProtocolSetting(admin, org.id);

  const protocolKey = await createProtocolApiKey(admin, {
    userId,
    organizationId: org.id,
    label: "operator master",
  });
  const embeddingsKey = await createEmbeddingsKey(admin, {
    organizationId: org.id,
    sealSecret: cfg.sealSecret,
    monthlyLimit: embeddingsCap,
  });

  console.log(
    JSON.stringify(
      {
        target,
        organization_id: org.id,
        slug: org.slug,
        user_id: userId,
        admin_email: adminEmail,
        ...(generatedPassword ? { admin_password: adminPassword } : {}),
        protocol_api_key: protocolKey.apiKey,
        protocol_api_key_id: protocolKey.id,
        embeddings_api_key: embeddingsKey.apiKey,
        embeddings_api_key_id: embeddingsKey.id,
        embeddings_monthly_limit: embeddingsKey.monthlyLimit,
        public_origin: cfg.publicOrigin,
      },
      null,
      2,
    ),
  );
}

async function cmdAddUser(args) {
  const target = requireArg(args, "target");
  const orgId = requireArg(args, "org-id");
  const email = requireArg(args, "email").toLowerCase();
  const password = args.password ? String(args.password) : randomPassword();
  const generatedPassword = !args.password;
  const isAdmin = args.admin === true || args.admin === "true";
  const cfg = targetEnv(target);
  const admin = adminClient(cfg);

  const org = await must(
    "organizations",
    await admin.from("organizations").select("id").eq("id", orgId).single(),
  );
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (created.error || !created.data.user) {
    throw new Error(`createUser: ${created.error?.message || "failed"}`);
  }
  const userId = created.data.user.id;
  await ensureProfile(admin, userId, email);
  await must(
    "profiles link",
    await admin
      .from("profiles")
      .update({ organization_id: org.id, is_org_admin: isAdmin })
      .eq("id", userId),
  );
  await must(
    "organization_members",
    await admin.from("organization_members").upsert(
      { user_id: userId, organization_id: org.id, is_org_admin: isAdmin },
      { onConflict: "user_id,organization_id" },
    ),
  );
  const protocolKey = await createProtocolApiKey(admin, {
    userId,
    organizationId: org.id,
    label: isAdmin ? "operator" : "member",
  });
  console.log(
    JSON.stringify(
      {
        organization_id: org.id,
        user_id: userId,
        email,
        is_org_admin: isAdmin,
        ...(generatedPassword ? { password } : {}),
        protocol_api_key: protocolKey.apiKey,
        protocol_api_key_id: protocolKey.id,
      },
      null,
      2,
    ),
  );
}

async function cmdSetBackend(args) {
  const target = requireArg(args, "target");
  const orgId = requireArg(args, "org-id");
  const cfg = targetEnv(target);
  const admin = adminClient(cfg);
  const patch = {};
  if (args["llm-key"]) {
    const llmKey = String(args["llm-key"]).trim();
    const llmBaseUrl = String(args["llm-base-url"] || "https://api.x.ai/v1").replace(/\/+$/, "");
    patch.llm_backend = "custom";
    patch.llm_provider = llmBaseUrl.includes("api.x.ai") ? "xai" : "openai-compatible";
    patch.llm_base_url = llmBaseUrl;
    patch.llm_api_key_ciphertext = sealString(llmKey, cfg.sealSecret);
    patch.llm_api_key_last_four = lastFour(llmKey);
    if (args["llm-model"]) patch.llm_model = String(args["llm-model"]).trim();
  } else if (args["llm-model"]) {
    patch.llm_model = String(args["llm-model"]).trim();
  }
  if (args["blob-key"]) {
    const blobKey = String(args["blob-key"]).trim();
    const blobBaseUrl = String(args["blob-base-url"] || "https://api.x.ai").replace(/\/+$/, "");
    patch.blob_backend = "custom";
    patch.blob_provider = blobBaseUrl.includes("api.x.ai") ? "xai" : "openai-compatible";
    patch.blob_base_url = blobBaseUrl;
    patch.blob_api_key_ciphertext = sealString(blobKey, cfg.sealSecret);
    patch.blob_api_key_last_four = lastFour(blobKey);
  }
  if (Object.keys(patch).length === 0) {
    throw new Error("set-backend requires --llm-key, --blob-key, or --llm-model");
  }
  await must(
    "organizations update",
    await admin.from("organizations").update(patch).eq("id", orgId),
  );
  console.log(JSON.stringify({ ok: true, organization_id: orgId, updated: Object.keys(patch) }, null, 2));
}

async function cmdSetEmbeddingsHostKey(args) {
  const target = requireArg(args, "target");
  const orgId = requireArg(args, "org-id");
  const secret = requireArg(args, "key");
  if (!secret.startsWith("emb_")) throw new Error("--key must start with emb_");
  const cfg = targetEnv(target);
  const admin = adminClient(cfg);
  const patch = {
    embeddings_host_api_key_ciphertext: sealString(secret, cfg.sealSecret),
    embeddings_host_api_key_last_four: lastFour(secret),
    updated_at: new Date().toISOString(),
  };
  if (args["host-org-id"]) patch.embeddings_host_org_id = String(args["host-org-id"]).trim();
  await must("set embeddings host key", await admin.from("organizations").update(patch).eq("id", orgId));
  console.log(
    JSON.stringify(
      {
        ok: true,
        organization_id: orgId,
        last_four: lastFour(secret),
        embeddings_host_org_id: patch.embeddings_host_org_id || null,
      },
      null,
      2,
    ),
  );
}

async function cmdSetEmbeddingsCap(args) {
  const target = requireArg(args, "target");
  const orgId = requireArg(args, "org-id");
  const cap = Number(requireArg(args, "cap"));
  if (!Number.isInteger(cap) || cap < 0) throw new Error("--cap must be a non-negative integer");
  const cfg = targetEnv(target);
  const admin = adminClient(cfg);
  await must(
    "embeddings cap",
    await admin
      .from("embeddings_api_keys")
      .update({ monthly_limit: cap })
      .eq("organization_id", orgId)
      .eq("is_active", true),
  );
  console.log(JSON.stringify({ ok: true, organization_id: orgId, monthly_limit: cap }, null, 2));
}

async function cmdRotateKey(args) {
  const target = requireArg(args, "target");
  const orgId = requireArg(args, "org-id");
  const kind = requireArg(args, "kind");
  const cfg = targetEnv(target);
  const admin = adminClient(cfg);
  if (kind === "embeddings") {
    await deactivateActiveEmbeddingsKeys(admin, orgId);
    const minted = await createEmbeddingsKey(admin, {
      organizationId: orgId,
      sealSecret: cfg.sealSecret,
      monthlyLimit: Number(args.cap || DEFAULT_EMBEDDINGS_CAP),
    });
    console.log(
      JSON.stringify(
        {
          organization_id: orgId,
          embeddings_api_key: minted.apiKey,
          embeddings_api_key_id: minted.id,
          embeddings_monthly_limit: minted.monthlyLimit,
        },
        null,
        2,
      ),
    );
    return;
  }
  if (kind === "protocol") {
    const userId = args["user-id"] ? String(args["user-id"]).trim() : "";
    let uid = userId;
    if (!uid) {
      const members = await must(
        "members",
        await admin
          .from("organization_members")
          .select("user_id, is_org_admin")
          .eq("organization_id", orgId)
          .eq("is_org_admin", true)
          .limit(1),
      );
      uid = members[0]?.user_id;
    }
    if (!uid) throw new Error("rotate-key protocol needs --user-id or an org admin member");
    const minted = await createProtocolApiKey(admin, {
      userId: uid,
      organizationId: orgId,
      label: "rotated",
    });
    console.log(
      JSON.stringify(
        {
          organization_id: orgId,
          user_id: uid,
          protocol_api_key: minted.apiKey,
          protocol_api_key_id: minted.id,
        },
        null,
        2,
      ),
    );
    return;
  }
  throw new Error("--kind must be protocol or embeddings");
}

async function cmdRevoke(args) {
  const target = requireArg(args, "target");
  const kind = requireArg(args, "kind");
  const keyId = requireArg(args, "key-id");
  const cfg = targetEnv(target);
  const admin = adminClient(cfg);
  if (kind === "embeddings") {
    await must(
      "revoke embeddings",
      await admin.from("embeddings_api_keys").update({ is_active: false }).eq("id", keyId),
    );
  } else if (kind === "protocol") {
    await must(
      "revoke protocol",
      await admin.from("agent_api_keys").update({ is_active: false }).eq("id", keyId),
    );
  } else {
    throw new Error("--kind must be protocol or embeddings");
  }
  console.log(JSON.stringify({ ok: true, kind, key_id: keyId, is_active: false }, null, 2));
}

async function cmdRegisterLti(args) {
  const target = requireArg(args, "target");
  const orgId = requireArg(args, "org-id");
  const issuer = requireArg(args, "issuer");
  const clientId = requireArg(args, "client-id");
  const authLoginUrl = requireArg(args, "auth-login-url");
  const keysetUrl = requireArg(args, "keyset-url");
  const authTokenUrl = args["auth-token-url"] ? String(args["auth-token-url"]).trim() : "";
  const deploymentIds = String(args["deployment-ids"] || "")
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  const cfg = targetEnv(target);
  const admin = adminClient(cfg);
  const org = await must(
    "org",
    await admin.from("organizations").select("id, slug").eq("id", orgId).maybeSingle(),
  );
  if (!org?.id) throw new Error(`organization not found: ${orgId}`);
  const existing = await admin
    .from("lti_platforms")
    .select("id")
    .eq("issuer", issuer)
    .eq("client_id", clientId)
    .maybeSingle();
  const id = existing.data?.id || crypto.randomUUID();
  const row = await must(
    "lti_platforms",
    await admin
      .from("lti_platforms")
      .upsert({
        id,
        organization_id: orgId,
        issuer,
        client_id: clientId,
        auth_login_url: authLoginUrl,
        auth_token_url: authTokenUrl,
        keyset_url: keysetUrl,
        deployment_ids: deploymentIds,
        updated_at: new Date().toISOString(),
      })
      .select("id, organization_id, issuer, client_id")
      .single(),
  );
  console.log(
    JSON.stringify(
      {
        ok: true,
        lti_platform_id: row.id,
        organization_id: row.organization_id,
        issuer: row.issuer,
        client_id: row.client_id,
        launch_url: `${cfg.publicOrigin}/api/lti/launch`,
        oidc_login_url: `${cfg.publicOrigin}/api/lti/login`,
        jwks_url: `${cfg.publicOrigin}/lti/jwks`,
      },
      null,
      2,
    ),
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) usage(0);
  const command = args._[0] || "create";
  if (command === "create") await cmdCreate(args);
  else if (command === "add-user") await cmdAddUser(args);
  else if (command === "set-backend") await cmdSetBackend(args);
  else if (command === "set-embeddings-cap") await cmdSetEmbeddingsCap(args);
  else if (command === "set-embeddings-host-key") await cmdSetEmbeddingsHostKey(args);
  else if (command === "rotate-key") await cmdRotateKey(args);
  else if (command === "revoke") await cmdRevoke(args);
  else if (command === "register-lti") await cmdRegisterLti(args);
  else usage();
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
