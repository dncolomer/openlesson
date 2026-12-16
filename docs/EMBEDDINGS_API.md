# Uncertain Systems embeddings host

See `/skill.md` (Embeddings host). App MCP at `POST /api/mcp` does not proxy these routes. What Uncertain Systems stores vs this host: [`docs/STORAGE.md`](./STORAGE.md).

## Embeddings host

The embeddings host is a separate Bearer REST API. App MCP at `POST /api/mcp` does not proxy these routes. Authorize with `Authorization: Bearer` on the embeddings host origin. In the Uncertain Systems app that origin is `FLOWCFG_EMBEDDINGS_BASE_URL`.

Call them **reference embeddings**, not reference solutions.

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
| `GET` | `/v1/problems/{id}/uncertainty-tree` | The problem's uncertainty tree. Generated if missing. |
| `POST` | `/v1/problems/{id}/uncertainty-tree` | Store a tree for the problem, or generate one. |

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
