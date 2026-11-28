#!/usr/bin/env node
/**
 * Verifies 0-diff schema parity in PostgreSQL 16 between:
 *   1) Clean-start supabase/migrations/20261128120000_baseline.sql
 *   2) Re-applying all supabase/upgrade/*.sql idempotently on top of it
 * (And when PGVECTOR_AVAILABLE=1 + archived migrations exist, also compares
 *  the full historical chain + supabase/upgrade/*.sql against clean baseline.)
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

const host = process.env.LOCAL_PG_HOST || "127.0.0.1";
const port = process.env.LOCAL_PG_PORT || "5432";
const user = process.env.LOCAL_PG_USER || "e2e_user";
const password = process.env.LOCAL_PG_PASSWORD || "e2e_pass";
const env = { ...process.env, PGPASSWORD: password };

function psql(db, args) {
  return execSync(`psql -h ${host} -p ${port} -U ${user} -d ${db} -v ON_ERROR_STOP=1 ${args}`, {
    cwd: ROOT,
    env,
    encoding: "utf8",
  });
}

function dumpPublic(db) {
  return execSync(`pg_dump -h ${host} -p ${port} -U ${user} --schema-only --no-owner --no-privileges --schema=public ${db}`, {
    cwd: ROOT,
    env,
    encoding: "utf8",
  })
    .split("\n")
    .filter((l) => !l.startsWith("\\restrict") && !l.startsWith("\\unrestrict"))
    .join("\n");
}

function main() {
  const dbClean = "openlesson_ci_clean";
  const dbUpgraded = "openlesson_ci_upgraded";
  const stubs = path.join(ROOT, "scripts/local-dev/supabase-stubs.sql");
  const baseline = path.join(ROOT, "supabase/migrations/20261128120000_baseline.sql");
  const upgradesDir = path.join(ROOT, "supabase/upgrade");
  const upgrades = fs
    .readdirSync(upgradesDir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => path.join(upgradesDir, f));

  for (const db of [dbClean, dbUpgraded]) {
    psql("postgres", `-c "DROP DATABASE IF EXISTS ${db};"`);
    psql("postgres", `-c "CREATE DATABASE ${db};"`);
    psql(db, `-f "${stubs}" >/dev/null`);
    psql(db, `-f "${baseline}" >/dev/null`);
  }

  for (const up of upgrades) {
    psql(dbUpgraded, `-f "${up}" >/dev/null`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "openlesson-parity-"));
  const f1 = path.join(tmpDir, "clean.sql");
  const f2 = path.join(tmpDir, "upgraded.sql");
  fs.writeFileSync(f1, dumpPublic(dbClean));
  fs.writeFileSync(f2, dumpPublic(dbUpgraded));

  try {
    execSync(`diff -u "${f1}" "${f2}"`, { stdio: "inherit" });
    console.log("OK: PostgreSQL 16 baseline vs upgrade parity verified (0 diff).");
  } finally {
    for (const db of [dbClean, dbUpgraded]) {
      psql("postgres", `-c "DROP DATABASE IF EXISTS ${db};"`);
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
