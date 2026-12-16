# Uncertain Systems Protocol API

See `/docs/proof-of-work-api`, `/skill.md`, and `/coding-agents.md`.

Public families:

- **Protocol API (`/api/v3/protocols`)**: create, list, update, and delete **knowledge verification protocols**.
- **Knowledge Regions API (`/api/v3/knowledge-regions`)**: CRUD, simulation (Uncertain Systems prepares data; optional AI-use), jobs, stored runs, candidate render, uncertainty-model walk.

Headless proof-of-work (`/api/v3/pow` sessions, upload, end, embeddings, schema), Snapshot, and Stash are not public agent APIs. Proof of work is recorded in the product UI (knowledge verification protocols).

The **embeddings host** is a separate Bearer REST API (`FLOWCFG_EMBEDDINGS_BASE_URL`). MCP does not proxy it. Call them **reference embeddings**, not reference solutions. Routes: `POST`/`GET` `/v1/problems/{id}/reference-embeddings` (alias `/references`); `GET`/`POST` `/v1/problems/{id}/uncertainty-tree`; `POST` `/v1/problems/{id}/distance` (response sections `reference_embeddings` and `uncertainty_tree`). Still supported: `POST` `/v1/signals/tree-mismatch`, `POST` `/v1/uncertainty-models`, `GET` `/v1/uncertainty-models/{id}`. Spec: `docs/EMBEDDINGS_API.md`.

**MCP (`POST /api/mcp`)** exposes the same family with 100% tool ↔ REST parity. Mint extra keys with Bearer `POST /api/v3/pow/keys`.

There is no `/api/v2/*` agent surface.

Public agent bodies use **snake_case**. Bearer access is a valid active key plus org membership.

Every protocol and knowledge-region call requires **`organization_id`** (JSON, query `?organization_id=`, or header `X-Organization-Id`; MCP argument). Users belong to multiple orgs. Missing → `400` `organization_id_required`. Not a member → `403` `forbidden`.

## Authentication

```http
Authorization: Bearer <api_key>
```

Each key is a single full-access token.

## Protocols (base `/api/v3/protocols`)

| Method | Path | MCP tool | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | `list_protocols` | List knowledge verification protocols in the requested organization. Query `organization_id`. Do not send `kind`. |
| `POST` | `/` | `create_protocol` | Create an independent protocol. Choose one Author source: `challenge` (The Protocol Challenge; optional `exact_problem_on_canvas`), `artifacts` / `files` (challenge generated when a learner opens), or `opening_canvas_scene`. Also `answers_model_seed` or `generate_unsys`, optional `commands` / `side_panel` (Extended Commands; recorded, never graded), `enforced_channels`, `duration_minutes`. Do not send `kind`. |
| `POST` | `/files` | `upload_protocol_file` | Upload a Protocol Challenge context file. Pass `file_id` in `artifacts`. |
| `POST` | `/unsys-seed` | `generate_protocol_unsys_seed` | Generate the Unsys model from The Protocol Challenge and artifacts. |
| `GET` | `/{protocol_id}` | `get_protocol` | Read one protocol. |
| `GET` | `/{protocol_id}/url` | `get_protocol_url` | Public launch URL. Query `identity` (aliases `id`, `candidate_id`, `study_code`) to prepopulate the participant ID so Identify yourself is skipped. LTI custom `study_code` is also accepted. Omit identity for a URL that asks for it, unless the protocol sets `require_study_code`. |
| `PATCH` | `/{protocol_id}` | `update_protocol` | Update one protocol (same wizard fields as create). |
| `DELETE` | `/{protocol_id}` | `delete_protocol` | Delete one protocol. |

## Extended Commands (host, not MCP)

Learner run: `POST /api/v3/commands/invoke` (alias `POST /api/commands/invoke`). The host validates, runs `record` / `http` / `builtin`, and writes `command_invocation` on the private session trace. It does not send that kind to embeddings under `pow-v1`. Unsys Canvas owns the side-panel UI (`commandsConfig` + `commandBridge`).

Professor review: `GET /api/v3/protocols/{protocol_id}/commands` (JSON, or `?format=csv`). Optional `commands` / `side_panel` JSON is stored on the protocol next to the Unsys seed.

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
| `GET` | `/{knowledge_region_id}/runs/{run_id}` | `get_knowledge_region_run` | Stored record for one sample. |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}` | `get_knowledge_region_candidate` | Three product readings: distance to the professor's reference, how the work develops, how the learner used AI. Query `space=` (`path` default). |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}/uncertainty-model` | `get_knowledge_region_uncertainty_model` | Reference tree plus mapped walk. Query `run_id=`. |

Do not call `start_session`, `upload_proof_of_work`, or `end_session`. Those tools are not on the public catalog.
