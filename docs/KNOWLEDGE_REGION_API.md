# Uncertain Systems Knowledge Regions API

Public agent family for **Knowledge Regions**. Separate from Protocol API (`create_protocol` / `/api/v3/protocols`).

See `/docs/proof-of-work-api`, `/skill.md`, and `/coding-agents.md`.

Agents use Bearer `/api/v3/knowledge-regions` (options at `/api/v3/knowledge-regions/options`).

**MCP (`POST /api/mcp`)** has 100% tool ↔ REST parity. Public bodies are **snake_case**. Bearer access is a valid active key plus org membership.

Every call requires **`organization_id`** (query, JSON body, or header `X-Organization-Id`; MCP argument). Missing → `400` `organization_id_required`. The request org must be one the caller belongs to.

## Authentication

```http
Authorization: Bearer <api_key>
```

## Endpoints (base `/api/v3/knowledge-regions`)

| Method | Path | MCP tool | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | `list_knowledge_regions` | List regions in the requested organization. Query `organization_id`. |
| `GET` | `/options` | `get_knowledge_region_options` | Wizard options: protocols, exploration strategies, AI-use catalog, sample bounds. |
| `POST` | `/` | `create_knowledge_region` | Create a region. The client sends curated catalog `strategy_ids`. Uncertain Systems prepares simulated data. |
| `GET` | `/{knowledge_region_id}` | `get_knowledge_region` | Read one region: strategies, AI-use catalog, samples (no vectors). |
| `PATCH` | `/{knowledge_region_id}` | `update_knowledge_region` | Rename. |
| `DELETE` | `/{knowledge_region_id}` | `delete_knowledge_region` | Delete parent and simulation children. |
| `POST` | `/{knowledge_region_id}/simulation` | `simulate_knowledge_region` | Add more simulated samples from the curated set, or AI-use samples. (Integrator/legacy; the product UI does not let professors define custom behaviour.) |
| `GET` | `/jobs/{job_id}` | `get_knowledge_region_job` | Poll a simulation job. |
| `GET` | `/{knowledge_region_id}/runs/{run_id}` | `get_knowledge_region_run` | Stored record for one sample. No person audio or video. |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}` | `get_knowledge_region_candidate` | Closed candidate metrics. Query `space=`. |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}/uncertainty-model` | `get_knowledge_region_uncertainty_model` | Reference tree plus mapped walk. Query `run_id=`. |

## Create body (wizard)

Matches `/regions/new`:

- `organization_id` (required)
- `name` (required)
- `protocol_ids` (at least one)
- `strategy_ids` (at least one built-in catalog id). Product clients send the full curated set. Simulated data is prepared by Uncertain Systems.
- `custom_strategies` **legacy / internal**. Still accepted for compatibility: prompt string, `{ prompt }`, or `{ name, prompt }` (`instructions` alias of `prompt`). Do not use this to let professors or users define behaviour. Product surfaces do not send it.
- `samples_per_strategy` 3–48, default 12
- `include_human_data` overlay real protocol sessions
- `ai_use_catalog_ids` from options
- `samples_per_ai_use` 3–12, default 6

Built-in catalog ids (curated set Uncertain Systems controls): `exploit-heavy`, `information-seeking`, `novelty-seeking`, `balanced`, `narrow-and-deep`.

Jobs return HTTP `202` with `job_id`. Poll until `done` or `failed`. MCP cannot consume NDJSON; poll `GET /jobs/{job_id}` or wait for the sync JSON path.

## Retrieve

`GET /{id}` returns strategies, AI-use catalog, samples (`run_id`, `identity`, strategy), and stored catalog fields. No vectors. Path model fields: see [Path model versions](#path-model-versions). Professors read three readings from the same proof-of-work catalog: (1) how the learner used AI, (2) how the work develops against recognised taxonomies, (3) distance to the professor's reference. Stored `clusters` and related fields are internal catalog geometry, not a product reading.

`GET /{id}/runs/{run_id}` hydrates the stored record for one sample. No person audio or video.

`GET /{id}/candidates/{candidate_id}` is a closed metrics payload (unsys distance to the reference, path and pairwise L2). Query `space=` (default `path`). Unknown candidate: `200` with empty observations. No vectors, other people’s points, PoW, or transcripts. Path model fields: see [Path model versions](#path-model-versions).

`GET /{id}/candidates/{candidate_id}/uncertainty-model` returns the reference tree plus the mapped walk. Query `run_id=`.

`PATCH` renames. `POST /{id}/simulation` adds more exploration-strategy or AI-use samples. `DELETE` removes the parent and simulation child rows.

## Path model versions

Uncertain Systems can store more than one Path model for the same session and the same knowledge region. Distances are only meaningful within one `model_id`. Do not compare a number from one model with a number from another, and do not infer how the representation is produced.

Current models:

- `flowcfg-v2.1-learned-d96` — the default (`is_default: true`). Top-level distance fields use this model.
- `flowcfg-v2.2-learned-d96` — stored when the embeddings host reports it. Not the default; do not mix with v2.1.
- `flowcfg-v1-d96` — the earlier model, still stored for regions and sessions that have it.

There is no query parameter to choose a model. The only distance query remains `space=` (this API reads Path only).

### What is unchanged

Existing field names are unchanged. A client that ignores unknown fields still parses.

`observations[].unsys.distance` (and `excess`, `steps`, `unsys.average`) come from the walk on the Uncertain Systems reference uncertainty model, not from a Path vector. Those values are the same under every Path model.

### What is new or now default-model

On list, get, and rename, the region includes `embedding_model_id` and `model_versions[]`. On get, each stored catalog row (and AI-use catalog row) also includes `model_versions[]`. Each entry has `model_id`, `is_default`, `dim`, `cosine_threshold`, `mean_radius`, and `subject_count`. The default model is first. Centroid vectors are not returned. Top-level `subject_count` follows the default model's centroid, same as the other geometry fields.

On `get_knowledge_region_candidate`, `embedding_model_id` is the default Path model. Top-level `path` and `pairwise`, and each observation's stored catalog distances (`cluster_distances`, `nearest_cluster_id`), are computed in that model. `model_versions[]` repeats, for each stored Path model, `observations[]` with `id`, `nearest_cluster_id`, and `cluster_distances` only (not `unsys`, `path`, or `pairwise`).

If you stored path, pairwise, or catalog distances from before 2 December 2026, those were `flowcfg-v1-d96`. A fresh read now puts `flowcfg-v2.1-learned-d96` numbers in the top-level fields. To compare with earlier figures, use the `model_versions` entry whose `model_id` is `flowcfg-v1-d96`.
