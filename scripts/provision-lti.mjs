#!/usr/bin/env node
/**
 * Operator CLI: register an LMS LTI 1.3 platform on an organization.
 *
 *   node scripts/provision-lti.mjs --target=staging --org-id=... \
 *     --issuer https://lms.example --client-id ... \
 *     --auth-login-url https://lms.example/auth \
 *     --keyset-url https://lms.example/jwks \
 *     [--auth-token-url ...] [--deployment-ids id1,id2]
 *
 * Delegates to `scripts/provision-org.mjs register-lti`.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const child = spawn(
  process.execPath,
  [path.join(here, "provision-org.mjs"), "register-lti", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
child.on("exit", (code) => process.exit(code ?? 1));
