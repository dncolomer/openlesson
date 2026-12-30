# Uncertain Systems Protocol API

See `/docs/proof-of-work-api`, `/skill.md`, and `/coding-agents.md`.

Public families:

- **Protocol API (`/api/v3/protocols`, catalog at `/api/v3/catalog/problems`)**: pick a ready catalog problem or create a knowledge verification protocol. Optional professor canvas trace. Then prepare-problem. View the service-generated uncertainty tree. Class-level readings: Reference Proximity, Mental Model Maturity, AI use, Skills Model.
- **Knowledge Regions API (`/api/v3/knowledge-regions`)**: CRUD, simulation (Uncertain Systems prepares data; optional AI-use), jobs. Labelled simulated sets. Class-level readings are `get_protocol_class_readings`.

Headless proof-of-work (`/api/v3/pow` sessions, upload, end, embeddings, schema), Snapshot, and Stash are not public agent APIs. Proof of work is recorded in the product UI (knowledge verification protocols).

The **embeddings host** is a separate Bearer REST API (`FLOWCFG_EMBEDDINGS_BASE_URL`). MCP does not proxy it. Call them **reference embeddings**, not reference solutions. Routes: `POST`/`GET` `/v1/problems/{id}/reference-embeddings` (alias `/references`); `GET` `/v1/problems/{id}/uncertainty-tree` (view; the service generates if missing); `POST` `/v1/problems/{id}/distance` (response sections `reference_embeddings` and `uncertainty_tree`); `POST` `/v1/skills` (Skills Model). Still supported: `POST` `/v1/signals/tree-mismatch`, `POST` `/v1/uncertainty-models`, `GET` `/v1/uncertainty-models/{id}`. Spec: `docs/EMBEDDINGS_API.md`.

**MCP (`POST /api/mcp`)** exposes the professor journey tools with REST parity. Leftover REST routes (unsys-seed, candidate, run, uncertainty-model walk) stay on disk and in OpenAPI; they are not MCP tools. Mint extra keys with Bearer `POST /api/v3/pow/keys`.

There is no `/api/v2/*` agent surface.

Public agent bodies use **snake_case**. Bearer access is a valid active key plus org membership.

Every protocol and knowledge-region call requires **`organization_id`** (JSON, query `?organization_id=`, or header `X-Organization-Id`; MCP argument). Users belong to multiple orgs. Missing → `400` `organization_id_required`. Not a member → `403` `forbidden`.

## Authentication

```http
Authorization: Bearer <api_key>
```

Each key is a single full-access token.

## Catalog (base `/api/v3/catalog`)

