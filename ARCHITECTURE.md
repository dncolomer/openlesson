# Architecture — Uncertain Systems

Runtime architecture, request lifecycles, data model, and module boundaries of the verification-only Uncertain Systems codebase.

Product ontology (what is live vs leftover TypeScript names): [`docs/CONCEPTS.md`](./docs/CONCEPTS.md).

---

## 1. Core Subsystems

| Subsystem | Routes / Entry Points | Core Modules |
|---|---|---|
| **Protocols** | `/protocols/*`, `/api/dashboard/protocols/*`, `/api/v3/protocols/*` | `lib/product-flow.ts`, `lib/protocols/*`, `lib/flow-unsys-seed.ts`, `lib/author-unsys-model.ts` |
| **Live session & PoW** | `/v/[token]`, `/verify/session/[token]`, `/api/verification-flow/public/[token]/*`, `/api/verify/session/*`, `/api/session/proof-of-work` | `components/verify-session/*`, `lib/verify-session/*`, `lib/work-canvas/*`, `lib/pow-api/upload-proof-of-work.ts`, `lib/muse-athena.ts` |
| **Remote embeddings** | `/api/session/embed`, `/api/verification-flow/public/[token]/results` | `lib/flow-embedding.ts`, `lib/flow-embedding-store.ts` (`FLOWCFG_EMBEDDINGS_BASE_URL/v1/embed`) |
| **Knowledge regions & simulations** | `/regions/*`, `/api/dashboard/knowledge-regions/*`, `/api/dashboard/region-simulation/*`, `/api/cron/region-simulation-drain`, `/api/v3/knowledge-regions/*` | `lib/regions/*`, `lib/ai/openrouter.ts` |
| **Public v3 REST + MCP + OAuth** | `/api/v3/*`, `/api/mcp`, `/api/oauth/*`, `/.well-known/oauth-*` | `lib/pow-api/auth.ts`, `lib/pow-api/scopes.ts`, `lib/pow-api/agent-tool-surface.ts`, `lib/pow-api/mcp-tools/*`, `lib/pow-api/mcp-oauth/*` |
| **LTI 1.3 Advantage** | `/lti/*`, `/api/lti/*` | `lib/lti/*` |
| **Organizations, SSO & credits** | `/organization`, `/pricing`, `/api/organization/*`, `/api/stripe/*`, `/api/check-usage`, `/auth/workos/*` | `lib/organization/*`, `lib/credits/*`, `lib/stripe/client.ts`, `lib/workos/*` |

---

## 2. Primary Request Lifecycles

### A. Public Verification Flow (`/v/[token]`)
```
1. GET  /v/[token]                                  -> SSR shell; client loads public metadata from GET /api/verification-flow/public/[token]
2. POST /api/verification-flow/public/[token]       -> Debits session credits (credit_ledger), inserts public.sessions (kind='verify',
                                                       private_token_hash), returns { identity, sessionId, privateToken }
3. POST /api/verify/session/branch-model            -> Prepares branch field from author seed or LLM
4. Live session capture (authenticated via sessionId + privateToken):
   - POST /api/verify/session/canvas                -> Persists Excalidraw PoW blob + public.proof_of_work row
   - POST /api/verify/session/speech                -> Persists speech_start / speech_stop transcript PoW
   - POST /api/verify/session/idle                  -> Persists idle_heartbeat PoW
   - POST /api/verify/session/trace                 -> Persists thought-trace PoW
   - POST /api/verify/session/policy-infer          -> Infers active branch node during work
5. Session completion:
   - POST /api/verification-flow/public/[token]/results (and/or POST /api/session/embed)
   -> Calls external FLOWCFG_EMBEDDINGS_BASE_URL/v1/embed -> persists idempotent 96-dim row in public.session_embeddings
      (enforced by partial unique index idx_session_embeddings_owner_run_uidx on (owner_user_id, run_id))
```

