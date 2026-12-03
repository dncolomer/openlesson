# University VM spec — Uncertain Systems (self-hosted)

Sizing plan for a university IT team to run the whole Uncertain Systems stack on Linux virtual machines. No managed cloud services are assumed. Numbers come from the current application and Path embeddings/simulation service code, plus conservative operator headroom. They are not measured from a production campus load test.

This document is a capacity and operations plan, not a install playbook.

---

## 1. What you actually run

Three application layers, plus outbound HTTPS to an LLM provider if AI-use region simulations are enabled.

| Layer | What it is | Runtime |
|---|---|---|
| **App** | Next.js 16 (Node.js ≥ 20.9; **Node 22 LTS recommended** so it matches the embeddings host). Serves learner/instructor UI, public protocol links, REST `/api/v3`, MCP, LTI 1.3, and a 1-minute cron drain. | `next start` (default port **3000**) |
| **Backend** | PostgreSQL **16** with the Uncertain Systems schema and RLS. The app talks to it through the **Supabase JS/SSR clients** (Auth + PostgREST + optional Storage). You can run official self-hosted Supabase containers *or* Postgres 16 plus GoTrue, PostgREST, and Storage. | Docker Compose or equivalent |
| **Path embeddings + simulation host** | Separate Next.js 16 service (Node **22.x**, default port **8787**). `POST /v1/embed` encodes one session; `POST /simulate/jobs` + `GET /simulate/jobs/{id}` run knowledge-region simulations. | `next start --port 8787` |

**GPU: none.** Encoding is a small CPU-only forward pass in Node. Simulation exploration walks are CPU. There is no CUDA, ONNX runtime, or GPU-backed inference in the embeddings service. Do not provision GPUs.

### Supabase pieces the app uses

| Service | Needed? | Why |
|---|---|---|
| PostgreSQL 16 | **Yes** | All tables, RLS, RPC `acquire_region_simulation_job_lease` |
| Auth (GoTrue) | **Yes** | Instructor/org login via `@supabase/ssr` cookies |
| PostgREST / Kong API | **Yes** | Browser and server Supabase clients |
| Storage | **Yes, small** | Bucket `org-aesthetics` (custom org images, 4 MiB × 24 files). Proof of work does **not** live here. |
| Realtime | **No** | Live sessions POST HTTP; `session-realtime-pow` is a client helper name, not Supabase Realtime |
| Edge Functions | **No** | No `functions.invoke` and no `/functions/v1` usage |
| Studio / Inbucket | Optional | Admin UI and local mail catcher only |

Proof-of-work blobs (canvas snapshots, speech, traces) go to the **filesystem blob store** on campus (`BLOB_STORE=fs` + `BLOB_STORE_DIR`). The hosted default is an external Files API; do not use that on university VMs unless the university has already approved that vendor.

### Background work

- **App cron:** `GET` or `POST /api/cron/region-simulation-drain` every minute with `Authorization: Bearer $CRON_SECRET`. Route `maxDuration` is **60 s**. Drain cap is **10 jobs**, wall-clock stop at **45 s**, persist budget **35 s**, host page size **25** samples, **65 s** Postgres lease.
- **Embeddings host jobs:** one durable workflow per region simulation (local Node world on a single process, or a Postgres-backed workflow world if you run multiple embeddings processes). Exploration samples run in batches of **12**. AI-use samples are sequential slices (up to **12** LLM rounds per sample) paid by the embeddings host.
- **Live session writes:** canvas proof-of-work uploads are debounced **4 s** per client; several concurrent POSTs per active learner are normal.

### Concurrency assumptions used below

| Tier | Concurrent live learners | Concurrent instructors | Region sim jobs in flight | Embed requests |
|---|---|---|---|---|
| Minimum (1 course, ~50–200 learners) | 30–50 at exam time | 1–3 | 1 job (60 exploration samples default: 5 strategies × 12) | tens/minute at session end |
| Recommended (2,000–5,000 learners) | 200–400 at peak | 10–30 | 2–4 jobs | hundreds/minute at peak |

