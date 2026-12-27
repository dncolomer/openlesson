# App storage vs the embeddings service

Uncertain Systems keeps the session corpus. The embeddings service encodes v3 proof-of-work embeddings and returns the product readings, including v4.0.0 fields on the same model ids. This note is the split: what each side stores, what the app must not compute, and the recommendation.

Call them **reference embeddings**, not reference solutions. Host routes: [`docs/EMBEDDINGS_API.md`](./EMBEDDINGS_API.md). Product objects: [`docs/CONCEPTS.md`](./CONCEPTS.md). Table list: [`docs/core-data-model.md`](./core-data-model.md).

## Recommendation

Keep **compute on the embeddings service**. Keep **Uncertain Systems as the system of record for the session corpus**, plus **additive copies** of host artifacts needed to show the readings later.

The app must not compute reference distance or tree-mismatch. It calls `POST /v1/problems/{id}/distance` and stores the exact JSON. `POST /v1/signals/tree-mismatch` stays a host route.

Storage is additive only: new tables and columns. Nothing is dropped or renamed. Internal field names stay as they are.

## Production engine

Engine: **v3 proof-of-work embeddings**.

| Reading | Model id | Role |
| :--- | :--- | :--- |
| Skills | `flowcfg-v3-skill-d96` | How the work develops |
| AI use | `flowcfg-v3-aiuse-d96` | How the learner used AI |
| Reference | same distance call, per model | Distance to reference embeddings, plus Uncertainty reduction |

Numbers are only comparable within one `embedding_model_id`. Do not mix v3 rows with leftover Path vectors (`flowcfg-v2.1-learned-d96` and earlier).

Readings, from stored host fields:

1. **Reference Proximity**: stored distance JSON (`cosine_similarity` = 1 minus distance) plus Uncertainty reduction (`uncertainty_tree`: `distance`, `excess`, `steps`)
2. **Mental Model Maturity**: `mental_model_maturity` on `host_response` (`value`, `value_band`)
3. **AI use**
4. **Skills Model**: `POST /v1/skills` on read when a person has 3 or more sessions. Single-session `skills_input` stays on `host_response`.

Field names stay `unsys`, `path`, and `pairwise` on product JSON. Distance in the app is a stored copy, not a local walk.

## What the embeddings service keeps

The live catalog and the live compute.

| Host artifact | Host routes |
| :--- | :--- |
| Catalog problems | `{id}` on `/v1/problems/{id}/*` |
| Reference embeddings | `POST` / `GET` `/v1/problems/{id}/reference-embeddings` (alias `/references`) |
| Uncertainty trees | `GET` / `POST` `/v1/problems/{id}/uncertainty-tree` |
| Encode | `POST /v1/embed` |
| Distance JSON | `POST /v1/problems/{id}/distance` (`reference_embeddings` and `uncertainty_tree`) |
| Skills Model | `POST /v1/skills` |

The host is the authority for encode and distance. The app may copy those records. It does not replace them.

## What Uncertain Systems keeps

### Session corpus (source of record)

Protocols (`verify_flows`), sessions, proof of work (`payload` jsonb), and `sessions.field_model`. Embeddings can be requested again from this corpus. Proof of work cannot.

### Additive copies of host artifacts

Two v3 jobs per session (`session_embedding_jobs`): one Skills job and one AI-use job. Each job stores copies of:

| Copy | Stored as |
| :--- | :--- |
| Catalog problem | `problem_snapshot`; protocol `embeddings_problem_id`; job `catalog_problem_id` |
| Uncertainty tree | `uncertainty_tree` (professor seed, session tree, returned `uncertainty_tree` section) |
| Reference embeddings sent | `reference_embeddings_sent` |
| Reference embeddings returned | `reference_embeddings_returned` |
| Per-model embedding | `session_model_embeddings` (`vector`, `host_response`) |
| Exact distance JSON | `distance_response` on the job, and `session_reference_distances.result` |

Also stored on the job: `embed_request`, `embed_response`, `distance_request`, `flow_snapshot`, `region_snapshot`. Those are copies of what was sent and what came back.

The stored distance JSON is the product Reference reading. The app reads it. It does not recompute it.

## What the app does not do

- Compute reference distance
- Compute tree-mismatch
- Mix vectors or distance JSON across models
- Treat host catalog rows as disposable because a copy exists
- Drop or rename existing tables or columns

Path rows (`session_embeddings`, `session_embedding_vectors`) stay. v3 jobs sit beside them.

## Why copies

1. The readings can be shown later from stored JSON without a second distance call. Skills Model is computed on read when a person has 3 or more sessions.
2. Operators can see what was sent and what came back.
3. A host change does not rewrite history. New copies are written. Old copies stay.
