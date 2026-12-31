# Problem catalog v2 (app)

The embeddings service is the source of truth for authored problem content
(title, statement, tags, starting canvas, reference solutions, versions).
This app keeps delivery data on `verify_flows` (owner org, public token,
LTI/share, capture/runner, archived) plus `embeddings_problem_id`.

## Auth

The app and the embeddings service are independent. Each has its own
organizations and keys.

For each app organization, mint an `emb_…` key on the embeddings service
(platform admin there), then store it on the app organization:

- Admin page: `/admin/embeddings-host-keys`
- CLI: `node scripts/provision-org.mjs set-embeddings-host-key --target=staging --org-id=… --key=emb_…`

The secret is sealed with `ORG_SECRETS_ENCRYPTION_KEY`. It is never sent to
the browser and is not logged. Org-scoped calls to the embeddings service use
that key when it is stored. If an organization has no stored embeddings key
yet, every host call (create, edit, publish, picker, tags, embed, distance,
`create_protocol`) falls back to `FLOWCFG_EMBEDDINGS_API_KEY`, same as today.
Problems created that way are owned by the platform key. Daniel can store a
per-org `emb_…` key later. `FLOWCFG_EMBEDDINGS_API_KEY` is also the platform
key for admin/maintenance (for example marking a problem public).

`POST /api/internal/embeddings/authorize` stays until migration. It is
deprecated. The embeddings service should mint keys locally instead of calling
this callback (`EMBEDDINGS_AUTH_URL`).

## Migration

Additive SQL:

- `supabase/migrations/20261230130000_problem_catalog_v2.sql`
- `supabase/upgrade/20261230130000_problem_catalog_v2.sql` (same for live DBs)

Do not apply these against production from an agent.

## Public integrator API

App routes (Bearer, `organization_id` required):

- `GET /api/v3/catalog/tags` (MCP `list_catalog_tags`) proxies `GET /v1/tags` for the caller org plus public tags.
- `GET /api/v3/protocols/{id}/versions` (alias `/api/v3/activities/{id}/versions`, MCP `list_protocol_versions`) proxies `GET /v1/problems/{id}/versions`.
- `POST`/`PATCH /api/v3/protocols` with `draft_only: true` call `PUT /v1/problems/{id}/draft` and do not publish. Without `draft_only`, they publish (`POST /v1/problems/{id}/publish`) and bump `content_revision`. `correction` is sent on that publish call, including editor republish.
- Tag and text filtered `GET /api/v3/catalog/problems` returns an empty list when nothing matches.
- Learner start is refused when the activity has a catalog problem id and no published version.

## Backfill

Existing `verify_flows` rows that have no `embeddings_problem_id` need a
linked host problem (published version 1). The script is not auto-run:

```bash
node scripts/backfill-problem-catalog-v2.mjs --target=staging
node scripts/backfill-problem-catalog-v2.mjs --target=staging --apply
```

It uses each owning org's stored embeddings key when present, otherwise
`FLOWCFG_EMBEDDINGS_API_KEY`. See the header comment in the script.