---

## 2. Data growth (per 1,000 learner sessions)

Vectors are **96 floats** stored as **JSONB** (not `pgvector`). One session embedding row also stores `raw` (the recoverable Path payload). A second 96-d vector may exist in `session_embedding_vectors` for an extra Path model. Proof-of-work **files** dominate disk; Postgres rows are smaller.

| Store | Typical per session | Per 1,000 sessions | Notes |
|---|---|---|---|
| Postgres: `sessions` + `field_model` | 30–150 KiB | **30–150 MiB** | Hidden-state tree JSON |
| Postgres: `session_embeddings` (`vector` + `raw` + `channel_vectors`) | 40–200 KiB | **40–200 MiB** | Raw PoW-derived JSON is the bulk; 96-d vector itself is ~1–2 KiB JSON |
| Postgres: extra model row | 2–8 KiB | **2–8 MiB** | Optional second 96-d JSONB |
| Postgres: `proof_of_work` metadata | 20–150 KiB | **20–150 MiB** | One row per snapshot/event; `xai_file_id` is the blob key even on `fs` |
| Filesystem blobs (`BLOB_STORE_DIR`) | 0.5–4 MiB typical; 8+ MiB if speech/EEG | **0.5–4 GiB** (plan **8 GiB** headroom) | Canvas JSON snapshots every ~4 s while drawing |
| Embeddings SQLite encode cache | ~2–10 KiB per distinct raw | **few tens of MiB** per 1,000 unique encodes | Path `.data/embeddings.sqlite` |

**Planning figure:** budget **~5 GiB total growth per 1,000 completed learner sessions** (Postgres + blobs), of which **~80–90% is blob files**. Simulated region samples add similar Postgres rows but usually smaller blobs (synthetic traces). A default exploration job (5 × 12 = 60 samples) is roughly **60 extra “sessions”** of embedding+PoW data, not 1,000 learners.

Keep `BLOB_STORE_DIR` and Postgres data on **SSD**. Product policy is not to delete proof-of-work rows or files.

---

## 3. Minimum spec — pilot (one course, ~50–200 learners)

**One Linux VM is enough** if the university accepts a single failure domain. Do not put this VM on spinning disk.

| Item | Spec |
|---|---|
| **Count** | 1 VM |
| **vCPU** | **4** (x86_64 or arm64) |
| **RAM** | **16 GiB** (8 GiB will boot a Postgres-only mock stack; full Auth+PostgREST+Storage+two Node apps needs 16) |
| **Disk** | **200 GiB SSD** (NVMe preferred). Layout: 40 GiB OS+images, 40 GiB Postgres, 80 GiB blobs, 20 GiB embeddings cache/logs, 20 GiB spare |
| **OS** | Ubuntu 24.04 LTS or Debian 12 |
| **GPU** | None |

### Memory split (same VM)

| Process | RAM | vCPU share |
|---|---|---|
| OS + Docker + reverse proxy | 2 GiB | 0.5 |
| Postgres 16 | 4 GiB `shared_buffers` ~1 GiB | 1 |
| GoTrue + PostgREST + Storage (+ Kong if using the full Supabase compose) | 3 GiB | 1 |
| App (`next start`) | 2–3 GiB | 1 |
| Embeddings/simulation (`next start --port 8787`) | 2–3 GiB | 1 |
| Cron (`curl` every minute) | negligible | — |

### Services / containers

- Reverse proxy with TLS (Caddy or nginx) on **443**
- App Node process
- Embeddings Node process (workflow **Local World** — one process only)
- Postgres 16
- GoTrue, PostgREST, Storage (and Kong if you use the standard self-hosted Supabase compose)
- Optional: Mail (SMTP for Auth invites) as a university relay, not a public MTA on this VM
- systemd timer or cron for `/api/cron/region-simulation-drain`

