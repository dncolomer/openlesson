# Uncertain Systems

**Embeddable Knowledge Verification Protocols. Verify understanding through proof of work.**

Uncertain Systems is an open-source platform for **Embeddable Knowledge Verification Protocols** (`create_protocol` / `POST /api/v3/protocols`) and **Knowledge Regions** (`create_knowledge_region` / `POST /api/v3/knowledge-regions`), with full JSON-RPC MCP parity at `/api/mcp` and OpenAPI spec at `/api/v3/openapi.json`. Proof of work is recorded in the product UI.

Live at [uncertain.systems](https://uncertain.systems) · Concepts: [`docs/CONCEPTS.md`](./docs/CONCEPTS.md) · Architecture: [`ARCHITECTURE.md`](./ARCHITECTURE.md)

---

## Quickstart (Zero-Config Local Dev)

**Prerequisites:** Node.js `>= 20.9.0` and Docker Desktop (for local Supabase).

```bash
git clone https://github.com/dncolomer/openlesson.git
cd openlesson
npm install
npm run dev:local
```

`npm run dev:local` automatically:
1. Verifies Docker is running and boots local Supabase (`supabase/config.toml` + baseline migration).
2. Reads local Supabase URL and keys from `supabase status -o env` and merges them into `.env.local` (backing up any existing `.env.local` first and preserving manually configured non-local values).
3. Generates random local-only secrets (`ORG_SECRETS_ENCRYPTION_KEY`, `CRON_SECRET`, `MCP_OAUTH_SECRET`, `LTI_COOKIE_SECRET`) if missing.
4. Starts local mock embeddings, OpenRouter, and OpenAI-compatible chat servers (pass `--real-ai` or `--real-embeddings` to use real keys from `.env.local`).
5. Seeds a demo admin + non-admin user and a sample protocol, then starts `next dev` at `http://localhost:3000`.

Other local commands:
- `npm run dev:local:reset` — wipe local DB and reseed demo users/protocol
- `npm run dev:local:stop` — stop local Supabase and mock servers
- `npm run e2e:local` — run the local end-to-end verification suite against PostgreSQL 16 + mocks

---

## How It Works

Live objects: **Organization** → **Protocol** + **Knowledge Region**. A **session** is one person on one protocol. **Proof of work** is the corpus. **Path embeddings** are derived. **Distance** is the candidate against the region.

Hosted access is operator-provisioned (org, users, LLM/store/embeddings keys, first `sk_` key). Agents talk to REST `/api/v3/*` and MCP `/api/mcp`. Self-host this repo; Path embeddings are a licensed monthly fee with a usage cap. Hosted also pays a monthly platform fee. There is no self-serve signup and no in-app checkout.

1. **Create a protocol** — MCP `create_protocol` / REST `POST /api/v3/protocols` with `challenge` (The Protocol Challenge), files, or `opening_canvas_scene`. Mint `/prepare/{token}` when a human should draw the starting board.
2. **Read or update** — `get_protocol` / `update_protocol`. Upload context with `upload_protocol_file`; generate the Unsys model with `generate_protocol_unsys_seed`.
3. **Create a knowledge region** — `get_knowledge_region_options` then `create_knowledge_region` with `protocol_ids`, `strategy_ids`, and optional `ai_use_catalog_ids`.
4. **Candidates run the protocol** at `/v/[token]`. Excalidraw canvas, speech, idle, thought-trace, and optional Muse EEG proof of work are persisted and embedded via the remote embeddings service.

There is no Learning Map, workspace, Calibrate, or Solve product. Session kind is `verify` only.

Full agent reference: [`public/skill.md`](./public/skill.md) (`/skill.md`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, `proxy.ts`, standalone output) |
| Language | TypeScript (strict) + Zod |
| Styling | Tailwind CSS |
| Database & Auth | Supabase (PostgreSQL 16 + RLS + Auth), LTI 1.3 |
| LLM / AI | xAI, OpenRouter (AI-use simulations), or any OpenAI-compatible `AI_BASE_URL` |
| Billing | Hosted monthly platform fee + Path embeddings monthly fee (invoices outside the app) |
| Canvas & Signals | Unsys Canvas (`unsys-canvas`, Excalidraw peer), Web Speech, optional Muse EEG (Web Bluetooth) |

---

## Common Scripts

```bash
npm run check            # lint (0 warnings) + typecheck (app & scripts) + knip + vitest + locale parity
npm run build            # production Next.js build
npm run dev:local        # zero-config full local stack
npm run e2e:local        # local live E2E suite against PG16 + mocks
npm run db:migrate       # apply pending SQL migrations
npm run db:check-drift   # check schema drift
```

See [`.env.local.example`](./.env.local.example) for all environment variables and [`ARCHITECTURE.md`](./ARCHITECTURE.md) for system design.
