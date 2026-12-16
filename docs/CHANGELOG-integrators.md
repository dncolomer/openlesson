# Integrator changelog

Product name: **Uncertain Systems**.

## Reference embeddings

Call them **reference embeddings**, not reference solutions.

Embeddings host (separate Bearer REST; not MCP):

- `POST` / `GET` `/v1/problems/{id}/reference-embeddings` (alias `/references`)
- `GET` / `POST` `/v1/problems/{id}/uncertainty-tree`
- `POST` `/v1/problems/{id}/distance` response sections `reference_embeddings` and `uncertainty_tree`
- `POST` `/v1/signals/tree-mismatch` remains supported
- `POST` `/v1/uncertainty-models` and `GET` `/v1/uncertainty-models/{id}` remain supported

See `docs/EMBEDDINGS_API.md` and `/skill.md`.

## Three readings

`get_knowledge_region_candidate` publishes three product readings:

1. Distance to the professor's reference (`unsys.distance`, `excess`, `steps`)
2. How the work develops (`path`, `pairwise`) against recognised taxonomies
3. How the learner used AI

Ignore leftover keys on the same JSON.

## Create inputs

Create a knowledge region with `name` and `protocol_ids`. Uncertain Systems prepares simulated data. Optional `ai_use_catalog_ids`, `samples_per_strategy`, `include_human_data`.

Do not send `custom_strategies` or professor/user-defined groups.

Runtime rejection of those inputs is a separate API change. This note is the integrator contract.

## Defaults

Production Path default remains `flowcfg-v2.1-learned-d96` until a later switch. Distances are only comparable within one `model_id`.