Skip Realtime, Edge Functions, and Studio in production if you want a smaller compose.

### Network / ports

Expose **443** only. Keep 3000, 8787, 5432, 54321, and Storage/S3-compatible ports on localhost or a private network.

| Port | Bind | Role |
|---|---|---|
| 443/tcp | public | HTTPS: app (and, if you choose, Supabase API under a second hostname) |
| 80/tcp | public | ACME HTTP-01 only, then redirect |
| 3000 | localhost | App |
| 8787 | localhost | Embeddings/simulation (app calls `FLOWCFG_EMBEDDINGS_BASE_URL`) |
| 5432 | localhost / private | Postgres |
| 8000 / 54321 | localhost / private | Kong or PostgREST (Supabase URL) |
| 5000 | localhost | GoTrue if not behind Kong |

Firewall: LMS (Moodle/Canvas) and learners must reach **443**. The VM must reach the LLM provider (see §6) and the LMS token/JWKS URLs (outbound HTTPS).

### Backups (pilot)

Daily `pg_dump` of Postgres + rsync/snapshot of `BLOB_STORE_DIR` and the embeddings SQLite cache. Retain 14 days. No HA.

---

## 4. Recommended spec — department (2,000–5,000 learners)

**Three VMs.** Splits I/O (blobs + Postgres) from CPU (embeddings jobs) and keeps LTI/app restarts from taking down the database.

| VM | Role | vCPU | RAM | Disk |
|---|---|---|---|---|
| **app** | Reverse proxy, Uncertain Systems `next start` (2 Node workers), cron | **4** | **8 GiB** | **40 GiB SSD** |
| **data** | Postgres 16 + GoTrue + PostgREST + Storage + blob volume | **4** | **16 GiB** | **500 GiB SSD** (grow blobs first) |
| **embed** | Embeddings/simulation `next start` | **4** | **8 GiB** | **80 GiB SSD** (SQLite cache + workflow local state + spend log) |

**OS:** Ubuntu 24.04 LTS on all three. **GPU: none.** Optional fourth VM or university SMTP/IdP is out of scope.

If peak exam concurrency exceeds ~400 simultaneous canvas sessions, add a second **app** VM behind the same TLS hostname (sticky cookies for Auth). Do **not** run two embeddings processes on Local World without a shared workflow backend — jobs would not see each other. For two embeddings nodes, use the workflow **Postgres World** (dedicated small database on the data VM) so job ids stay unique.

### Services / containers

**app**

- nginx/Caddy (TLS, HTTP/2)
- Two `next start` workers (or one worker + `node --max-old-space-size=2048`)
- systemd timer → drain cron (one instance only; use a lock so two app nodes do not double-drain)

**data**

- Postgres 16 (WAL on SSD)
- GoTrue, PostgREST, Storage
- Directory for `BLOB_STORE_DIR` (NFS is acceptable if latency is low; local SSD is better)
- Nightly dump to a separate backup target (another volume or campus backup)

**embed**

- Single embeddings Node process (or Postgres World + N workers)
- Persistent volume for `CACHE_DB_PATH` and `SIM_SPEND_LOG`

