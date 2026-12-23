# Uncertain Systems

The Uncertain Systems application (this repository is named `openlesson`). Live at [uncertain.systems](https://uncertain.systems).

It is the product host for **Embeddable Knowledge Verification Protocols** (`create_protocol` / `POST /api/v3/protocols`). Each protocol is built around The Protocol Challenge. The app also hosts knowledge regions, organizations, sessions, storage, org theming, session chat with the organization’s LLM, and LTI 1.3 launches from Moodle and Canvas. The public API is REST at `/api/v3/*` (OpenAPI at `/api/v3/openapi.json`) and JSON-RPC MCP at `/api/mcp`.

## Role and dependencies

The app mounts **Unsys Canvas 0.8.0** as the session board (`unsys-canvas@^0.8.0` from npm). The board emits raw changes; this app maps them into proof-of-work events in the `pow-v1` catalog, runs policy inference against the uncertainty model on the server, and sends tagged payloads to the embeddings service (`FLOWCFG_EMBEDDINGS_BASE_URL`, field `pow_catalog_version`). See [`docs/POW_CATALOG.md`](./docs/POW_CATALOG.md) and [`docs/EMBEDDINGS_API.md`](./docs/EMBEDDINGS_API.md).

The canvas package does not know about sessions, proof of work, or embeddings. The embeddings service does not know about this app or the board. LMS sandboxes used for LTI demos live in `unsys-moodle` and `canvas-lms-sandbox`. The presentation hub is `/demo`: canvas with a problem, visual class results, and the Moodle walkthrough at `/demo/moodle`. `/demo/canvas` redirects to `/demo`.

Concepts: [`docs/CONCEPTS.md`](./docs/CONCEPTS.md) · Architecture: [`ARCHITECTURE.md`](./ARCHITECTURE.md)

## Local setup

**Prerequisites:** Node.js `>= 20.9.0` and Docker (for local Supabase).

```bash
git clone https://github.com/dncolomer/openlesson.git
cd openlesson
npm install
npm run dev:local
```

`npm run dev:local` starts local Supabase, writes local URL and keys into `.env.local`, generates local-only secrets if missing, starts mock embeddings and chat servers, seeds a demo org and protocol, and runs the Next.js app at [http://localhost:3000](http://localhost:3000). Pass `--real-ai` or `--real-embeddings` to use real keys already present in `.env.local`.

- `npm run dev:local:reset` — wipe the local database and reseed
- `npm run dev:local:stop` — stop local Supabase and mock servers
- `npm run e2e:local` — local end-to-end suite against PostgreSQL 16 and mocks

Environment variable names are listed in [`.env.local.example`](./.env.local.example). The ones this app relies on most:

| Name | Role |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL` | Supabase (production / main) |
| `STAGING_NEXT_PUBLIC_SUPABASE_URL`, `STAGING_SUPABASE_DB_URL` | Staging branch database |
| `NEXT_PUBLIC_APP_URL` | Public app origin |
| `FLOWCFG_EMBEDDINGS_BASE_URL`, `FLOWCFG_EMBEDDINGS_API_KEY` | Embeddings host |
| `EMBEDDINGS_INTERNAL_SECRET` | Shared secret for `POST /api/internal/embeddings/authorize` |
| `XAI_API_KEY` | Default LLM and speech-to-text |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` | Optional OpenAI-compatible LLM override |
| `AI_CANVAS_ASK_MODEL`, `AI_CANVAS_COMMAND_MODEL` | Optional board chat / command models |
| `MCP_OAUTH_SECRET`, `LTI_COOKIE_SECRET`, `ORG_SECRETS_ENCRYPTION_KEY`, `CRON_SECRET` | Signing and sealing secrets |
| `REGION_SIM_AI_USE` | Region simulation flag (model spend is configured on the embeddings host) |

Do not commit `.env.local` or real values. E2E account names are in [`.env.e2e.example`](./.env.e2e.example).

## Scripts and checks

```bash
npm run check            # lint, typecheck, knip, API-doc drift, tests, locale parity
npm run test             # vitest
npm run build            # production Next.js build
npm run db:migrate       # apply pending SQL migrations
npm run db:check-drift   # schema drift against the linked database
```

## Deploy

Hosted production runs on Vercel with Supabase for the database and auth. Invoices and org provisioning happen outside the app (`scripts/provision-org.mjs`). Path embeddings are called as a remote service; self-hosted deployments still need that host (or the local mocks).

## Embeddings host

Separate Bearer REST API at `FLOWCFG_EMBEDDINGS_BASE_URL`. App MCP at `POST /api/mcp` does not proxy these routes. Call them **reference embeddings**, not reference solutions. Integrator contract: [`docs/EMBEDDINGS_API.md`](./docs/EMBEDDINGS_API.md) and `/skill.md`.

| Method | Path |
| :--- | :--- |
| `POST` / `GET` | `/v1/problems/{id}/reference-embeddings` (alias `/references`) |
| `GET` | `/v1/problems/{id}/uncertainty-tree` |
| `POST` | `/v1/problems/{id}/distance` (response sections `reference_embeddings` and `uncertainty_tree`) |
| `POST` | `/v1/signals/tree-mismatch` (supported) |
| `POST` / `GET` | `/v1/uncertainty-models` and `/v1/uncertainty-models/{id}` (supported) |

## License

Copyright (c) 2026 Daniel Colomer

The Uncertain Systems app is licensed under the [GNU Affero General Public License v3.0](LICENSE). If your use case cannot accommodate AGPL terms, contact daniel@uncertain.systems about a commercial license.

This license covers this repository only. It does not cover:

- The separate hosted embeddings service or its models
- The Uncertain Systems name and logos

The `unsys-canvas` dependency is MIT licensed.
