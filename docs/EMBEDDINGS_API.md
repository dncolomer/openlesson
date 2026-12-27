# Uncertain Systems embeddings host

See `/skill.md` (Embeddings host). App MCP at `POST /api/mcp` does not proxy these routes. What Uncertain Systems stores vs this host: [`docs/STORAGE.md`](./STORAGE.md).

## Embeddings host

The embeddings host is a separate Bearer REST API. App MCP at `POST /api/mcp` does not proxy these routes. Authorize with `Authorization: Bearer` on the embeddings host origin. In the Uncertain Systems app that origin is `FLOWCFG_EMBEDDINGS_BASE_URL`.

Call them **reference embeddings**, not reference solutions.

This host is the **v3 proof-of-work embeddings** engine. Live encode responses also include **v4.0.0** fields (`ai_use`, `mental_model_maturity`, `skills_input`, `model_version`) on the same Skills and AI-use model ids.

### Catalog problems

| Method | Path | Notes |
| :--- | :--- | :--- |
| `POST` | `/v1/problems` | Create a problem. Optional Path `raw` from a professor canvas solve is the reference (`reference_source` professor). Omit `raw` so the host generates one (`generated`). Platform key. |
| `GET` | `/v1/problems` | List problems and their active reference embeddings. |
| `GET` | `/v1/problems/{id}` | One problem. Generates a reference if none exists. |
| `GET` | `/v1/catalog/problems` | Published catalog. Ready rows include a labelled simulated set (`dataset`). |
| `GET` | `/v1/catalog/problems/{id}/dataset` | Labelled simulated records for a published problem. |

The Uncertain Systems app prepares a problem by composing these routes (ensure reference, `GET` the uncertainty tree, attach or confirm a small labelled set). There is no host `prepare-problem` route. The app never `POST`s a professor-authored tree.

### Reference embeddings

| Method | Path | Notes |
| :--- | :--- | :--- |
| `POST` | `/v1/problems/{id}/reference-embeddings` | Add a professor reference embedding for the problem. |
| `GET` | `/v1/problems/{id}/reference-embeddings` | List active reference embeddings for the problem. |
| `POST` / `GET` | `/v1/problems/{id}/references` | Alias of `/reference-embeddings`. |

`POST` body: `raw` (Path object) and optional `title`. A professor reference embedding replaces a generated one (`reference_source`: `professor` or `generated`). Rows are not deleted.

`GET` returns the active reference embeddings (`id`, `reference_source`, `title`, `created_at`).

### Uncertainty tree (problem-scoped)

| Method | Path | Notes |
| :--- | :--- | :--- |
| `GET` | `/v1/problems/{id}/uncertainty-tree` | The problem's uncertainty tree. Generated if missing. Professors view this tree; they do not build or edit it. |

Still supported: `POST /v1/uncertainty-models` and `GET /v1/uncertainty-models/{id}` generate or read a hidden-state tree by id.

### Distance

`POST /v1/problems/{id}/distance`

Body: `raw` (Path object) or `embedding`. Optional `model`. When sending `raw`, tag `pow_catalog_version`.

Response sections:

- `reference_embeddings`: distance of the session to each active reference embedding, and to the average of those reference embeddings.
- `uncertainty_tree`: walk on the problem's uncertainty tree (`distance`, `excess`, `steps`).

Omitted `model` on this host is `flowcfg-v2.2-learned-d96`. That is not the Uncertain Systems app Knowledge Regions default (`flowcfg-v2.1-learned-d96`). Do not mix numbers across models. Production Path default on the app remains `flowcfg-v2.1-learned-d96`.

```json
{
  "problem_id": "prb_…",
  "model": "flowcfg-v2.2-learned-d96",
  "reference_embeddings": {
    "distances": [
      {
        "reference_id": "ref_…",
        "reference_source": "professor",
        "distance": 0.12
      }
    ],
    "average": { "distance": 0.12 }
  },
  "uncertainty_tree": {
    "distance": 0.4,
    "excess": 1.2,
    "steps": 3
  }
}
```

### Tree mismatch

`POST /v1/signals/tree-mismatch` remains supported. Body: `tree` plus `sequence` (or `projectedPolicy`). Response: `steps`, `excess`, `distance`, `sequence`, `cheapest_step_frac`, `unique_frac`.

### Session encode (`POST /v1/embed`)

`POST /v1/embed` keeps the legacy v3 fields (`embedding`, `taxonomies`, `model`) and, on live `v4.0.0`, also returns `model_version`, `ai_use`, `mental_model_maturity`, and `skills_input`. The Uncertain Systems app still queues Skills and AI-use jobs on the published v3 model ids; stored `host_response` JSONB already holds the extra fields.

### Skills Model

`POST /v1/skills`

Body: `{ probabilities: [...] }` (each item is `skills_input` or `{ skills_input }`) or `{ traces, pow_catalog_version }`. Model id `flowcfg-v4-skills`. `skills_input` is array-shaped in canonical taxonomy order: `solo` length 5, `bloom` 6, `dok` 4, `dreyfus` 5.

Fewer than 3 sessions: HTTP 200 `{ status: "insufficient_sessions", min_sessions: 3, session_count, taxonomies: null, model: "flowcfg-v4-skills", model_version: "4.0.0" }`.

3 or more sessions: HTTP 200 `{ status: "ready", session_count, taxonomies: { solo, bloom, dok, dreyfus } }` where each taxonomy has `{ label, raw_label, confidence, inconclusive, probabilities }`.

`POST /v1/embed` on `flowcfg-v3-skill-d96` and `flowcfg-v3-aiuse-d96` also returns `mental_model_maturity` (use `value_band`, never `band`), `ai_use`, and `skills_input`. Reference proximity is `cosine_similarity` on stored distance JSON (`1 - distance`), not a local vector computation.