Redis is **not required**. Production rate limits fall back to an in-process map unless `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are set. On campus, either accept per-process limits or put a Redis-compatible REST limiter on the private network.

### Backups and HA

| Concern | Recommendation |
|---|---|
| Postgres | Daily logical dump + continuous WAL archive if the campus already does PITR. Optional hot standby (same major version) for read failover; promote manually. |
| Blobs | Snapshot `BLOB_STORE_DIR` with the dump (same hour). Without blobs, embeddings cannot be rebuilt from PoW metadata alone in a useful way. |
| Secrets | University secret store; never in git. |
| App HA | Two app VMs + health checks on `/api/health`. |
| Embeddings HA | Cold spare VM with the same image; failover is DNS/proxy cutover. Active-active needs Postgres World. |
| Cron HA | Exactly one drain scheduler. |
| RPO / RTO (informal) | Daily dump ⇒ up to 24 h data loss unless WAL; restore of 500 GiB SSD is hours, not minutes. |

---

## 5. LTI / Moodle / Canvas

LTI 1.3 Advantage is served **from the app origin**. Launch cookies are `Secure` + `SameSite=None`, so **public HTTPS with a real certificate is mandatory**. HTTP will not keep the launch session.

Tool URLs (all on `NEXT_PUBLIC_APP_URL`):

| Use | Path |
|---|---|
| OIDC login | `/lti/login` |
| Launch | `/lti/launch` |
| JWKS | `/lti/jwks` |
| Deep linking | `/lti/deep-link` |

LMS admin needs: tool domain, those four URLs, and the tool JWKS. The app stores platform issuer, client id, OIDC login URL, token URL, platform JWKS, and deployment ids in `lti_platforms`.

**Bidirectional network**

- **Inbound:** Moodle/Canvas and student browsers → app **443**.
- **Outbound:** app → LMS OAuth token URL and JWKS (grade passback / NRPS). Allow those LMS hostnames on the egress firewall.

Put the public hostname in `NEXT_PUBLIC_APP_URL` before registering the tool. Changing the domain later means re-registering LTI on every LMS.

---

## 6. Outbound LLM (OpenRouter and chat)

Two different LLM paths:

1. **In-app chat / branch-model generation / optional STT** — the **app**. Default hosted vendor is xAI (`XAI_API_KEY`). Campus should set `AI_BASE_URL` + `AI_API_KEY` + `AI_MODEL` to an OpenAI-compatible endpoint (Ollama, vLLM, or a university gateway).
2. **AI-use knowledge-region simulations** — the **embeddings host** only. It calls OpenRouter Chat Completions (`OPENROUTER_API_KEY`, optional `OPENROUTER_BASE_URL`, default `https://openrouter.ai/api/v1`). Callers **must not** send a model key in `POST /simulate/jobs`. Per-job cap `SIM_JOB_MAX_USD` (default **5**); host-wide `SIM_BUDGET_USD` (default **50**). Round timeout **25 s**, **2** attempts.

**University options for AI-use simulations**

| Option | What to do |
|---|---|
| Allow OpenRouter | Egress HTTPS to `openrouter.ai` (and whatever CDN it uses) from the **embed** VM. Store `OPENROUTER_API_KEY` only there. |
| Swap the base URL | Point `OPENROUTER_BASE_URL` at a campus OpenAI-compatible proxy **if** it implements Chat Completions plus `usage.cost` (or token fields the host can estimate). Catalog ids still expect the host’s built-in model slugs unless you change that service. |
| Disable AI-use | Omit `OPENROUTER_API_KEY`. Exploration-strategy simulations still run (CPU only). App flag `REGION_SIM_AI_USE=0` hides/disables the feature on the Uncertain Systems side. |

Exploration simulations do not need an LLM. Learner-facing canvas chat does not use OpenRouter; it uses the app’s `AI_*` / `XAI_*` settings.

---

## 7. Environment variables and secrets (names only)

No values. Production required keys are those enforced by `REQUIRED_PRODUCTION_ENV_KEYS` plus the self-host blob and embeddings-host settings.

### Uncertain Systems app

