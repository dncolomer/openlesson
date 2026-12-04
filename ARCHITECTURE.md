# Architecture — Uncertain Systems

Runtime architecture, request lifecycles, data model, and module boundaries of the verification-only Uncertain Systems codebase.

Product ontology (what is live vs leftover TypeScript names): [`docs/CONCEPTS.md`](./docs/CONCEPTS.md).

---

## 1. Core Subsystems

| Subsystem | Routes / Entry Points | Core Modules |
|---|---|---|
| **Protocols** | `/v/[token]`, `/prepare/[token]`, `/preview/[token]`, `/api/v3/protocols/*`, `/api/v3/protocol-settings/*` | `lib/product-flow.ts`, `lib/protocols/*`, `lib/flow-unsys-seed.ts`, `lib/author-unsys-model.ts` |
| **Live session & PoW** | `/v/[token]`, `/verify/session/[token]`, `/api/verification-flow/public/[token]/*`, `/api/verify/session/*`, `/api/session/proof-of-work` | `components/verify-session/*`, `lib/verify-session/*`, `lib/work-canvas/*`, `lib/pow-api/upload-proof-of-work.ts`, `lib/muse-athena.ts` |
| **Remote embeddings** | `/api/session/embed`, `/api/verification-flow/public/[token]/results` | `lib/flow-embedding.ts`, `lib/flow-embedding-store.ts` (`FLOWCFG_EMBEDDINGS_BASE_URL/v1/embed`) |
| **Knowledge regions & simulations** | `/api/v3/knowledge-regions/*`, `/api/cron/region-simulation-drain`, `/api/lti/*` | `lib/regions/*`, `lib/flowcfg-simulate-api.ts` |
| **Public v3 REST + MCP + OAuth** | `/api/v3/*`, `/api/mcp`, `/api/oauth/*`, `/.well-known/oauth-*` | `lib/pow-api/auth.ts`, `lib/pow-api/scopes.ts`, `lib/pow-api/agent-tool-surface.ts`, `lib/pow-api/mcp-tools/*`, `lib/pow-api/mcp-oauth/*` |
| **LTI 1.3 Advantage** | `/lti/*`, `/api/lti/*` | `lib/lti/*` |
| **Organizations & hosted fees** | `/pricing`, operator CLI `scripts/provision-org.mjs` | `lib/organization/*`, `lib/embeddings/*` |

---

## 2. Primary Request Lifecycles

### A. Public Verification Flow (`/v/[token]`)
```
1. GET  /v/[token]                                  -> SSR shell; client loads public metadata from GET /api/verification-flow/public/[token]
2. POST /api/verification-flow/public/[token]       -> Inserts public.sessions (kind='verify',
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
1. POST /api/v3/knowledge-regions
   -> Enqueues public.region_simulation_jobs row (family: 'exploration' | 'ai_use') and runs 1 tick.
2. Cron (Vercel Cron or self-hosted cron container) calls POST /api/cron/region-simulation-drain
   with Authorization: Bearer $CRON_SECRET every minute.
3. Each tick acquires an atomic 65s lease via Postgres RPC:
   public.acquire_region_simulation_job_lease(p_job_id, p_lease_owner, p_lease_ms)
4. The first tick starts one job on the simulation host (POST /simulate/jobs, idempotent on the
   job id). Later ticks poll it (GET /simulate/jobs/{id}); the host runs the simulation and pays
   for any model calls with its own key and per-job USD cap.
5. Finished samples persist to public.session_embeddings + public.proof_of_work and refresh
   public.knowledge_regions centroids/clusters.
```

### C. Hosted platform + embeddings fees
- **Access:** Operator-provisioned org + service user + `sk_` key. Bearer/MCP calls need a valid active key and org membership. There is no plan gate and no self-serve signup.
- **Fees:** Hosted monthly platform fee plus Path embeddings monthly fee with a usage cap. Self-host pays the embeddings license. Invoices happen outside the app.
- **API Scopes:** `protocols:read`, `protocols:write`, `knowledge-regions:read`, `knowledge-regions:write`, `sessions:read`, `sessions:write`, `org:read`, `org:write`, `*` (enforced strictly by `lib/pow-api/scopes.ts`).

---

## 3. Database schema (25 public tables)

Single clean-start baseline: `supabase/migrations/20261128120000_baseline.sql`  
Forward upgrades for existing DBs: `supabase/upgrade/*.sql`  
Generated TS types: `lib/supabase/database.types.ts` (wired into `lib/supabase/{admin,server,client}.ts`).

- **Auth & Orgs:** `profiles`, `organizations`, `organization_members`, `organization_invites`, `organization_guest_users`, `protocol_settings`
- **Verification & Regions:** `verify_flows`, `flow_links`, `sessions`, `proof_of_work`, `embedding_models`, `session_embeddings`, `knowledge_regions`, `region_simulation_jobs`
- **API & MCP OAuth:** `agent_api_keys`, `embeddings_api_keys`, `interface_tokens`, `mcp_oauth_clients`, `mcp_oauth_authorization_codes`, `mcp_oauth_tokens`
- **LTI 1.3:** `lti_platforms`, `lti_tool_keys`, `lti_oidc_state`, `lti_launches`, `lti_context_regions`

---

## 4. Environment & Security Boundaries

- **Client-safe env:** `lib/env.public.ts` (`NEXT_PUBLIC_*` only).
- **Server-only env:** `lib/env.ts` (`import "server-only"`) + `GET /api/health` (reports readiness without leaking secret values).
- **Request proxy:** `proxy.ts` (Next.js 16 convention) refreshes Supabase auth cookies on public protocol routes.
- **Blob storage:** Hosted default is xAI Files (`BLOB_STORE` unset or `xai`). Switch with config only: `BLOB_STORE=fs` + `BLOB_STORE_DIR` for a local/on-prem disk, or `BLOB_STORE=openai-compatible` with `AI_BASE_URL` / `AI_API_KEY` for an OpenAI-compatible Files host (including a Files API in front of an EU S3-compatible bucket). Org backends can override the same settings per organization.
- **LLM backend:** Defaults to xAI (`XAI_API_KEY`); set `AI_BASE_URL` + `AI_API_KEY` + `AI_MODEL` for any OpenAI-compatible on-prem/local server. Org backends can override provider URL, key, and model without a code change.
- **Org secrets:** `ORG_SECRETS_ENCRYPTION_KEY` (AES-256-GCM). Cron drain: `CRON_SECRET`.

---

## 5. Module names after the verification cut

Feature folders: `lib/protocols/`, `lib/verify-session/`, `lib/work-canvas/`, `lib/regions/`, `lib/session-*.ts` (session chrome, PoW, thought). Canvas types still say `IleWorkCanvas*`. Table constants still export `WORKSPACES_TABLE` / `BLOCKS_TABLE`; those tables are dropped. `sessions.kind` is `verify` only.
