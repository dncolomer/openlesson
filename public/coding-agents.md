# Uncertain Systems: coding agents

The agent skill is **`/skill.md`**. Load that file for every endpoint, schema, error, example, and how to read result fields (distance to the professor's reference, how the work develops, how the learner used AI). Figures: **`/visualization-ideas.md`**. This page is a short index. Human drop-in page: `/embed`. Human docs: `/docs/proof-of-work-api`. Embeddings host (reference embeddings, not MCP): **`/skill.md`** Embeddings host, `docs/EMBEDDINGS_API.md`.

## What you can do

Three public families, 1:1 REST ↔ MCP:

1. **Protocol API** (`/api/v3/protocols`): create, list, update, delete knowledge verification protocols. One Author source (`challenge`, files, or `opening_canvas_scene`), Unsys seed, enforced channels, labeled links, prepare-board URL.
2. **Protocol settings** (`/api/v3/protocol-settings`): named canvas looks from paintable parts. Do not send `prompt`. Mint `/preview/{token}` for a human.
3. **Knowledge Regions API** (`/api/v3/knowledge-regions`): full CRUD plus options (protocols, Uncertain Systems simulation catalog, AI-use simulation) and retrieve (details, jobs, stored runs, candidate render, uncertainty-model walk).

Do not call `start_session`, `upload_proof_of_work`, or `end_session`. Do not send `kind` on protocols. Bodies are **snake_case**.

Users belong to **multiple organizations**. Every Protocol and Knowledge Region call requires `organization_id` (the org to target). Missing → `400` `organization_id_required`. Not a member → `403` `forbidden`. An API key bound to one org cannot target another.

REST: JSON `organization_id` (alias `organizationId`), query `?organization_id=`, or header `X-Organization-Id`. MCP: required tool argument `organization_id`.

## Auth

```http
Authorization: Bearer sk_…
Content-Type: application/json
```

Mint the first key when the org is provisioned, or with `POST /api/v3/pow/keys` using an existing Bearer key. Rate limit 120 req/min (`429` `rate_limit_exceeded`).

MCP:

```http
POST /api/mcp
Authorization: Bearer sk_…
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }
```

## Protocol API

| Method | Path | MCP |
| :--- | :--- | :--- |
| `GET` | `/api/v3/protocols` | `list_protocols` |
| `POST` | `/api/v3/protocols` | `create_protocol` |
| `POST` | `/api/v3/protocols/files` | `upload_protocol_file` |
| `POST` | `/api/v3/protocols/unsys-seed` | `generate_protocol_unsys_seed` |
| `GET` | `/api/v3/protocols/{protocol_id}` | `get_protocol` |
| `GET` | `/api/v3/protocols/{protocol_id}/url` | `get_protocol_url` |
| `PATCH` | `/api/v3/protocols/{protocol_id}` | `update_protocol` |
| `DELETE` | `/api/v3/protocols/{protocol_id}` | `delete_protocol` |
| `GET` | `/api/v3/protocols/{protocol_id}/links` | `list_protocol_links` |
| `POST` | `/api/v3/protocols/{protocol_id}/links` | `create_protocol_link` |
| `DELETE` | `/api/v3/protocols/{protocol_id}/links/{link_id}` | `delete_protocol_link` |
| `POST` | `/api/v3/protocols/{protocol_id}/prepare-board` | `prepare_protocol_board` |

Create example:

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems",
  "challenge": "Solve Ax = b",
  "exact_problem_on_canvas": true,
  "enforced_channels": { "audio": true }
}
```

List: `GET /api/v3/protocols?organization_id=<uuid>`.

Launch URL: `GET /api/v3/protocols/{protocol_id}/url?organization_id=<uuid>`. Add `identity=` (aliases `id`, `candidate_id`) to prepopulate the participant ID. That public `/v/{token}?identity=` link does not ask the learner to identify.

## Knowledge Regions API

Create uses `GET /api/v3/knowledge-regions/options`. Send `protocol_ids`. Uncertain Systems prepares simulated data. Optional AI-use catalog ids. Do not send `custom_strategies`.

| Method | Path | MCP |
| :--- | :--- | :--- |
| `GET` | `/api/v3/knowledge-regions` | `list_knowledge_regions` |
| `GET` | `/api/v3/knowledge-regions/options` | `get_knowledge_region_options` |
| `POST` | `/api/v3/knowledge-regions` | `create_knowledge_region` |
| `GET` | `/api/v3/knowledge-regions/{knowledge_region_id}` | `get_knowledge_region` |
| `PATCH` | `/api/v3/knowledge-regions/{knowledge_region_id}` | `update_knowledge_region` |
| `DELETE` | `/api/v3/knowledge-regions/{knowledge_region_id}` | `delete_knowledge_region` |
| `POST` | `/api/v3/knowledge-regions/{knowledge_region_id}/simulation` | `simulate_knowledge_region` |
| `GET` | `/api/v3/knowledge-regions/jobs/{job_id}` | `get_knowledge_region_job` |
| `GET` | `/api/v3/knowledge-regions/{knowledge_region_id}/runs/{run_id}` | `get_knowledge_region_run` |
| `GET` | `/api/v3/knowledge-regions/{knowledge_region_id}/candidates/{candidate_id}` | `get_knowledge_region_candidate` |
| `GET` | `/api/v3/knowledge-regions/{knowledge_region_id}/candidates/{candidate_id}/uncertainty-model` | `get_knowledge_region_uncertainty_model` |

### Wizard options

`GET /api/v3/knowledge-regions/options` returns:

- `wizard_steps`: `name`, `protocols`, `explore`, `ai-use`, `run`
- `strategies`: curated catalog ids Uncertain Systems controls (`exploit-heavy`, `information-seeking`, `novelty-seeking`, `balanced`, `narrow-and-deep`)
- `protocols`: ids you may pass as `protocol_ids`
- `ai_use_catalog`: ids you may pass as `ai_use_catalog_ids`
- sample bounds for simulation and AI-use

### Create

```json
{
  "name": "Limits cohort",
  "protocol_ids": ["vf_…"],
  "strategy_ids": [
    "exploit-heavy",
    "information-seeking",
    "novelty-seeking",
    "balanced",
    "narrow-and-deep"
  ],
  "samples_per_strategy": 12,
  "include_human_data": true,
  "ai_use_catalog_ids": ["grok-low"],
  "samples_per_ai_use": 6
}
```

Jobs return `202` with `job_id` and `status`. Poll `get_knowledge_region_job` until `done` or `failed`. Then `get_knowledge_region`.

### Retrieve

- `get_knowledge_region`: protocols, AI-use catalog, samples (`run_id`, `identity`), `embedding_model_id` (default `flowcfg-v2.1-learned-d96`) and `model_versions`. No vectors.
- `get_knowledge_region_run`: stored record for one sample (`run_id`). No person audio or video.
- `get_knowledge_region_candidate`: closed metrics for one person or simulated identity. Query `space=` (default `path`). Three readings: distance to the professor's reference (`unsys`, lower is closer; Path-model-independent), how the work develops (`path` / `pairwise` L2 only within one `model_id`), and how the learner used AI. Same fields for simulated runs and real learners. Read `/skill.md` (Interpreting result fields; Path model versions). Draw `/visualization-ideas.md`.
- `get_knowledge_region_uncertainty_model`: reference tree plus mapped walk. Optional `run_id`.

`PATCH` renames. `POST …/simulation` adds more Uncertain Systems simulated samples or AI-use samples. `DELETE` removes the parent and simulation children.

## Embeddings host

Separate Bearer REST. MCP does not proxy these routes. Call them **reference embeddings**, not reference solutions.

| Method | Path |
| :--- | :--- |
| `POST` / `GET` | `/v1/problems/{id}/reference-embeddings` (alias `/references`) |
| `GET` / `POST` | `/v1/problems/{id}/uncertainty-tree` |
| `POST` | `/v1/problems/{id}/distance` (response sections `reference_embeddings` and `uncertainty_tree`) |
| `POST` | `/v1/signals/tree-mismatch` (supported) |
| `POST` / `GET` | `/v1/uncertainty-models`, `/v1/uncertainty-models/{id}` (supported) |

## Agent loop

1. `list_protocols` / `create_protocol` / `get_protocol` / `get_protocol_url`
2. `get_knowledge_region_options`
3. `create_knowledge_region`
4. `get_knowledge_region_job` until done
5. `get_knowledge_region`
6. `get_knowledge_region_candidate` or `get_knowledge_region_run` as needed