**Required in production**

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FLOWCFG_EMBEDDINGS_BASE_URL`
- `FLOWCFG_EMBEDDINGS_API_KEY`
- `ORG_SECRETS_ENCRYPTION_KEY`
- `CRON_SECRET`
- `MCP_OAUTH_SECRET`
- `LTI_COOKIE_SECRET`

**Required for on-prem blobs**

- `BLOB_STORE` (`fs`)
- `BLOB_STORE_DIR`

**Database ops (migrations / dumps, not the Next runtime)**

- `SUPABASE_DB_URL`

**LLM / media (pick a campus-compatible set)**

- `AI_BASE_URL`
- `AI_API_KEY`
- `AI_MODEL`
- `AI_CANVAS_ASK_MODEL`
- `AI_CANVAS_COMMAND_MODEL`
- `XAI_API_KEY` (only if you keep the hosted default chat/STT/Files)
- `XAI_MANAGEMENT_API_KEY`
- `XAI_TEAM_ID`

**Optional**

- `EMBEDDINGS_INTERNAL_SECRET` (org `emb_` keys; embeddings host must POST `/api/internal/embeddings/authorize`)
- `REGION_SIM_AI_USE` (`0` to disable)
- `OPENROUTER_BASE_URL` (app-side override; AI-use spend is on the embeddings host)
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `SENTRY_DSN`
- `OTEL_EXPORTER_OTLP_ENDPOINT`

**Public (browser)** — only `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

### Path embeddings / simulation host

- `EMBEDDINGS_API_KEY`
- `EMBEDDINGS_AUTH_URL` (app authorize URL, if using org keys)
- `EMBEDDINGS_INTERNAL_SECRET`
- `CACHE_DB_PATH`
- `OPENROUTER_API_KEY`
- `OPENROUTER_BASE_URL`
- `SIM_BUDGET_USD`
- `SIM_JOB_MAX_USD`
- `SIM_SPEND_LOG`
- `NEXT_PUBLIC_APP_URL` (Referer header only)

### Supabase / Postgres (typical self-host names; product does not invent these)

JWT secret aligned with `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`, `POSTGRES_PASSWORD`, Auth `SITE_URL` / redirect URLs matching `NEXT_PUBLIC_APP_URL`, SMTP settings for GoTrue.

---

## 8. Unknowns and assumptions

- **No campus load test** exists in-repo. vCPU/RAM are derived from process count, cron caps, JSONB vector size, and typical Node/Postgres operator practice.
- **Blob size per session varies widely.** Silent short sessions are small; long canvas + speech + EEG sessions can exceed the 5 GiB / 1,000-session planning figure.
- **Self-hosted Supabase compose image count** is larger than “Postgres + three sidecars.” If the university’s compose includes Analytics/Realtime/Studio, add **4 GiB RAM** to the data VM.
- **Workflow Local World** is single-node. Multi-node embeddings HA is not turnkey.
- **OpenRouter catalog slugs** (GPT Mini, Claude Sonnet, Gemini, Grok, …) may be blocked by campus policy even when a proxy is allowed. Exploration sims still work without them.
- **Email confirmation** for Auth is off in the local `supabase/config.toml`; production GoTrue should use the university SMTP and approved `SITE_URL`.
- **IdP (SAML/OIDC campus SSO)** is not built into the app; LTI is the LMS path. Campus SSO would sit in front of GoTrue or the LMS, not inside Uncertain Systems.
- **IPv6, HTTP/3, and WAF** are campus choices; the app only needs TLS 1.2+ and stable HTTPS.
- **Embeddings license / model files** ship with that service; this spec does not cover legal licensing, only VM resources.
- **Node versions:** app `engines` is `>=20.9.0`; embeddings host `engines` is `22.x`. Run **22 LTS** on both.
- **In-memory rate limit** on multiple app workers is per process. Department scale should add a shared limiter or accept coarse limits.
- **Health:** `/api/health` reports feature readiness without printing secret values; use it for load-balancer checks.

---

## 9. Quick comparison

| | Minimum (pilot) | Recommended (department) |
|---|---|---|
| Learners | ~50–200, one course | ~2,000–5,000 |
| VMs | 1 | 3 (app, data, embed) |
| vCPU total | 4 | 12 |
| RAM total | 16 GiB | 32 GiB |
| Disk | 200 GiB SSD | 40 + 500 + 80 GiB SSD |
| GPU | None | None |
| HA | None; daily dump | App N+1, Postgres backup + optional replica, embeddings cold spare |
| LLM egress | Optional (`AI_*`); OpenRouter only if AI-use sims enabled | Same; isolate OpenRouter key on embed VM |
