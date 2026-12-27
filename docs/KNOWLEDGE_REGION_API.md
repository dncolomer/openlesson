# Uncertain Systems Knowledge Regions API

Public agent family for **Knowledge Regions**. Separate from Protocol API (`create_protocol` / `/api/v3/protocols`).

See `/docs/proof-of-work-api`, `/skill.md`, `/coding-agents.md`, and `docs/EMBEDDINGS_API.md` (embeddings host: reference embeddings, not reference solutions).

Agents use Bearer `/api/v3/knowledge-regions` (options at `/api/v3/knowledge-regions/options`).

**MCP (`POST /api/mcp`)** has REST parity for the professor journey tools. Leftover run/candidate/uncertainty-model routes remain on REST. Public bodies are **snake_case**. Bearer access is a valid active key plus org membership. Class-level readings: `get_protocol_class_readings`.

Every call requires **`organization_id`** (query, JSON body, or header `X-Organization-Id`; MCP argument). Missing → `400` `organization_id_required`. The request org must be one the caller belongs to.

## Authentication

```http
Authorization: Bearer <api_key>
```

## Endpoints (base `/api/v3/knowledge-regions`)

| Method | Path | MCP tool | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | `list_knowledge_regions` | List regions in the requested organization. Query `organization_id`. |
| `GET` | `/options` | `get_knowledge_region_options` | Wizard options: protocols, AI-use catalog, sample bounds. |
| `POST` | `/` | `create_knowledge_region` | Create a region. Send `protocol_ids`. Uncertain Systems prepares simulated data. `strategy_ids` and `custom_strategies` return 400. |
| `GET` | `/{knowledge_region_id}` | `get_knowledge_region` | Read one region: protocols, AI-use catalog, samples (no vectors). |
| `PATCH` | `/{knowledge_region_id}` | `update_knowledge_region` | Rename. |
| `DELETE` | `/{knowledge_region_id}` | `delete_knowledge_region` | Delete parent and simulation children. |
| `POST` | `/{knowledge_region_id}/simulation` | `simulate_knowledge_region` | Add more Uncertain Systems simulated samples, or AI-use samples. `strategy_ids` and `custom_strategies` return 400. |
| `GET` | `/jobs/{job_id}` | `get_knowledge_region_job` | Poll a simulation job. |
| `GET` | `/{knowledge_region_id}/runs/{run_id}` | leftover REST `get_knowledge_region_run` | Stored record for one sample. No person audio or video. Not on the professor MCP journey. |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}` | leftover REST `get_knowledge_region_candidate` | Leftover per-learner payload. Query `space=`. Class-level readings are `get_protocol_class_readings`. |
| `GET` | `/{knowledge_region_id}/candidates/{candidate_id}/uncertainty-model` | leftover REST `get_knowledge_region_uncertainty_model` | Leftover walk overlay. Query `run_id=`. View the tree with `get_protocol_uncertainty_tree`. |

## Create body (wizard)

Leftover hosted wizard `/regions/new` now redirects away. Create body:

- `organization_id` (required)
- `name` (required)
- `protocol_ids` (at least one)
- Do not send `strategy_ids` or `custom_strategies` (HTTP 400). Uncertain Systems prepares simulated data.
- `samples_per_strategy` 3–48, default 12
- `include_human_data` overlay real protocol sessions
- `ai_use_catalog_ids` from options
- `samples_per_ai_use` 3–12, default 6

Uncertain Systems generates simulated traces from a private catalog. Those ids are not request fields.

Jobs return HTTP `202` with `job_id`. Poll until `done` or `failed`. MCP cannot consume NDJSON; poll `GET /jobs/{job_id}` or wait for the sync JSON path.

## Retrieve

`GET /{id}` returns protocols, AI-use catalog, and samples (`run_id`, `identity`). No vectors. Path model fields: see [Path model versions](#path-model-versions). Product readings from v3 proof-of-work embeddings (v4.0.0 fields): Reference Proximity, Mental Model Maturity, AI use, and Skills Model. Ignore leftover keys.

`GET /{id}/runs/{run_id}` hydrates the stored record for one sample. No person audio or video.

`GET /{id}/candidates/{candidate_id}` is a closed metrics payload (Reference: distance to the reference embeddings, and Uncertainty reduction via unsys distance, excess, steps; Skills: path and pairwise L2; AI use). Query `space=` (default `path`). Unknown candidate: `200` with empty observations. No vectors, other people’s points, PoW, or transcripts. Path model fields: see [Path model versions](#path-model-versions).

`GET /{id}/candidates/{candidate_id}/uncertainty-model` returns the reference tree plus the mapped walk. Query `run_id=`.

`PATCH` renames. `POST /{id}/simulation` adds more Uncertain Systems simulated samples or AI-use samples. `DELETE` removes the parent and simulation child rows.

## Path model versions

Uncertain Systems can store more than one Path model for the same session and the same knowledge region. Distances are only meaningful within one `model_id`. Do not compare a number from one model with a number from another, and do not infer how the representation is produced.

Current models:

- `flowcfg-v2.1-learned-d96`: the default (`is_default: true`). Top-level distance fields use this model.
- `flowcfg-v2.2-learned-d96`: stored when the embeddings host reports it. Not the default; do not mix with v2.1.
- `flowcfg-v1-d96`: the earlier model, still stored for regions and sessions that have it.

There is no query parameter to choose a model. The only distance query remains `space=` (this API reads Path only).

### What is unchanged

Existing field names are unchanged. A client that ignores unknown fields still parses.

`observations[].unsys.distance` (and `excess`, `steps`, `unsys.average`) come from the walk on the Uncertain Systems reference uncertainty model, not from a Path vector. Those values are the same under every Path model.

### What is new or now default-model

On list, get, and rename, the region includes `embedding_model_id` and `model_versions[]`. Each entry has `model_id`, `is_default`, `dim`, `cosine_threshold`, `mean_radius`, and `subject_count`. The default model is first. Centroid vectors are not returned. Top-level `subject_count` follows the default model's centroid.

On `get_knowledge_region_candidate`, `embedding_model_id` is the default Path model. Top-level `path` and `pairwise` use that model. `model_versions[]` repeats, for each stored Path model, `observations[]` with `id` only (not `unsys`, `path`, or `pairwise`).

If you stored path or pairwise distances from before 2 December 2026, those were `flowcfg-v1-d96`. A fresh read now puts `flowcfg-v2.1-learned-d96` numbers in the top-level fields. To compare with earlier figures, use the `model_versions` entry whose `model_id` is `flowcfg-v1-d96`.
