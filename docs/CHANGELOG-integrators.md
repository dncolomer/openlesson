# Integrator changelog

Product name: **Uncertain Systems**.

## Protocol field `reference_trace`

Public POST and PATCH `/api/v3/protocols` and POST `/api/v3/protocols/{id}/prepare-problem` document the optional canvas Path as `reference_trace`. `professor_trace`, `professorTrace`, `referenceTrace`, and `raw` remain accepted aliases. Stored `reference_source: "professor"` is unchanged.

Engine: **v3 proof-of-work embeddings**. Production Path default remains `flowcfg-v2.1-learned-d96` until a later switch.

## Reference embeddings

Call the stored vectors **reference embeddings**, not reference solutions.

Embeddings host (separate Bearer REST; not MCP):

- `POST` / `GET` `/v1/problems/{id}/reference-embeddings` (alias `/references`)
- `GET` `/v1/problems/{id}/uncertainty-tree` (view; the service generates if missing)
- `POST` `/v1/problems/{id}/distance` response sections `reference_embeddings` and `uncertainty_tree`
- `POST` `/v1/signals/tree-mismatch` remains supported
- `POST` `/v1/uncertainty-models` and `GET` `/v1/uncertainty-models/{id}` remain supported

See `docs/EMBEDDINGS_API.md` and `/skill.md`.

## Three readings

Exactly three product readings from v3 proof-of-work embeddings:

1. **Reference**. Two metrics:
   - Distance to the reference embeddings
   - Uncertainty reduction (`unsys.distance`, `excess`, `steps`): how efficiently the student reduces uncertainty compared with the expected path, from active inference
2. **Skills** (`path`, `pairwise`)
3. **AI use**

Field names stay `unsys`, `path`, and `pairwise`. Ignore leftover keys on the same JSON.

## Create inputs

Create a knowledge region with `name` and `protocol_ids`. Uncertain Systems prepares simulated data. Optional `ai_use_catalog_ids`, `samples_per_strategy`, `include_human_data`, `samples_per_ai_use`.

`POST /api/v3/knowledge-regions` and `POST /api/v3/knowledge-regions/{id}/simulation` (MCP: `create_knowledge_region`, `simulate_knowledge_region`) reject `strategy_ids` / `strategyIds` and `custom_strategies` / `customStrategies` with HTTP 400 `validation_error`. Same rejection on LTI region-simulation create.

## Public v3 response fields removed

`GET /api/v3/knowledge-regions/{id}` no longer returns `clusters`, `ai_use_clusters`, `strategies`, or sample `cluster_id` / `strategy_id` / `strategy_name`. Simulated samples remain on `samples[]` (`origin`, `point_kind`, `identity`).

`GET /api/v3/knowledge-regions/{id}/candidates/{candidate_id}` no longer returns `clusters`, `nearest_cluster_id`, or `cluster_distances`. Keep using `unsys`, `path`, and `pairwise`.

`GET /api/v3/knowledge-regions/options` `wizard_steps` is `name`, `protocols`, `ai-use`, `run` (no `explore`). It does not list client-selectable strategies.

Proven Validation signed-launch and API keys with scope `*` are unchanged.

## Defaults

Production Path default remains `flowcfg-v2.1-learned-d96` until a later switch. Distances are only comparable within one `model_id`.