| Method | Path | MCP tool | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/problems` | `list_catalog_problems` | Ready catalog problems (reference embeddings, uncertainty tree, small labelled set). Query `tags` (all-of) and `q`. A filter that matches nothing returns an empty list. |
| `GET` | `/tags` | `list_catalog_tags` | Tags this organization can see (own plus public). |

## Protocols (base `/api/v3/protocols`)

| Method | Path | MCP tool | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | `list_protocols` | List knowledge verification protocols in the requested organization. Query `organization_id`. Do not send `kind`. |
| `POST` | `/` | `create_protocol` | Pick `catalog_problem_id` or write `challenge` (The Protocol Challenge; optional `exact_problem_on_canvas`) or `opening_canvas_scene`. Optional `tags`, `draft_only` (save a catalog draft and do not publish), `correction` (title or typo correction; reuse the same references), and `reference_trace` from one canvas solve (aliases `professor_trace`, `professorTrace`, `referenceTrace`, `raw`). Also `commands` / `side_panel` (Extended Commands; recorded on the private trace), `enforced_channels`, `duration_minutes`. Do not send `kind`. Do not send `unsys_model_seed` or `generate_unsys`. Do not send `artifacts`, `files`, or `generate_problem_on_open`. |
| `POST` | `/{protocol_id}/prepare-problem` | `prepare_problem` | Ready reference embeddings, the service-generated uncertainty tree, and a small labelled set. Also runs on create. Optional `reference_trace` (same aliases as create). |
| `GET` | `/{protocol_id}/uncertainty-tree` | `get_protocol_uncertainty_tree` | View the service-generated uncertainty tree. Professors do not build or edit it. |
| `GET` | `/{protocol_id}/readings` | `get_protocol_class_readings` | Class-level readings: Reference Proximity, Mental Model Maturity, AI use, Skills Model, plus per-person stored readings. Engine: v3 proof-of-work embeddings. |
| `GET` | `/{protocol_id}/people` | `list_protocol_people` | External user ids with completions on this protocol. |
| `GET` | `/{protocol_id}/people/{external_user_id}` | `get_protocol_person` | All runs for one person, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model. Optional query `version` (`latest` or a number). Omit it to return every run. Each run includes `problem_version` and `activity_revision`. |
| `GET` | `/{protocol_id}/simulation` | `get_protocol_simulation` | Simulated samples stored on this protocol, with the same reading fields. |
| `GET` | `/{protocol_id}/versions` | `list_protocol_versions` | Published catalog versions for this activity (`version`, `published_at`, `content_hash`, `title`). Alias `/api/v3/activities/{activity_id}/versions`. |
| `GET` | `/{protocol_id}` | `get_protocol` | Read one protocol. Includes `embeddings_problem_version` (null when unpublished) and `tags`. |
| `GET` | `/{protocol_id}/url` | `get_protocol_url` | Public launch URL. Query `identity` (aliases `id`, `candidate_id`, `study_code`) to prepopulate the participant ID so Identify yourself is skipped. LTI custom `study_code` is also accepted. Omit identity for a URL that asks for it, unless the protocol sets `require_study_code`. |
| `PATCH` | `/{protocol_id}` | `update_protocol` | Update one protocol (same fields as create, including `tags`, `draft_only`, `correction`, and optional `reference_trace`; do not send a tree). Without `draft_only`, publishes a new version and bumps `content_revision`. |
| `DELETE` | `/{protocol_id}` | `delete_protocol` | Delete one protocol. |
| `GET` | `/{protocol_id}/links` | `list_protocol_links` | Extra labeled public URLs. |
| `POST` | `/{protocol_id}/links` | `create_protocol_link` | Mint an extra labeled public URL. |
| `DELETE` | `/{protocol_id}/links/{link_id}` | `delete_protocol_link` | Remove an extra labeled public URL. |
| `POST` | `/{protocol_id}/prepare-board` | `prepare_protocol_board` | Mint `/prepare/{token}` so a human can draw an optional starting board. This is not prepare-problem. |

## Extended Commands (host, not MCP)

Learner run: `POST /api/v3/commands/invoke` (alias `POST /api/commands/invoke`). The host validates, runs `record` / `http` / `builtin`, and writes `command_invocation` on the private session trace. It does not send that kind to embeddings under `pow-v1`. Unsys Canvas owns the side-panel UI (`commandsConfig` + `commandBridge`).

Professor review: `GET /api/v3/protocols/{protocol_id}/commands` (JSON, or `?format=csv`). Optional `commands` / `side_panel` JSON is stored on the protocol.

## Knowledge regions (base `/api/v3/knowledge-regions`)

Full spec: `docs/KNOWLEDGE_REGION_API.md`.

| Method | Path | MCP tool | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | `list_knowledge_regions` | List regions in the requested organization. Query `organization_id`. |
| `GET` | `/options` | `get_knowledge_region_options` | Wizard options: protocols, Uncertain Systems simulation catalog, AI-use catalog, sample bounds. |
| `POST` | `/` | `create_knowledge_region` | Create a region (`name`, `protocol_ids`). Uncertain Systems prepares simulated data. Optional `samples_per_strategy`, `include_human_data`, `ai_use_catalog_ids`, `samples_per_ai_use`. Do not send `custom_strategies`. |
| `GET` | `/{knowledge_region_id}` | `get_knowledge_region` | Protocols, AI-use catalog, samples (no vectors). |
| `PATCH` | `/{knowledge_region_id}` | `update_knowledge_region` | Rename. |
| `DELETE` | `/{knowledge_region_id}` | `delete_knowledge_region` | Delete parent and simulation children. |
| `POST` | `/{knowledge_region_id}/simulation` | `simulate_knowledge_region` | Add more Uncertain Systems simulated samples or AI-use samples. |
| `GET` | `/jobs/{job_id}` | `get_knowledge_region_job` | Poll a simulation job. |
| `GET` | `/{knowledge_region_id}/runs/{run_id}` | leftover REST `get_knowledge_region_run` | Stored record for one sample. Not on the professor MCP journey. |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}` | leftover REST `get_knowledge_region_candidate` | Leftover per-learner payload. Class-level readings are `get_protocol_class_readings`. Query `space=` (`path` default). |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}/uncertainty-model` | leftover REST `get_knowledge_region_uncertainty_model` | Leftover walk overlay. View the tree with `get_protocol_uncertainty_tree`. Query `run_id=`. |

Do not call `start_session`, `upload_proof_of_work`, or `end_session`. Those tools are not on the public catalog.