### B. Durable Knowledge Region Simulation
```
1. POST /api/dashboard/region-simulation (or /api/v3/knowledge-regions)
   -> Enqueues public.region_simulation_jobs row (family: 'exploration' | 'ai_use') and runs 1 tick.
2. Cron (Vercel Cron or self-hosted cron container) calls POST /api/cron/region-simulation-drain
   with Authorization: Bearer $CRON_SECRET every minute.
3. Each tick acquires an atomic 65s lease via Postgres RPC:
   public.acquire_region_simulation_job_lease(p_job_id, p_lease_owner, p_lease_ms)
4. Exploration ticks walk the virtual canvas board; AI-use ticks call OpenRouter with the
   organization's AES-256-GCM sealed key (ORG_SECRETS_ENCRYPTION_KEY), usage.include=true,
   Retry-After backoff on 429, and strict OPENROUTER_JOB_MAX_USD enforcement before & after each round.
5. Completed samples persist to public.session_embeddings + public.proof_of_work and refresh
   public.knowledge_regions centroids/clusters.
```

### C. Credits-Only Billing & Auth
- **Entitlements:** Every new account starts with `STARTER_CREDIT_GRANT` credits (`public.credit_ledger` + `public.profiles.credit_balance`). All authenticated accounts can create protocols, regions, API keys, and OAuth tokens without legacy subscription gates.
- **Stripe:** One-time credit pack checkout (`credits_100`, `credits_500`, `credits_2000`) via inline `price_data` (`POST /api/stripe/create-checkout`) fulfilled by `POST /api/stripe/webhook` (`checkout.session.completed`).
- **API Scopes:** `protocols:read`, `protocols:write`, `knowledge-regions:read`, `knowledge-regions:write`, `sessions:read`, `sessions:write`, `org:read`, `org:write`, `*` (enforced strictly by `lib/pow-api/scopes.ts`).

---

## 3. Database schema (25 public tables)

Single clean-start baseline: `supabase/migrations/20261128120000_baseline.sql`  
Forward upgrades for existing DBs: `supabase/upgrade/*.sql`  
Generated TS types: `lib/supabase/database.types.ts` (wired into `lib/supabase/{admin,server,client}.ts`).

- **Auth & Orgs:** `profiles`, `organizations`, `organization_members`, `organization_invites`, `organization_guest_users`, `protocol_settings`
- **Verification & Regions:** `verify_flows`, `flow_links`, `sessions`, `proof_of_work`, `embedding_models`, `session_embeddings`, `knowledge_regions`, `region_simulation_jobs`
- **Credits & Stripe:** `credit_ledger`, `pending_checkouts`
- **API & MCP OAuth:** `agent_api_keys`, `mcp_oauth_clients`, `mcp_oauth_authorization_codes`, `mcp_oauth_tokens`
- **LTI 1.3:** `lti_platforms`, `lti_tool_keys`, `lti_oidc_state`, `lti_launches`, `lti_context_regions`

---

## 4. Environment & Security Boundaries

- **Client-safe env:** `lib/env.public.ts` (`NEXT_PUBLIC_*` only).
- **Server-only env:** `lib/env.ts` (`import "server-only"`) + `GET /api/health` (reports readiness without leaking secret values).
- **Request proxy:** `proxy.ts` (Next.js 16 convention) refreshes Supabase auth cookies and gates `/dashboard`.
- **Blob storage:** Defaults to xAI Files (`BLOB_STORE=xai`); set `BLOB_STORE=fs` + `BLOB_STORE_DIR` for local or on-prem self-hosted deployments.
- **LLM backend:** Defaults to xAI (`XAI_API_KEY`); set `AI_BASE_URL` + `AI_API_KEY` + `AI_MODEL` for any OpenAI-compatible on-prem/local server.
- **Org secrets:** `ORG_SECRETS_ENCRYPTION_KEY` (AES-256-GCM). Cron drain: `CRON_SECRET`.

---

## 5. Module names after the verification cut

Feature folders: `lib/protocols/`, `lib/verify-session/`, `lib/work-canvas/`, `lib/regions/`, `lib/session-*.ts` (session chrome, PoW, thought). Canvas types still say `IleWorkCanvas*`. Table constants still export `WORKSPACES_TABLE` / `BLOCKS_TABLE`; those tables are dropped. `sessions.kind` is `verify` only.
