---
name: protocol-api
description: Create, list, update, and delete Uncertain Systems knowledge verification protocols, protocol settings, organization canvas logo, and knowledge regions over REST (/api/v3/catalog/problems, /api/v3/protocols, /api/v3/protocol-settings, /api/v3/account, /api/v3/knowledge-regions) and MCP (POST /api/mcp). Professor journey: catalog pick or create, optional professor canvas trace, prepare-problem, view-only uncertainty tree, group-level readings.
---

# Uncertain Systems Protocol API skill

Use this skill when ChatGPT, Claude, or another agent should authorize against Uncertain Systems and **manage knowledge verification protocols**, **protocol settings**, or **knowledge regions**.

Public agent families:

1. **Protocol API:** `GET /api/v3/catalog/problems`, `GET/POST /api/v3/protocols`, `GET/PATCH/DELETE /api/v3/protocols/{protocol_id}`, `GET /api/v3/protocols/{protocol_id}/url`, `POST /api/v3/protocols/{protocol_id}/prepare-problem`, `GET /api/v3/protocols/{protocol_id}/uncertainty-tree`, `GET /api/v3/protocols/{protocol_id}/readings`, `GET /api/v3/protocols/{protocol_id}/people`, `GET /api/v3/protocols/{protocol_id}/people/{external_user_id}`, `GET /api/v3/protocols/{protocol_id}/simulation`, `GET/POST /api/v3/protocols/{protocol_id}/links`, `DELETE /api/v3/protocols/{protocol_id}/links/{link_id}`, `POST /api/v3/protocols/{protocol_id}/prepare-board`. Pick a ready catalog problem (`catalog_problem_id`) or write `challenge` (The Protocol Challenge; optional `exact_problem_on_canvas`) or `opening_canvas_scene`. Optional `reference_trace` from one canvas solve. Then prepare-problem. Protocols are independent. Do not send `kind`. Do not send a tree (`unsys_model_seed`). Do not send `artifacts`, `files`, or `generate_problem_on_open`. `get_protocol_url` returns the public `/v/{token}` launch URL. Pass `identity` (or `id`) to prepopulate the participant ID so the protocol does not ask for it. `prepare_protocol_board` returns a human `/prepare/{token}` URL to draw an optional starting board; that is not prepare-problem; hand that URL to the user; do not invent board pixels.
2. **Protocol settings.** `GET/POST /api/v3/protocol-settings`, `GET/PATCH/DELETE /api/v3/protocol-settings/{id}`, `POST/DELETE /api/v3/protocol-settings/{id}/assets`, `POST /api/v3/protocol-settings/{id}/preview`. Named rows remain. Style, `preset`, and stills are accepted and stored for compatibility, then ignored on hosted screens. **Do not send `prompt`**. The person using the canvas chooses light or dark. Organization branding is one canvas logo via `GET/PATCH /api/v3/account` (`get_account` / `update_account`).
3. **Knowledge Regions API:** `GET/POST /api/v3/knowledge-regions`, `GET /api/v3/knowledge-regions/options`, `GET/PATCH/DELETE /api/v3/knowledge-regions/{knowledge_region_id}`, `POST /api/v3/knowledge-regions/{knowledge_region_id}/simulation`, `GET /api/v3/knowledge-regions/jobs/{job_id}`. Create takes `protocol_ids` and optional AI-use catalog ids. Uncertain Systems prepares simulated data. Do not send `strategy_ids` or `custom_strategies`. Class-level readings are `get_protocol_class_readings`. Engine: v3 proof-of-work embeddings. Product readings: Reference Proximity, Mental Model Maturity, AI use, and Skills Model. Field meanings: **Interpreting result fields** below. Figures: `/visualization-ideas.md`. Path models: **Path model versions**.

**Skill file:** `/skill.md`
**Visualization ideas:** `/visualization-ideas.md`
**Human docs:** `/docs/proof-of-work-api`
**Base URL:** `https://uncertain.systems` (or your self-hosted origin)
**MCP:** `POST /api/mcp` with `Authorization: Bearer <api_key>`

Bearer access is a valid active key plus membership in the requested org. There is no plan gate.

**`organization_id` is required** on every protocol and knowledge-region call (users belong to multiple orgs). REST: body, query, or header `X-Organization-Id`. MCP: tool argument `organization_id`. Missing → `400` `organization_id_required`.

---

## Authentication

```http
Authorization: Bearer <api_key>
Content-Type: application/json
```

| Key type | Prefix | Created via |
|----------|--------|-------------|
| Organization member | `sk_` | Operator provision, or `POST /api/v3/pow/keys` with an existing key |

Each key is a single full-access token.

**Rate limit:** 120 requests per minute per key. Exceeded → `429` with `error.code = "rate_limit_exceeded"`.

---

## MCP

```http
POST /api/mcp (Authorization: Bearer <api_key>)
Content-Type: application/json
```

```json
{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }
```

**Tools (parity with REST):**

`list_catalog_problems`, `list_catalog_tags`, `list_protocols`, `create_protocol`, `get_protocol`, `list_protocol_versions`, `get_protocol_url`, `update_protocol`, `delete_protocol`, `list_protocol_links`, `create_protocol_link`, `delete_protocol_link`, `prepare_problem`, `get_protocol_uncertainty_tree`, `get_protocol_class_readings`, `list_protocol_people`, `get_protocol_person`, `get_protocol_simulation`, `prepare_protocol_board`, `list_protocol_settings`, `create_protocol_setting`, `get_protocol_setting`, `update_protocol_setting`, `delete_protocol_setting`, `upload_protocol_setting_asset`, `preview_protocol_setting`, `get_account`, `update_account`, `list_knowledge_regions`, `get_knowledge_region_options`, `create_knowledge_region`, `get_knowledge_region`, `update_knowledge_region`, `delete_knowledge_region`, `simulate_knowledge_region`, `get_knowledge_region_job`, `list_activity_commands`, `create_launch`, `get_launch_result`, `delete_person`, `list_api_keys`, `create_api_key`, `revoke_api_key`, `update_api_key_scopes`

**Partner agents:** `list_catalog_problems` → `create_protocol` (pick `catalog_problem_id` or write a challenge; optional `reference_trace`) → `prepare_problem` (also runs on create) → `get_protocol_uncertainty_tree` (view only) → `get_protocol` → `get_protocol_url` → students on canvas → `get_protocol_class_readings`. Optional `prepare_protocol_board` (starting board URL; not prepare-problem). Use `delete_protocol` when a protocol should be removed. Canvas logo: `update_account`. Protocol setting rows still exist; style fields are ignored on hosted screens. After a signed launch, `activity.completed` is a completion signal only; pull `get_launch_result` (all runs), `get_protocol_class_readings`, `list_protocol_people`, `get_protocol_person`, and `get_protocol_simulation` on that activity. Regions remain for creating labelled simulated sets: `get_knowledge_region_options` → `create_knowledge_region` → `get_knowledge_region_job` → `get_knowledge_region`. Class-level readings are `get_protocol_class_readings`, not leftover `get_knowledge_region_candidate`.

---

## Checklist

1. `list_catalog_problems`: ready catalog problems (reference embeddings, uncertainty tree, small labelled set)
2. `list_protocols`: knowledge verification protocols owned by this key
3. `create_protocol`. Pick `catalog_problem_id`, or send `challenge` (optional `exact_problem_on_canvas`), or `opening_canvas_scene` (or mint `prepare_protocol_board` and let a human draw a starting board). Optional `reference_trace` from one canvas solve. Also `enforced_channels`, `duration_minutes`. Do not send `kind`. Do not send `unsys_model_seed` / `generate_unsys`. Do not send `artifacts`, `files`, or `generate_problem_on_open`.
4. `prepare_problem`: ready reference embeddings, the service-generated uncertainty tree, and a small labelled set (also runs on create)
5. `get_protocol_uncertainty_tree`: view the service-generated tree. Professors do not build or edit it.
6. `get_protocol`
7. `get_protocol_url`: public launch URL. Query `identity` (aliases `id`, `candidate_id`, `study_code`) to skip Identify yourself. LTI custom `study_code` is also accepted. Set `require_study_code` on the protocol to hide the free-text identity form.
8. Optional `update_account` to set the canvas logo. `create_protocol_setting` still exists; style fields are ignored on hosted screens. Never send `prompt`.
9. `update_protocol`
10. `delete_protocol` when a protocol should be removed
11. Students work on the canvas. The app stores service embeddings, reference distances, and tree mismatch.
12. `get_protocol_class_readings`: group-level Reference Proximity, Mental Model Maturity, AI use, and Skills Model, plus per-person stored readings
13. `list_protocol_people`: external_user_id values with completions on that activity
14. `get_protocol_person`: all runs for one external_user_id, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model
15. `get_protocol_simulation`: simulated samples stored on that activity, with the same reading fields
16. `get_launch_result`: one person's runs on that activity (all completions)
17. `get_knowledge_region_options`: protocols, AI-use catalog, sample bounds (labelled simulated sets)
18. `create_knowledge_region` with `name` and `protocol_ids`. Uncertain Systems prepares simulated data. Optional `samples_per_strategy`, `include_human_data`, `ai_use_catalog_ids`, `samples_per_ai_use`. Do not send `strategy_ids` or `custom_strategies`.
19. `get_knowledge_region_job` while status is `queued` or `running`
20. `get_knowledge_region`: protocols, AI-use catalog, samples

Do not call `start_session`, `upload_proof_of_work`, or `end_session`. Those tools are not on the public catalog. Leftover REST `generate_protocol_unsys_seed`, `get_knowledge_region_run`, `get_knowledge_region_candidate`, and `get_knowledge_region_uncertainty_model` are not on the professor MCP journey.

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

## Error responses

Nested envelope `{ error: { code, message, details? } }` on every Protocol API and Knowledge Regions API failure.

### `unauthorized` (HTTP 401)

Bearer key missing or invalid.

```json
{
  "error": {
    "code": "unauthorized",
    "message": "Missing or invalid Authorization header"
  }
}
```

#### curl

```curl
# HTTP 401
{
  "error": {
    "code": "unauthorized",
    "message": "Missing or invalid Authorization header"
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 401
  // payload.error.code === "unauthorized"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "unauthorized",
  //     "message": "Missing or invalid Authorization header"
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 401
    # payload["error"]["code"] == "unauthorized"
    print(payload)
    # {
    #   "error": {
    #     "code": "unauthorized",
    #     "message": "Missing or invalid Authorization header"
    #   }
    # }
```

### `key_revoked` (HTTP 401)

Key is inactive.

```json
{
  "error": {
    "code": "key_revoked",
    "message": "API key has been revoked"
  }
}
```

#### curl

```curl
# HTTP 401
{
  "error": {
    "code": "key_revoked",
    "message": "API key has been revoked"
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 401
  // payload.error.code === "key_revoked"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "key_revoked",
  //     "message": "API key has been revoked"
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 401
    # payload["error"]["code"] == "key_revoked"
    print(payload)
    # {
    #   "error": {
    #     "code": "key_revoked",
    #     "message": "API key has been revoked"
    #   }
    # }
```

### `key_expired` (HTTP 401)

Key past expires_at.

```json
{
  "error": {
    "code": "key_expired",
    "message": "API key has expired"
  }
}
```

#### curl

```curl
# HTTP 401
{
  "error": {
    "code": "key_expired",
    "message": "API key has expired"
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 401
  // payload.error.code === "key_expired"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "key_expired",
  //     "message": "API key has expired"
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 401
    # payload["error"]["code"] == "key_expired"
    print(payload)
    # {
    #   "error": {
    #     "code": "key_expired",
    #     "message": "API key has expired"
    #   }
    # }
```

### `forbidden` (HTTP 403)

Caller is not a member of the requested organization.

```json
{
  "error": {
    "code": "forbidden",
    "message": "Forbidden"
  }
}
```

#### curl

```curl
# HTTP 403
{
  "error": {
    "code": "forbidden",
    "message": "Forbidden"
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 403
  // payload.error.code === "forbidden"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "forbidden",
  //     "message": "Forbidden"
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 403
    # payload["error"]["code"] == "forbidden"
    print(payload)
    # {
    #   "error": {
    #     "code": "forbidden",
    #     "message": "Forbidden"
    #   }
    # }
```

### `organization_id_required` (HTTP 400)

Pass organization_id in JSON, query, or X-Organization-Id.

```json
{
  "error": {
    "code": "organization_id_required",
    "message": "organization_id is required"
  }
}
```

#### curl

```curl
# HTTP 400
{
  "error": {
    "code": "organization_id_required",
    "message": "organization_id is required"
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 400
  // payload.error.code === "organization_id_required"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "organization_id_required",
  //     "message": "organization_id is required"
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 400
    # payload["error"]["code"] == "organization_id_required"
    print(payload)
    # {
    #   "error": {
    #     "code": "organization_id_required",
    #     "message": "organization_id is required"
    #   }
    # }
```

### `rate_limit_exceeded` (HTTP 429)

120 requests per minute per key.

```json
{
  "error": {
    "code": "rate_limit_exceeded",
    "message": "API rate limit exceeded",
    "details": {
      "limit": 120,
      "remaining": 0
    }
  }
}
```

#### curl

```curl
# HTTP 429
{
  "error": {
    "code": "rate_limit_exceeded",
    "message": "API rate limit exceeded",
    "details": {
      "limit": 120,
      "remaining": 0
    }
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 429
  // payload.error.code === "rate_limit_exceeded"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "rate_limit_exceeded",
  //     "message": "API rate limit exceeded",
  //     "details": {
  //       "limit": 120,
  //       "remaining": 0
  //     }
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 429
    # payload["error"]["code"] == "rate_limit_exceeded"
    print(payload)
    # {
    #   "error": {
    #     "code": "rate_limit_exceeded",
    #     "message": "API rate limit exceeded",
    #     "details": {
    #       "limit": 120,
    #       "remaining": 0
    #     }
    #   }
    # }
```

### `not_found` (HTTP 404)

Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

```json
{
  "error": {
    "code": "not_found",
    "message": "Protocol not found"
  }
}
```

#### curl

```curl
# HTTP 404
{
  "error": {
    "code": "not_found",
    "message": "Protocol not found"
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 404
  // payload.error.code === "not_found"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "not_found",
  //     "message": "Protocol not found"
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 404
    # payload["error"]["code"] == "not_found"
    print(payload)
    # {
    #   "error": {
    #     "code": "not_found",
    #     "message": "Protocol not found"
    #   }
    # }
```

### `validation_error` (HTTP 400)

Write bodies that fail authoring or wizard validation.

```json
{
  "error": {
    "code": "validation_error",
    "message": "challenge is required"
  }
}
```

#### curl

```curl
# HTTP 400
{
  "error": {
    "code": "validation_error",
    "message": "challenge is required"
  }
}
```

#### JavaScript

```javascript
if (!response.ok) {
  const payload = await response.json();
  // HTTP 400
  // payload.error.code === "validation_error"
  console.error(payload);
  // {
  //   "error": {
  //     "code": "validation_error",
  //     "message": "challenge is required"
  //   }
  // }
}
```

#### Python

```python
if not response.ok:
    payload = response.json()
    # HTTP 400
    # payload["error"]["code"] == "validation_error"
    print(payload)
    # {
    #   "error": {
    #     "code": "validation_error",
    #     "message": "challenge is required"
    #   }
    # }
```

## Schemas

### enforced_channels (request)

Channels the protocol run requires. Default is none (board-only). Set a flag to require audio.

Used by: `create_protocol`, `update_protocol`

```json
{
  "audio": true
}
```

### unsys_model_seed (request)

Rejected on create_protocol / update_protocol. The uncertainty tree is generated by the service. Professors view it with get_protocol_uncertainty_tree.

Used by: `create_protocol`, `update_protocol`

```json
{
  "model": {
    "rootId": "linear-systems",
    "branches": [
      {
        "id": "linear-systems",
        "title": "Linear systems",
        "parentId": null,
        "observation": "Ax = b",
        "children": [
          {
            "id": "row-reduce",
            "title": "Row reduce",
            "weight": 0.3
          },
          {
            "id": "inverse",
            "title": "Inverse",
            "weight": 0.8
          }
        ]
      }
    ]
  }
}
```

### opening_canvas_scene (request)

Prepared board source. The Work canvas is the challenge.

Used by: `create_protocol`, `update_protocol`

```json
{
  "elements": [],
  "appState": {},
  "files": {}
}
```

### protocol (response)

Presented knowledge verification protocol.

Used by: `create_protocol`, `get_protocol`, `update_protocol`, `list_protocols`

```json
{
  "id": "11111111-1111-1111-1111-111111111111",
  "name": "Linear systems",
  "challenge": "Solve Ax = b",
  "questions": [
    "Solve Ax = b"
  ],
  "duration_minutes": null,
  "authoring_source": "problem",
  "exact_problem_on_canvas": true,
  "generate_problem_on_open": false,
  "opening_canvas_scene": null,
  "embeddings_problem_id": "prb_…",
  "embeddings_problem_version": 1,
  "tags": [
    "bayes"
  ],
  "reference_source": "generated",
  "enforced_channels": {
    "audio": true
  },
  "public_token": "vf_…",
  "owner_user_id": "user_…",
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "protocol_setting_id": null,
  "created_at": "2026-11-27T00:00:00.000Z",
  "updated_at": "2026-11-27T00:00:00.000Z"
}
```

### catalog_problem (response)

A ready catalog problem: reference embeddings, a service-generated uncertainty tree, and a small labelled set.

Used by: `list_catalog_problems`

```json
{
  "id": "prb_…",
  "title": "Linear systems",
  "statement": "Solve Ax = b",
  "slug": "linear-systems",
  "ready": true,
  "reference_count": 1,
  "labelled_count": 6,
  "has_tree": true
}
```

### catalog_tags (response)

Tags this organization can see (own plus public).

Used by: `list_catalog_tags`

```json
{
  "tags": [
    {
      "tag": "bayes",
      "count": 4
    }
  ]
}
```

### protocol_versions (response)

Published versions for one activity.

Used by: `list_protocol_versions`

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "embeddings_problem_id": "prb_…",
  "versions": [
    {
      "version": 1,
      "published_at": "2026-12-30T18:00:00.000Z",
      "content_hash": "h1",
      "title": "Linear systems"
    }
  ]
}
```

### prepare_problem (response)

Prepare-problem result. Reference embeddings, the service-generated uncertainty tree, and a small labelled set are ready when status is ready.

Used by: `prepare_problem`, `create_protocol`

```json
{
  "embeddings_problem_id": "prb_…",
  "reference_source": "generated",
  "tree_ready": true,
  "labelled_set_ready": true,
  "status": "ready"
}
```

### class_readings (response)

Class-level readings from stored service fields. Engine: v3 proof-of-work embeddings serving v4.0.0 fields. Readings: Reference Proximity, Mental Model Maturity, AI use, Skills Model.

Used by: `get_protocol_class_readings`

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "engine": "v3 proof-of-work embeddings",
  "readings": {
    "reference": {
      "name": "Reference",
      "description": "Distance to the reference embeddings and Uncertainty reduction."
    },
    "reference_proximity": {
      "name": "Reference Proximity",
      "cosine_similarity": 0.58
    },
    "mental_model_maturity": {
      "name": "Mental Model Maturity",
      "value": 0.62,
      "value_band": "connected",
      "definition": "Linked across steps"
    },
    "skills": {
      "name": "Skills",
      "families": []
    },
    "skills_model": {
      "name": "Skills Model",
      "status": "insufficient_sessions",
      "min_sessions": 3,
      "session_count": 2,
      "taxonomies": null
    },
    "ai_use": {
      "name": "AI use",
      "families": []
    }
  },
  "people": [
    {
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "origin": "human",
      "run_count": 2,
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.42,
          "status": "ready"
        },
        "reference_proximity": {
          "cosine_similarity": 0.58,
          "distance": 0.42
        },
        "mental_model_maturity": {
          "value": 0.62,
          "value_band": "connected",
          "definition": "Linked across steps"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "skills_model": {
          "status": "insufficient_sessions",
          "min_sessions": 3,
          "session_count": 2,
          "taxonomies": null
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

### launch_result (response)

Completions for one person on one activity. result is the latest; runs lists every completion, newest first.

Used by: `get_launch_result`

```json
{
  "result": {
    "activity_id": "11111111-1111-1111-1111-111111111111",
    "public_token": "pub_…",
    "external_user_id": "cand_9",
    "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
    "path_alignment": 82.5,
    "feedback_text": "On track. This work sits on the group's typical path.",
    "created_at": "2026-12-14T18:22:01.000Z",
    "activity_revision": 1,
    "problem_version": 1
  },
  "runs": [
    {
      "run_id": "44444444-4444-4444-4444-444444444444",
      "embedding_id": "emb_…",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "public_token": "pub_…",
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "origin": "human",
      "path_alignment": 82.5,
      "created_at": "2026-12-14T18:22:01.000Z",
      "activity_revision": 1,
      "problem_version": 1
    }
  ]
}
```

### protocol_people (response)

External user ids with completions on one activity or protocol. run_count is every completion, not only the latest.

Used by: `list_protocol_people`

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "external_user_ids": [
    "cand_9"
  ],
  "people": [
    {
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "run_count": 2
    }
  ]
}
```

### protocol_person (response)

Every completion for one external_user_id on one activity, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model.

Used by: `get_protocol_person`

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "external_user_id": "cand_9",
  "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
  "skills_model": {
    "status": "insufficient_sessions",
    "min_sessions": 3,
    "session_count": 2,
    "taxonomies": null
  },
  "runs": [
    {
      "run_id": "44444444-4444-4444-4444-444444444444",
      "embedding_id": "emb_…",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "origin": "human",
      "created_at": "2026-12-14T18:22:01.000Z",
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.42,
          "status": "ready"
        },
        "reference_proximity": {
          "cosine_similarity": 0.58,
          "distance": 0.42
        },
        "mental_model_maturity": {
          "value": 0.62,
          "value_band": "connected",
          "definition": "Linked across steps"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "skills_model": {
          "status": "insufficient_sessions",
          "min_sessions": 3,
          "session_count": 2,
          "taxonomies": null
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

### protocol_simulation (response)

Simulated samples stored on one activity or protocol. Same sample fields as a knowledge region, without creating a region.

Used by: `get_protocol_simulation`

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "sample_count": 1,
  "samples": [
    {
      "id": "emb_…",
      "identity": "Simulated",
      "origin": "simulated",
      "point_kind": "simulated",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "source": "simulated",
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.51,
          "status": "ready"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

### protocol_url (response)

Public launch URL. identity is null when the learner will be asked for an ID.

Used by: `get_protocol_url`

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "url": "https://uncertain.systems/v/vf_…?identity=learner-42",
  "path": "/v/vf_…?identity=learner-42",
  "identity": "learner-42"
}
```

### protocol setting style (paintable parts) (request)

No prompt. Set tokens (rail), canvas (board fill/ink/zen/grid), and background_image. Colors: hex or rgb/rgba. Optional preset dark|light|high_contrast fills tokens + canvas fill/ink.

Used by: `create_protocol_setting`, `update_protocol_setting`, `list_protocol_settings`, `get_protocol_setting`

```json
{
  "name": "Night rail",
  "preset": "dark",
  "style": {
    "tokens": {
      "background": "#000000",
      "panel": "#000000",
      "border": "rgba(255,255,255,0.3)",
      "text": "#ffffff",
      "muted": "rgba(255,255,255,0.4)",
      "accent": "#ffffff",
      "overlay": "rgba(0,0,0,0.55)"
    },
    "canvas": {
      "background": "#0a0a0a",
      "stroke": "#e1e1e1",
      "zen_mode": true,
      "grid_mode": true
    },
    "background_image": "https://example.com/still.png"
  }
}
```

### custom_strategies (request)

Removed. Sending strategy_ids, strategyIds, custom_strategies, or customStrategies on create_knowledge_region or simulate_knowledge_region returns HTTP 400 validation_error. Uncertain Systems prepares simulated data.

Used by: `create_knowledge_region`, `simulate_knowledge_region`

```json
{
  "error": {
    "code": "validation_error",
    "message": "Do not send strategy_ids, strategyIds, custom_strategies, or customStrategies. Uncertain Systems prepares simulated data."
  }
}
```

### create_knowledge_region (request)

Create body. Send name and protocol_ids. Uncertain Systems prepares simulated data. Do not send strategy_ids or custom_strategies.

Used by: `create_knowledge_region`, `simulate_knowledge_region`

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems region",
  "protocol_ids": [
    "11111111-1111-1111-1111-111111111111"
  ],
  "samples_per_strategy": 12,
  "include_human_data": false,
  "ai_use_catalog_ids": [],
  "samples_per_ai_use": 6
}
```

### knowledge_region_options (response)

Wizard options: protocols, AI-use catalog, sample bounds.

Used by: `get_knowledge_region_options`

```json
{
  "wizard_steps": [
    "name",
    "protocols",
    "ai-use",
    "run"
  ],
  "default_samples_per_strategy": 12,
  "min_samples_per_strategy": 3,
  "max_samples_per_strategy": 48,
  "ai_use_catalog": [],
  "default_checked": [],
  "default_samples_per_ai_use": 6,
  "min_samples_per_ai_use": 3,
  "max_samples_per_ai_use": 12,
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems",
      "challenge": "Solve Ax = b",
      "question_count": 1,
      "real_session_count": 0
    }
  ]
}
```

### simulation_job (response)

202 body from create_knowledge_region / simulate_knowledge_region. One job to poll via get_knowledge_region_job. See Interpreting result fields.

Used by: `create_knowledge_region`, `simulate_knowledge_region`, `get_knowledge_region_job`

```json
{
  "type": "job",
  "job_id": "33333333-3333-3333-3333-333333333333",
  "family": "exploration",
  "status": "queued",
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "follow_up_job_id": null,
  "progress": [],
  "cost_usd": 0,
  "error": null,
  "plan_cursor": 0,
  "plan_length": 24
}
```

### knowledge_region (response)

Region with protocols, AI-use catalog, and samples. No vectors. `model_versions` lists the region's centroid stats per Path model (default first, `is_default: true`); the other fields use the default model. See Interpreting result fields and /visualization-ideas.md.

Used by: `get_knowledge_region`, `list_knowledge_regions`

```json
{
  "id": "22222222-2222-2222-2222-222222222222",
  "name": "Linear systems region",
  "description": "region-simulation: 1 flows · 12 samples · 0 real",
  "created_at": "2026-11-27T00:00:00.000Z",
  "subject_count": 1,
  "embedding_model_id": "flowcfg-v2.1-learned-d96",
  "model_versions": [
    {
      "model_id": "flowcfg-v2.1-learned-d96",
      "is_default": true,
      "dim": 96,
      "cosine_threshold": 0.82,
      "mean_radius": 0.21,
      "subject_count": 12
    },
    {
      "model_id": "flowcfg-v1-d96",
      "is_default": false,
      "dim": 96,
      "cosine_threshold": 0.78,
      "mean_radius": 0.25,
      "subject_count": 12
    }
  ],
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems"
    }
  ],
  "samples_per_strategy": 12,
  "simulated_count": 12,
  "cohort_count": 0,
  "analysis_count": 0,
  "real_session_count": 0,
  "samples": [
    {
      "id": "emb_…",
      "identity": "Simulated",
      "origin": "simulated",
      "point_kind": "simulated",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "source": "simulated"
    }
  ]
}
```

### knowledge_region_candidate (response)

Closed metrics for one candidate in a named space (default path), computed in the default Path model. Engine: v3 proof-of-work embeddings. Product readings: Reference (distance to the reference embeddings, and Uncertainty reduction via `unsys`), Skills (`path`, `pairwise`), and AI use. Same field names for simulated runs and real learners. See Interpreting result fields and /visualization-ideas.md.

Used by: `get_knowledge_region_candidate`

```json
{
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "candidate_id": "learner-42",
  "embedding_model_id": "flowcfg-v2.1-learned-d96",
  "space": "path",
  "dim": 96,
  "observations": [
    {
      "id": "emb_…",
      "created_at": "2026-11-27T00:00:00.000Z",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "unsys": {
        "distance": 0.4,
        "excess": 0.1,
        "steps": 3
      }
    }
  ],
  "unsys": {
    "average": 0.4,
    "observation_count": 1,
    "scored_count": 1,
    "flows": []
  },
  "path": {
    "segments": [],
    "span": null
  },
  "pairwise": {
    "observation_ids": [
      "emb_…"
    ],
    "matrix": [
      [
        0
      ]
    ]
  },
  "model_versions": [
    {
      "model_id": "flowcfg-v2.1-learned-d96",
      "is_default": true,
      "observations": [
        {
          "id": "emb_…"
        }
      ]
    },
    {
      "model_id": "flowcfg-v1-d96",
      "is_default": false,
      "observations": [
        {
          "id": "emb_…"
        }
      ]
    }
  ]
}
```

### uncertainty_model (response)

Reference Uncertain Systems uncertainty model (hidden-state tree) plus the candidate walk overlay. See Interpreting result fields.

Used by: `get_knowledge_region_uncertainty_model`

```json
{
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "candidate_id": "learner-42",
  "observation_id": "emb_…",
  "run_id": "44444444-4444-4444-4444-444444444444",
  "identity": "learner-42",
  "reference": {
    "root_id": "linear-systems",
    "hidden_states": [
      {
        "id": "linear-systems",
        "title": "Linear systems",
        "parent_id": null
      }
    ]
  },
  "mapped": {
    "sequence": [
      "linear-systems",
      "row-reduce"
    ],
    "hidden_states": []
  },
  "overlay": {
    "walk": [
      "linear-systems",
      "row-reduce"
    ]
  }
}
```

## Simulated data Uncertain Systems prepares

`create_knowledge_region` and `simulate_knowledge_region` do not accept `strategy_ids` or `custom_strategies`. Sending either field (or `strategyIds` / `customStrategies`) returns HTTP 400 `validation_error`. Uncertain Systems prepares and controls simulated data from the selected protocols. Call `get_knowledge_region_options` for protocols, AI-use catalog, and sample bounds.

- `exploit-heavy` · **Exploit-heavy**. Goes for the answer it already thinks is best and explores little.
- `information-seeking` · **Information-seeking**. Chooses steps that reduce uncertainty most, even if they are slower.
- `novelty-seeking` · **Novelty-seeking**. Goes for unfamiliar parts of the problem.
- `balanced` · **Balanced**. Explores early, then commits.
- `narrow-and-deep` · **Narrow and deep**. Stays with one approach and goes deep.

These ids name how Uncertain Systems generates simulated traces. They are not request fields.

## Interpreting result fields

The professor journey uses **group-level** readings from `get_protocol_class_readings`. The app stores service embeddings, reference distances, and tree mismatch. It does not compute them. Engine: **v3 proof-of-work embeddings**.

Same field names for **simulated runs** and **real learners**. Simulated points are walks Uncertain Systems prepares, plus optional AI-use catalog walks. Real points are people who opened a protocol. Neither set is a verdict about acceptable AI use: each institution decides that.

Professors have **four readings**:

1. **Reference Proximity.** Cosine proximity to the reference path (`cosine_similarity`, stored as 1 minus distance) plus Uncertainty reduction (`unsys.*`).
2. **Mental Model Maturity.** A value on `[0, 1]` and `value_band`: Uncertain (no stable model yet), Partial (isolated pieces), Connected (linked across steps), Coherent (unified coherent model). Display uses `value_band`, never `band`.
3. **AI use.** Axes `content`, `agency`, and `critique`. When `content` is `none`, agency and critique are omitted from the person view.
4. **Skills Model.** SOLO, Bloom, DOK, and Dreyfus across 3 or more sessions for that person (`status`, `session_count`, `min_sessions`, `taxonomies`). Fewer than 3 sessions returns `insufficient_sessions`.

They are **not** a detector, a character sketch, or a claim that someone used a tool they were not allowed to use.

Figures: `/visualization-ideas.md`. Path model catalog, default id, and `model_versions` shape: **Path model versions** (do not mix L2 across models). Path / pairwise L2 is only comparable within one `model_id`; `unsys.*` is independent of Path model.

Do not infer how the Path representation is produced. Use the published numbers as distances in the named space and `model_id`. Ignore leftover keys that are not listed here.

Leftover REST `get_knowledge_region_candidate` is not on the professor MCP journey. Prefer `get_protocol_class_readings`.

### What "closer" means

- **Uncertain Systems reference uncertainty model**: the service-generated hidden-state tree for the protocol. Professors view it with `get_protocol_uncertainty_tree`. Do not send `unsys_model_seed` / `uncertainty_model`. Leftover REST `get_knowledge_region_uncertainty_model` returns that tree as `reference` and a walk as `mapped.sequence` / `overlay.walk`.
- **`observations[].unsys.distance`**: mean extra cost of the walk versus the cheapest outgoing edge at each step on that tree: `excess / max(1, steps)` when a projected policy exists. **Lower is closer** to the reference breakdown. `0` means every recorded step matched the cheapest prepared edge. The value is **≥ 0** and **not** clipped to `[0, 1]`; it grows with how much dearer the chosen edges were. `null` means that observation has no projected policy (do not treat null as zero).
- **`observations[].unsys.excess`**: sum of (chosen edge price − cheapest outgoing price) over recorded steps. **≥ 0**. Same units as edge `price` on the tree.
- **`observations[].unsys.steps`**: how many hidden states were taken on that walk. Integer **≥ 0**. Distance divides excess by `max(1, steps)`, so a one-step miss and a long slightly-dear walk can share a similar distance for different reasons. Read distance **with** excess and steps.
- **`unsys.average`**: mean of finite `observations[].unsys.distance` values for this class or leftover candidate payload. `null` when none are finite.
- **`unsys.observation_count`**: number of observations in this payload (including those with `unsys.distance: null`).
- **`unsys.scored_count`**: number of observations that have a finite `unsys.distance`. Compare `scored_count` to `observation_count` before averaging.
- **`unsys.flows[]`**: the same unsys fields grouped by `flow_id` (protocol). Use when a region spans more than one protocol.

These unsys fields are **the same construction** for a simulated identity and for a real learner. A simulated walk can sit far from the expected path; a person can sit near it. Uncertainty reduction is one of the two Reference metrics. It is not an AI-use label.

### Other leftover candidate fields

- **`knowledge_region_id`**, **`candidate_id`**: region and identity queried on leftover REST. `candidate_id` matches `samples[].identity` (real label or simulated label).
- **`space`**: this client returns `"path"` even if you pass another `space` query. `dim` is published on the payload (96 for current Path models).
- **`observations[].id`**: observation id (`emb_…`). **`created_at`**: timestamp; observations are ordered by time then id.
- **`observations[].flow_id`**: protocol id. **`observations[].run_id`**: leftover `get_knowledge_region_run` and optional `run_id` on the leftover uncertainty-model call.
- **`path.segments[]`**: consecutive-in-time L2 (`from_id`, `to_id`, `l2`) between observations **in the default Path model**. Empty when fewer than two observations.
- **`path.span`**: L2 from the first observation to the last, or `null`.
- **`pairwise.observation_ids`** / **`pairwise.matrix`**: square L2 matrix among observations; diagonal is `0`. Missing geometry becomes `0` (not a signal). Same model-id rule as path L2. Use path and pairwise for Skills.

The leftover candidate body is **closed**: no vectors, no other people's points, no proof-of-work, no transcripts. Unknown `candidate_id` still returns HTTP 200 with empty `observations`.

### Region list fields (`get_knowledge_region`)

Use these to know **what** you are comparing. Class-level distances come from `get_protocol_class_readings`.

- **`embedding_model_id`** / **`model_versions`**: default Path model and per-model centroid stats. See **Path model versions**.
- **`samples[]`**
  - **`origin`**: `"simulated"` or `"human"`.
  - **`point_kind`**: `"simulated"` (Uncertain Systems prepared walk), `"ai_use"` (AI-use catalog), `"cohort"` (named reference people), `"analysis"` (other human overlay).
  - **`run_id`**, **`flow_id`**, **`identity`**, **`source`**.
- **`simulated_count`**: samples with `point_kind === "simulated"` (not AI-use).
- **`cohort_count`** / **`analysis_count`**: human overlays by `point_kind`.
- **`real_session_count`**: samples with `origin === "human"`.
- **`samples_per_strategy`**, **`protocols`**, **`subject_count`**.

No vectors on this payload. No clusters.

### Jobs, leftover runs, uncertainty-model overlay

**`simulation_job`** (`create_knowledge_region`, `simulate_knowledge_region`, `get_knowledge_region_job`): `type: "job"`; `family` `"exploration"` or `"ai_use"`; `status` one of `"queued"`, `"running"`, `"done"`, `"failed"`; `plan_cursor` / `plan_length` progress; `cost_usd`; `error`. Create/simulate enqueue **one** job to poll until `done` or `failed` (the host runs the samples as a single job). `follow_up_job_id` may still be present when a follow-on family is chained. Do not read region details until the job you care about is `done`.

Leftover **`get_knowledge_region_run`** (actual body): `knowledge_region_id`, `run_id`, `pow` (indexed proof-of-work rows), `transcripts`, `speech`, `record` (`sample_count`, `shown_count`, `truncated`, `streams`, `files`, `rollup`). No person audio or video. Use to **see the work**; do not replace unsys distance with a transcript keyword hunt.

Leftover **`uncertainty_model`**: `reference` (tree: `root_id`, `hidden_states` with `parent_id`, titles, priced `edges`); `mapped.sequence` / `mapped.hidden_states` (walk as stored); `overlay.walk` and overlay hidden states (`visited`, `sequence`). Optional query `run_id`. This is the qualitative companion to `unsys.distance`: which hidden states were taken, not only how dear they were. Professors view the tree with `get_protocol_uncertainty_tree`.

### Caveats (simulated and real)

- Small `samples_per_strategy` (minimum 3) makes centroids jumpy; wait for the job `status: "done"` and prefer the region's configured sample counts (default 12 exploration, 6 AI-use).
- `include_human_data` overlays real sessions on the same region; it does not change how unsys distance is defined.
- Empty observations: the identity is unknown in this region, not a zero distance.
- Do not convert L2 or unsys distance into a percentage, a grade, or an "AI probability."


## Endpoints

Each public tool has REST and MCP parity. REST bodies are snake_case. MCP arguments match the REST fields plus `organization_id`. Examples are curl, JavaScript (`fetch`), and Python (`requests`).

### list_catalog_problems

- **MCP:** `list_catalog_problems`
- **REST:** `GET /api/v3/catalog/problems`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List ready catalog problems (reference embeddings, uncertainty tree, small labelled set).

List catalog problems this organization can see (own plus public). Filter with tags (all-of) and q. REST: GET /api/v3/catalog/problems.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `q` (optional, string · Search title and statement.)
- `tags` (optional, array · All-of tag filter.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "q": {
      "type": "string",
      "description": "Search title and statement."
    },
    "tags": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "All-of tag filter."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Schemas**

#### catalog_problem (response)

A ready catalog problem: reference embeddings, a service-generated uncertainty tree, and a small labelled set.

```json
{
  "id": "prb_…",
  "title": "Linear systems",
  "statement": "Solve Ax = b",
  "slug": "linear-systems",
  "ready": true,
  "reference_count": 1,
  "labelled_count": 6,
  "has_tree": true
}
```

**Response** (HTTP 200)

```json
{
  "problems": [
    {
      "id": "prb_…",
      "title": "Linear systems",
      "statement": "Solve Ax = b",
      "slug": "linear-systems",
      "ready": true,
      "reference_count": 1,
      "labelled_count": 6,
      "has_tree": true
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/catalog/problems?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/catalog/problems?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/catalog/problems?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### list_catalog_tags

- **MCP:** `list_catalog_tags`
- **REST:** `GET /api/v3/catalog/tags`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List tags this organization can see (own plus public).

List tags this organization can see (own plus public). REST: GET /api/v3/catalog/tags.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Schemas**

#### catalog_tags (response)

Tags this organization can see (own plus public).

```json
{
  "tags": [
    {
      "tag": "bayes",
      "count": 4
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "tags": [
    {
      "tag": "bayes",
      "count": 4
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/catalog/tags?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/catalog/tags?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/catalog/tags?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### list_protocols

- **MCP:** `list_protocols`
- **REST:** `GET /api/v3/protocols`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List knowledge verification protocols in the requested organization.

List knowledge verification protocols owned by this key. REST: GET /api/v3/protocols. Do not send kind.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Schemas**

#### protocol (response)

Presented knowledge verification protocol.

```json
{
  "id": "11111111-1111-1111-1111-111111111111",
  "name": "Linear systems",
  "challenge": "Solve Ax = b",
  "questions": [
    "Solve Ax = b"
  ],
  "duration_minutes": null,
  "authoring_source": "problem",
  "exact_problem_on_canvas": true,
  "generate_problem_on_open": false,
  "opening_canvas_scene": null,
  "embeddings_problem_id": "prb_…",
  "embeddings_problem_version": 1,
  "tags": [
    "bayes"
  ],
  "reference_source": "generated",
  "enforced_channels": {
    "audio": true
  },
  "public_token": "vf_…",
  "owner_user_id": "user_…",
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "protocol_setting_id": null,
  "created_at": "2026-11-27T00:00:00.000Z",
  "updated_at": "2026-11-27T00:00:00.000Z"
}
```

**Response** (HTTP 200)

```json
{
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems",
      "challenge": "Solve Ax = b",
      "questions": [
        "Solve Ax = b"
      ],
      "duration_minutes": null,
      "authoring_source": "problem",
      "exact_problem_on_canvas": true,
      "generate_problem_on_open": false,
      "opening_canvas_scene": null,
      "embeddings_problem_id": "prb_…",
      "embeddings_problem_version": 1,
      "tags": [
        "bayes"
      ],
      "reference_source": "generated",
      "enforced_channels": {
        "audio": true
      },
      "public_token": "vf_…",
      "owner_user_id": "user_…",
      "organization_id": "00000000-0000-0000-0000-000000000000",
      "protocol_setting_id": null,
      "created_at": "2026-11-27T00:00:00.000Z",
      "updated_at": "2026-11-27T00:00:00.000Z"
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### create_protocol

- **MCP:** `create_protocol`
- **REST:** `POST /api/v3/protocols`
- **Family:** Protocol API
- **Scope:** `protocols:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 201

Pick a ready catalog problem or create a new one. Optional professor canvas trace. Then prepare-problem.

Pick a ready catalog problem or create a new one. Optional reference_trace from one canvas solve. Then prepare-problem. Do not send a tree. REST: POST /api/v3/protocols. Pick a ready catalog problem or create a new one.

1. Pick: send catalog_problem_id from list_catalog_problems. The protocol links to that host problem. Name and challenge may be omitted (copied from the catalog).
2. Create: send challenge (aliases topic, problem, goal). Optional reference_trace or raw (Path object from one canvas solve). If omitted, the service generates a reference (reference_source generated). Aliases of reference_trace: professor_trace, professorTrace, referenceTrace.
3. Optional starting board: opening_canvas_scene. This is not the professor reference solve.

Do not send artifacts, files, or generate_problem_on_open. File upload is not an authoring source. Extra fields are ignored on REST create/update.

After create or pick, call prepare_problem (create_protocol also runs it). That readies reference embeddings, the service-generated uncertainty tree, and a small labelled set. Students are not ready until it completes.

Do not send unsys_model_seed, uncertainty_model, unsys_model, or generate_unsys. The uncertainty tree is always generated by the service. Professors can view it with get_protocol_uncertainty_tree.

Do not send kind. Create and list reject solve, calibration, calibrate, learn, mapping, and map.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems",
  "challenge": "Solve Ax = b",
  "exact_problem_on_canvas": true,
  "enforced_channels": {
    "audio": true
  }
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `name` (optional, string)
- `challenge` (optional, string · The Protocol Challenge. Required unless catalog_problem_id or opening_canvas_scene.)
- `topic` (optional, string · Alias of challenge.)
- `goal` (optional, string · Alias of challenge.)
- `problem` (optional, string · Alias of challenge.)
- `questions` (optional, array)
- `duration_minutes` (optional, number · Run countdown in minutes.)
- `action_catalog` (optional, number, one of 4, 8, 16)
- `exact_problem_on_canvas` (optional, boolean · Written Protocol Challenge source only. Puts challenge on the Work canvas as written. Ignored with opening_canvas_scene. Default false.)
- `opening_canvas_scene` (optional, object · Optional starting board. The Work canvas is the challenge. Takes priority over exact_problem_on_canvas. This is not the professor reference solve.)
- `catalog_problem_id` (optional, string · Pick a ready catalog problem from list_catalog_problems. The protocol links to that host problem. Alias embeddings_problem_id.)
- `embeddings_problem_id` (optional, string · Alias of catalog_problem_id.)
- `tags` (optional, array · Free-form tags stored on the embeddings-service problem.)
- `draft_only` (optional, boolean · If true, save a draft and do not publish a new version. Default false (publish immediately).)
- `correction` (optional, boolean · If true, publish as a title or typo correction and reuse the same references.)
- `reference_trace` (optional, object · Optional Path object from one canvas solve. Sent on create so the service embeds it as the reference (reference_source reference). Omit so the service generates a reference (generated).)
- `professor_trace` (optional, object · Alias of reference_trace.)
- `raw` (optional, object · Alias of reference_trace.)
- `unsys_model_seed` (optional, object · Rejected. Do not send a tree. Leftover shape { model } with priced parent to child edges, or nested { title, children, weight, nodes }. The service generates the uncertainty tree. Professors view it with get_protocol_uncertainty_tree.)
- `uncertainty_model` (optional, object · Rejected alias of unsys_model_seed. Do not send a tree.)
- `unsys_model` (optional, object · Rejected alias of unsys_model_seed. Do not send a tree.)
- `generate_unsys` (optional, boolean · Rejected. The uncertainty tree is generated by the service.)
- `unsys_guidance` (optional, string · Rejected. Do not send a tree.)
- `commands` (optional, object · Optional Extended Commands for the canvas side panel. Typed fields, Run, and an output log. Recorded on the private trace. Omit or empty for today's protocol.)
- `side_panel` (optional, object · Optional command side-panel tabs { tabs: [{ id, label }] }. Alias sidePanel.)
- `enforced_channels` (optional, object · Channels the run requires (audio).)
- `enforced_channels.audio` (optional, boolean)
- `protocol_setting_id` (optional, string · Named protocol canvas setting from GET /api/v3/protocol-settings. Omit or pass empty/default to use the organization default.)
- `canvas_capture` (optional, object · Ignored. Board Mermaid snapshots are always recorded.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "name": {
      "type": "string"
    },
    "challenge": {
      "type": "string",
      "description": "The Protocol Challenge. Required unless catalog_problem_id or opening_canvas_scene."
    },
    "topic": {
      "type": "string",
      "description": "Alias of challenge."
    },
    "goal": {
      "type": "string",
      "description": "Alias of challenge."
    },
    "problem": {
      "type": "string",
      "description": "Alias of challenge."
    },
    "questions": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "duration_minutes": {
      "type": "number",
      "description": "Run countdown in minutes."
    },
    "action_catalog": {
      "type": "number",
      "enum": [
        4,
        8,
        16
      ]
    },
    "exact_problem_on_canvas": {
      "type": "boolean",
      "description": "Written Protocol Challenge source only. Puts challenge on the Work canvas as written. Ignored with opening_canvas_scene. Default false."
    },
    "opening_canvas_scene": {
      "type": "object",
      "description": "Optional starting board. The Work canvas is the challenge. Takes priority over exact_problem_on_canvas. This is not the professor reference solve."
    },
    "catalog_problem_id": {
      "type": "string",
      "description": "Pick a ready catalog problem from list_catalog_problems. The protocol links to that host problem. Alias embeddings_problem_id."
    },
    "embeddings_problem_id": {
      "type": "string",
      "description": "Alias of catalog_problem_id."
    },
    "tags": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Free-form tags stored on the embeddings-service problem."
    },
    "draft_only": {
      "type": "boolean",
      "description": "If true, save a draft and do not publish a new version. Default false (publish immediately)."
    },
    "correction": {
      "type": "boolean",
      "description": "If true, publish as a title or typo correction and reuse the same references."
    },
    "reference_trace": {
      "type": "object",
      "description": "Optional Path object from one canvas solve. Sent on create so the service embeds it as the reference (reference_source reference). Omit so the service generates a reference (generated)."
    },
    "professor_trace": {
      "type": "object",
      "description": "Alias of reference_trace."
    },
    "raw": {
      "type": "object",
      "description": "Alias of reference_trace."
    },
    "unsys_model_seed": {
      "type": "object",
      "description": "Rejected. Do not send a tree. Leftover shape { model } with priced parent to child edges, or nested { title, children, weight, nodes }. The service generates the uncertainty tree. Professors view it with get_protocol_uncertainty_tree."
    },
    "uncertainty_model": {
      "type": "object",
      "description": "Rejected alias of unsys_model_seed. Do not send a tree."
    },
    "unsys_model": {
      "type": "object",
      "description": "Rejected alias of unsys_model_seed. Do not send a tree."
    },
    "generate_unsys": {
      "type": "boolean",
      "description": "Rejected. The uncertainty tree is generated by the service."
    },
    "unsys_guidance": {
      "type": "string",
      "description": "Rejected. Do not send a tree."
    },
    "commands": {
      "type": "object",
      "description": "Optional Extended Commands for the canvas side panel. Typed fields, Run, and an output log. Recorded on the private trace. Omit or empty for today's protocol."
    },
    "side_panel": {
      "type": "object",
      "description": "Optional command side-panel tabs { tabs: [{ id, label }] }. Alias sidePanel."
    },
    "enforced_channels": {
      "type": "object",
      "description": "Channels the run requires (audio).",
      "properties": {
        "audio": {
          "type": "boolean"
        }
      },
      "additionalProperties": false
    },
    "protocol_setting_id": {
      "type": "string",
      "description": "Named protocol canvas setting from GET /api/v3/protocol-settings. Omit or pass empty/default to use the organization default."
    },
    "canvas_capture": {
      "type": "object",
      "description": "Ignored. Board Mermaid snapshots are always recorded.",
      "additionalProperties": true
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Schemas**

#### enforced_channels (request)

Channels the protocol run requires. Default is none (board-only). Set a flag to require audio.

```json
{
  "audio": true
}
```

#### unsys_model_seed (request)

Rejected on create_protocol / update_protocol. The uncertainty tree is generated by the service. Professors view it with get_protocol_uncertainty_tree.

```json
{
  "model": {
    "rootId": "linear-systems",
    "branches": [
      {
        "id": "linear-systems",
        "title": "Linear systems",
        "parentId": null,
        "observation": "Ax = b",
        "children": [
          {
            "id": "row-reduce",
            "title": "Row reduce",
            "weight": 0.3
          },
          {
            "id": "inverse",
            "title": "Inverse",
            "weight": 0.8
          }
        ]
      }
    ]
  }
}
```

#### opening_canvas_scene (request)

Prepared board source. The Work canvas is the challenge.

```json
{
  "elements": [],
  "appState": {},
  "files": {}
}
```

#### protocol (response)

Presented knowledge verification protocol.

```json
{
  "id": "11111111-1111-1111-1111-111111111111",
  "name": "Linear systems",
  "challenge": "Solve Ax = b",
  "questions": [
    "Solve Ax = b"
  ],
  "duration_minutes": null,
  "authoring_source": "problem",
  "exact_problem_on_canvas": true,
  "generate_problem_on_open": false,
  "opening_canvas_scene": null,
  "embeddings_problem_id": "prb_…",
  "embeddings_problem_version": 1,
  "tags": [
    "bayes"
  ],
  "reference_source": "generated",
  "enforced_channels": {
    "audio": true
  },
  "public_token": "vf_…",
  "owner_user_id": "user_…",
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "protocol_setting_id": null,
  "created_at": "2026-11-27T00:00:00.000Z",
  "updated_at": "2026-11-27T00:00:00.000Z"
}
```

#### prepare_problem (response)

Prepare-problem result. Reference embeddings, the service-generated uncertainty tree, and a small labelled set are ready when status is ready.

```json
{
  "embeddings_problem_id": "prb_…",
  "reference_source": "generated",
  "tree_ready": true,
  "labelled_set_ready": true,
  "status": "ready"
}
```

**Response** (HTTP 201)

```json
{
  "protocol": {
    "id": "11111111-1111-1111-1111-111111111111",
    "name": "Linear systems",
    "challenge": "Solve Ax = b",
    "questions": [
      "Solve Ax = b"
    ],
    "duration_minutes": null,
    "authoring_source": "problem",
    "exact_problem_on_canvas": true,
    "generate_problem_on_open": false,
    "opening_canvas_scene": null,
    "embeddings_problem_id": "prb_…",
    "embeddings_problem_version": 1,
    "tags": [
      "bayes"
    ],
    "reference_source": "generated",
    "enforced_channels": {
      "audio": true
    },
    "public_token": "vf_…",
    "owner_user_id": "user_…",
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "protocol_setting_id": null,
    "created_at": "2026-11-27T00:00:00.000Z",
    "updated_at": "2026-11-27T00:00:00.000Z"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `validation_error` · HTTP 400 · Write bodies that fail authoring or wizard validation.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/protocols?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems",
    "challenge": "Solve Ax = b",
    "exact_problem_on_canvas": true,
    "enforced_channels": {
      "audio": true
    }
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems",
    "challenge": "Solve Ax = b",
    "exact_problem_on_canvas": true,
    "enforced_channels": {
      "audio": true
    }
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/protocols?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "name": "Linear systems",
        "challenge": "Solve Ax = b",
        "exact_problem_on_canvas": true,
        "enforced_channels": {
            "audio": true
        }
    },
)
print(response.json())
```

### get_protocol

- **MCP:** `get_protocol`
- **REST:** `GET /api/v3/protocols/{protocol_id}`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Read one knowledge verification protocol.

Read one knowledge verification protocol. REST: GET /api/v3/protocols/{protocol_id}.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol (response)

Presented knowledge verification protocol.

```json
{
  "id": "11111111-1111-1111-1111-111111111111",
  "name": "Linear systems",
  "challenge": "Solve Ax = b",
  "questions": [
    "Solve Ax = b"
  ],
  "duration_minutes": null,
  "authoring_source": "problem",
  "exact_problem_on_canvas": true,
  "generate_problem_on_open": false,
  "opening_canvas_scene": null,
  "embeddings_problem_id": "prb_…",
  "embeddings_problem_version": 1,
  "tags": [
    "bayes"
  ],
  "reference_source": "generated",
  "enforced_channels": {
    "audio": true
  },
  "public_token": "vf_…",
  "owner_user_id": "user_…",
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "protocol_setting_id": null,
  "created_at": "2026-11-27T00:00:00.000Z",
  "updated_at": "2026-11-27T00:00:00.000Z"
}
```

**Response** (HTTP 200)

```json
{
  "protocol": {
    "id": "11111111-1111-1111-1111-111111111111",
    "name": "Linear systems",
    "challenge": "Solve Ax = b",
    "questions": [
      "Solve Ax = b"
    ],
    "duration_minutes": null,
    "authoring_source": "problem",
    "exact_problem_on_canvas": true,
    "generate_problem_on_open": false,
    "opening_canvas_scene": null,
    "embeddings_problem_id": "prb_…",
    "embeddings_problem_version": 1,
    "tags": [
      "bayes"
    ],
    "reference_source": "generated",
    "enforced_channels": {
      "audio": true
    },
    "public_token": "vf_…",
    "owner_user_id": "user_…",
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "protocol_setting_id": null,
    "created_at": "2026-11-27T00:00:00.000Z",
    "updated_at": "2026-11-27T00:00:00.000Z"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### list_protocol_versions

- **MCP:** `list_protocol_versions`
- **REST:** `GET /api/v3/protocols/{protocol_id}/versions`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List published versions for one activity (number, published_at, content hash).

List published versions for one activity. REST: GET /api/v3/protocols/{protocol_id}/versions. Alias GET /api/v3/activities/{activity_id}/versions.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `activity_id` (optional, string · Alias of protocol_id.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "activity_id": {
      "type": "string",
      "description": "Alias of protocol_id."
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol_versions (response)

Published versions for one activity.

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "embeddings_problem_id": "prb_…",
  "versions": [
    {
      "version": 1,
      "published_at": "2026-12-30T18:00:00.000Z",
      "content_hash": "h1",
      "title": "Linear systems"
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "embeddings_problem_id": "prb_…",
  "versions": [
    {
      "version": 1,
      "published_at": "2026-12-30T18:00:00.000Z",
      "content_hash": "h1",
      "title": "Linear systems"
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/versions?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/versions?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/versions?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### get_protocol_url

- **MCP:** `get_protocol_url`
- **REST:** `GET /api/v3/protocols/{protocol_id}/url`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Public URL for a protocol. Optional identity (or id) is prepopulated; the learner is not asked for an ID.

Public launch URL for a protocol. Pass identity (or id) to prepopulate the participant ID so the flow does not ask for it. REST: GET /api/v3/protocols/{protocol_id}/url.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)
- `identity`

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `identity` (optional, string · Participant ID to put on the URL. Omit for a URL that asks for identity.)
- `id` (optional, string · Alias of identity.)
- `candidate_id` (optional, string · Alias of identity.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "identity": {
      "type": "string",
      "description": "Participant ID to put on the URL. Omit for a URL that asks for identity."
    },
    "id": {
      "type": "string",
      "description": "Alias of identity."
    },
    "candidate_id": {
      "type": "string",
      "description": "Alias of identity."
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol_url (response)

Public launch URL. identity is null when the learner will be asked for an ID.

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "url": "https://uncertain.systems/v/vf_…?identity=learner-42",
  "path": "/v/vf_…?identity=learner-42",
  "identity": "learner-42"
}
```

**Response** (HTTP 200)

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "url": "https://uncertain.systems/v/vf_…?identity=learner-42",
  "path": "/v/vf_…?identity=learner-42",
  "identity": "learner-42"
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/url?organization_id=00000000-0000-0000-0000-000000000000&identity=learner-42' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/url?organization_id=00000000-0000-0000-0000-000000000000&identity=learner-42", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/url?organization_id=00000000-0000-0000-0000-000000000000&identity=learner-42",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### update_protocol

- **MCP:** `update_protocol`
- **REST:** `PATCH /api/v3/protocols/{protocol_id}`
- **Family:** Protocol API
- **Scope:** `protocols:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Update a knowledge verification protocol.

Update a knowledge verification protocol (same fields as create_protocol). Do not send a tree. REST: PATCH /api/v3/protocols/{protocol_id}. Pick a ready catalog problem or create a new one.

1. Pick: send catalog_problem_id from list_catalog_problems. The protocol links to that host problem. Name and challenge may be omitted (copied from the catalog).
2. Create: send challenge (aliases topic, problem, goal). Optional reference_trace or raw (Path object from one canvas solve). If omitted, the service generates a reference (reference_source generated). Aliases of reference_trace: professor_trace, professorTrace, referenceTrace.
3. Optional starting board: opening_canvas_scene. This is not the professor reference solve.

Do not send artifacts, files, or generate_problem_on_open. File upload is not an authoring source. Extra fields are ignored on REST create/update.

After create or pick, call prepare_problem (create_protocol also runs it). That readies reference embeddings, the service-generated uncertainty tree, and a small labelled set. Students are not ready until it completes.

Do not send unsys_model_seed, uncertainty_model, unsys_model, or generate_unsys. The uncertainty tree is always generated by the service. Professors can view it with get_protocol_uncertainty_tree.

Do not send kind. Create and list reject solve, calibration, calibrate, learn, mapping, and map.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems (revised)",
  "tags": [
    "bayes"
  ]
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `name` (optional, string)
- `challenge` (optional, string · The Protocol Challenge. Required unless catalog_problem_id or opening_canvas_scene.)
- `topic` (optional, string · Alias of challenge.)
- `goal` (optional, string · Alias of challenge.)
- `problem` (optional, string · Alias of challenge.)
- `questions` (optional, array)
- `duration_minutes` (optional, number · Run countdown in minutes.)
- `action_catalog` (optional, number, one of 4, 8, 16)
- `exact_problem_on_canvas` (optional, boolean · Written Protocol Challenge source only. Puts challenge on the Work canvas as written. Ignored with opening_canvas_scene. Default false.)
- `opening_canvas_scene` (optional, object · Optional starting board. The Work canvas is the challenge. Takes priority over exact_problem_on_canvas. This is not the professor reference solve.)
- `catalog_problem_id` (optional, string · Pick a ready catalog problem from list_catalog_problems. The protocol links to that host problem. Alias embeddings_problem_id.)
- `embeddings_problem_id` (optional, string · Alias of catalog_problem_id.)
- `tags` (optional, array · Free-form tags stored on the embeddings-service problem.)
- `draft_only` (optional, boolean · If true, save a draft and do not publish a new version. Default false (publish immediately).)
- `correction` (optional, boolean · If true, publish as a title or typo correction and reuse the same references.)
- `reference_trace` (optional, object · Optional Path object from one canvas solve. Sent on create so the service embeds it as the reference (reference_source reference). Omit so the service generates a reference (generated).)
- `professor_trace` (optional, object · Alias of reference_trace.)
- `raw` (optional, object · Alias of reference_trace.)
- `unsys_model_seed` (optional, object · Rejected. Do not send a tree. Leftover shape { model } with priced parent to child edges, or nested { title, children, weight, nodes }. The service generates the uncertainty tree. Professors view it with get_protocol_uncertainty_tree.)
- `uncertainty_model` (optional, object · Rejected alias of unsys_model_seed. Do not send a tree.)
- `unsys_model` (optional, object · Rejected alias of unsys_model_seed. Do not send a tree.)
- `generate_unsys` (optional, boolean · Rejected. The uncertainty tree is generated by the service.)
- `unsys_guidance` (optional, string · Rejected. Do not send a tree.)
- `commands` (optional, object · Optional Extended Commands for the canvas side panel. Typed fields, Run, and an output log. Recorded on the private trace. Omit or empty for today's protocol.)
- `side_panel` (optional, object · Optional command side-panel tabs { tabs: [{ id, label }] }. Alias sidePanel.)
- `enforced_channels` (optional, object · Channels the run requires (audio).)
- `enforced_channels.audio` (optional, boolean)
- `protocol_setting_id` (optional, string · Named protocol canvas setting from GET /api/v3/protocol-settings. Omit or pass empty/default to use the organization default.)
- `canvas_capture` (optional, object · Ignored. Board Mermaid snapshots are always recorded.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "name": {
      "type": "string"
    },
    "challenge": {
      "type": "string",
      "description": "The Protocol Challenge. Required unless catalog_problem_id or opening_canvas_scene."
    },
    "topic": {
      "type": "string",
      "description": "Alias of challenge."
    },
    "goal": {
      "type": "string",
      "description": "Alias of challenge."
    },
    "problem": {
      "type": "string",
      "description": "Alias of challenge."
    },
    "questions": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "duration_minutes": {
      "type": "number",
      "description": "Run countdown in minutes."
    },
    "action_catalog": {
      "type": "number",
      "enum": [
        4,
        8,
        16
      ]
    },
    "exact_problem_on_canvas": {
      "type": "boolean",
      "description": "Written Protocol Challenge source only. Puts challenge on the Work canvas as written. Ignored with opening_canvas_scene. Default false."
    },
    "opening_canvas_scene": {
      "type": "object",
      "description": "Optional starting board. The Work canvas is the challenge. Takes priority over exact_problem_on_canvas. This is not the professor reference solve."
    },
    "catalog_problem_id": {
      "type": "string",
      "description": "Pick a ready catalog problem from list_catalog_problems. The protocol links to that host problem. Alias embeddings_problem_id."
    },
    "embeddings_problem_id": {
      "type": "string",
      "description": "Alias of catalog_problem_id."
    },
    "tags": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Free-form tags stored on the embeddings-service problem."
    },
    "draft_only": {
      "type": "boolean",
      "description": "If true, save a draft and do not publish a new version. Default false (publish immediately)."
    },
    "correction": {
      "type": "boolean",
      "description": "If true, publish as a title or typo correction and reuse the same references."
    },
    "reference_trace": {
      "type": "object",
      "description": "Optional Path object from one canvas solve. Sent on create so the service embeds it as the reference (reference_source reference). Omit so the service generates a reference (generated)."
    },
    "professor_trace": {
      "type": "object",
      "description": "Alias of reference_trace."
    },
    "raw": {
      "type": "object",
      "description": "Alias of reference_trace."
    },
    "unsys_model_seed": {
      "type": "object",
      "description": "Rejected. Do not send a tree. Leftover shape { model } with priced parent to child edges, or nested { title, children, weight, nodes }. The service generates the uncertainty tree. Professors view it with get_protocol_uncertainty_tree."
    },
    "uncertainty_model": {
      "type": "object",
      "description": "Rejected alias of unsys_model_seed. Do not send a tree."
    },
    "unsys_model": {
      "type": "object",
      "description": "Rejected alias of unsys_model_seed. Do not send a tree."
    },
    "generate_unsys": {
      "type": "boolean",
      "description": "Rejected. The uncertainty tree is generated by the service."
    },
    "unsys_guidance": {
      "type": "string",
      "description": "Rejected. Do not send a tree."
    },
    "commands": {
      "type": "object",
      "description": "Optional Extended Commands for the canvas side panel. Typed fields, Run, and an output log. Recorded on the private trace. Omit or empty for today's protocol."
    },
    "side_panel": {
      "type": "object",
      "description": "Optional command side-panel tabs { tabs: [{ id, label }] }. Alias sidePanel."
    },
    "enforced_channels": {
      "type": "object",
      "description": "Channels the run requires (audio).",
      "properties": {
        "audio": {
          "type": "boolean"
        }
      },
      "additionalProperties": false
    },
    "protocol_setting_id": {
      "type": "string",
      "description": "Named protocol canvas setting from GET /api/v3/protocol-settings. Omit or pass empty/default to use the organization default."
    },
    "canvas_capture": {
      "type": "object",
      "description": "Ignored. Board Mermaid snapshots are always recorded.",
      "additionalProperties": true
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### enforced_channels (request)

Channels the protocol run requires. Default is none (board-only). Set a flag to require audio.

```json
{
  "audio": true
}
```

#### unsys_model_seed (request)

Rejected on create_protocol / update_protocol. The uncertainty tree is generated by the service. Professors view it with get_protocol_uncertainty_tree.

```json
{
  "model": {
    "rootId": "linear-systems",
    "branches": [
      {
        "id": "linear-systems",
        "title": "Linear systems",
        "parentId": null,
        "observation": "Ax = b",
        "children": [
          {
            "id": "row-reduce",
            "title": "Row reduce",
            "weight": 0.3
          },
          {
            "id": "inverse",
            "title": "Inverse",
            "weight": 0.8
          }
        ]
      }
    ]
  }
}
```

#### opening_canvas_scene (request)

Prepared board source. The Work canvas is the challenge.

```json
{
  "elements": [],
  "appState": {},
  "files": {}
}
```

#### protocol (response)

Presented knowledge verification protocol.

```json
{
  "id": "11111111-1111-1111-1111-111111111111",
  "name": "Linear systems",
  "challenge": "Solve Ax = b",
  "questions": [
    "Solve Ax = b"
  ],
  "duration_minutes": null,
  "authoring_source": "problem",
  "exact_problem_on_canvas": true,
  "generate_problem_on_open": false,
  "opening_canvas_scene": null,
  "embeddings_problem_id": "prb_…",
  "embeddings_problem_version": 1,
  "tags": [
    "bayes"
  ],
  "reference_source": "generated",
  "enforced_channels": {
    "audio": true
  },
  "public_token": "vf_…",
  "owner_user_id": "user_…",
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "protocol_setting_id": null,
  "created_at": "2026-11-27T00:00:00.000Z",
  "updated_at": "2026-11-27T00:00:00.000Z"
}
```

**Response** (HTTP 200)

```json
{
  "protocol": {
    "id": "11111111-1111-1111-1111-111111111111",
    "name": "Linear systems",
    "challenge": "Solve Ax = b",
    "questions": [
      "Solve Ax = b"
    ],
    "duration_minutes": null,
    "authoring_source": "problem",
    "exact_problem_on_canvas": true,
    "generate_problem_on_open": false,
    "opening_canvas_scene": null,
    "embeddings_problem_id": "prb_…",
    "embeddings_problem_version": 1,
    "tags": [
      "bayes"
    ],
    "reference_source": "generated",
    "enforced_channels": {
      "audio": true
    },
    "public_token": "vf_…",
    "owner_user_id": "user_…",
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "protocol_setting_id": null,
    "created_at": "2026-11-27T00:00:00.000Z",
    "updated_at": "2026-11-27T00:00:00.000Z"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.
- `validation_error` · HTTP 400 · Write bodies that fail authoring or wizard validation.

**Examples**

#### curl

```bash
curl -sS -X PATCH 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems (revised)",
    "tags": [
      "bayes"
    ]
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "PATCH",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems (revised)",
    "tags": [
      "bayes"
    ]
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "PATCH",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "name": "Linear systems (revised)",
        "tags": [
            "bayes"
        ]
    },
)
print(response.json())
```

### delete_protocol

- **MCP:** `delete_protocol`
- **REST:** `DELETE /api/v3/protocols/{protocol_id}`
- **Family:** Protocol API
- **Scope:** `protocols:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Delete a knowledge verification protocol.

Delete a knowledge verification protocol. REST: DELETE /api/v3/protocols/{protocol_id}.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Response** (HTTP 200)

```json
{
  "deleted": true,
  "protocol_id": "11111111-1111-1111-1111-111111111111"
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X DELETE 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "DELETE",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "DELETE",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### list_protocol_links

- **MCP:** `list_protocol_links`
- **REST:** `GET /api/v3/protocols/{protocol_id}/links`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List extra labeled public URLs for a protocol.

List extra labeled public URLs for a protocol. REST: GET /api/v3/protocols/{protocol_id}/links.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### create_protocol_link

- **MCP:** `create_protocol_link`
- **REST:** `POST /api/v3/protocols/{protocol_id}/links`
- **Family:** Protocol API
- **Scope:** `protocols:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Mint an extra labeled public URL for a protocol. The label is stored on the session.

Mint an extra labeled public URL. The label is stored on the session. REST: POST /api/v3/protocols/{protocol_id}/links.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "label": "section-a"
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `label` (optional, string · Label on this public URL.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "label": {
      "type": "string",
      "description": "Label on this public URL."
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "label": "section-a"
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "label": "section-a"
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "label": "section-a"
    },
)
print(response.json())
```

### delete_protocol_link

- **MCP:** `delete_protocol_link`
- **REST:** `DELETE /api/v3/protocols/{protocol_id}/links/{link_id}`
- **Family:** Protocol API
- **Scope:** `protocols:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Remove an extra labeled public URL from a protocol.

Remove an extra labeled public URL. REST: DELETE /api/v3/protocols/{protocol_id}/links/{link_id}.

**Path parameters**

- `protocol_id` (string, required)
- `link_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `link_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "link_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "protocol_id",
    "link_id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X DELETE 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links/66666666-6666-6666-6666-666666666666?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links/66666666-6666-6666-6666-666666666666?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "DELETE",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "DELETE",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/links/66666666-6666-6666-6666-666666666666?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### prepare_problem

- **MCP:** `prepare_problem`
- **REST:** `POST /api/v3/protocols/{protocol_id}/prepare-problem`
- **Family:** Protocol API
- **Scope:** `protocols:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Ready a protocol: reference embeddings, service-generated uncertainty tree, and a small labelled set.

Ready the protocol: ensure reference embeddings, GET the service-generated uncertainty tree, and confirm a small labelled set. The problem is not student-ready until this completes. REST: POST /api/v3/protocols/{protocol_id}/prepare-problem.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000"
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `catalog_problem_id` (optional, string · Optional ready catalog problem id if not already stored on the protocol.)
- `reference_trace` (optional, object · Optional Path object from one canvas solve.)
- `professor_trace` (optional, object · Alias of reference_trace.)
- `raw` (optional, object · Alias of reference_trace.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "catalog_problem_id": {
      "type": "string",
      "description": "Optional ready catalog problem id if not already stored on the protocol."
    },
    "reference_trace": {
      "type": "object",
      "description": "Optional Path object from one canvas solve."
    },
    "professor_trace": {
      "type": "object",
      "description": "Alias of reference_trace."
    },
    "raw": {
      "type": "object",
      "description": "Alias of reference_trace."
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### prepare_problem (response)

Prepare-problem result. Reference embeddings, the service-generated uncertainty tree, and a small labelled set are ready when status is ready.

```json
{
  "embeddings_problem_id": "prb_…",
  "reference_source": "generated",
  "tree_ready": true,
  "labelled_set_ready": true,
  "status": "ready"
}
```

**Response** (HTTP 200)

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "prepare_problem": {
    "embeddings_problem_id": "prb_…",
    "reference_source": "generated",
    "tree_ready": true,
    "labelled_set_ready": true,
    "status": "ready"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.
- `validation_error` · HTTP 400 · Write bodies that fail authoring or wizard validation.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/prepare-problem?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000"
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/prepare-problem?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000"
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/prepare-problem?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000"
    },
)
print(response.json())
```

### get_protocol_uncertainty_tree

- **MCP:** `get_protocol_uncertainty_tree`
- **REST:** `GET /api/v3/protocols/{protocol_id}/uncertainty-tree`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

View the service-generated uncertainty tree for a protocol. Professors do not build or edit it.

View the service-generated uncertainty tree. Professors do not build or edit it. REST: GET /api/v3/protocols/{protocol_id}/uncertainty-tree.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Response** (HTTP 200)

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "embeddings_problem_id": "prb_…",
  "title": "Uncertainty tree",
  "hint": "Generated by the service. View only.",
  "tree": {
    "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
    "candidate_id": "learner-42",
    "observation_id": "emb_…",
    "run_id": "44444444-4444-4444-4444-444444444444",
    "identity": "learner-42",
    "reference": {
      "root_id": "linear-systems",
      "hidden_states": [
        {
          "id": "linear-systems",
          "title": "Linear systems",
          "parent_id": null
        }
      ]
    },
    "mapped": {
      "sequence": [
        "linear-systems",
        "row-reduce"
      ],
      "hidden_states": []
    },
    "overlay": {
      "walk": [
        "linear-systems",
        "row-reduce"
      ]
    }
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/uncertainty-tree?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/uncertainty-tree?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/uncertainty-tree?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### get_protocol_class_readings

- **MCP:** `get_protocol_class_readings`
- **REST:** `GET /api/v3/protocols/{protocol_id}/readings`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Class-level readings from stored service fields: Reference Proximity, Mental Model Maturity, AI use, and Skills Model, plus per-person stored readings. Engine: v3 proof-of-work embeddings.

Class-level readings from stored service fields, plus per-person rows. Engine: v3 proof-of-work embeddings. Readings: Reference Proximity, Mental Model Maturity, AI use, Skills Model. REST: GET /api/v3/protocols/{protocol_id}/readings.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### class_readings (response)

Class-level readings from stored service fields. Engine: v3 proof-of-work embeddings serving v4.0.0 fields. Readings: Reference Proximity, Mental Model Maturity, AI use, Skills Model.

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "engine": "v3 proof-of-work embeddings",
  "readings": {
    "reference": {
      "name": "Reference",
      "description": "Distance to the reference embeddings and Uncertainty reduction."
    },
    "reference_proximity": {
      "name": "Reference Proximity",
      "cosine_similarity": 0.58
    },
    "mental_model_maturity": {
      "name": "Mental Model Maturity",
      "value": 0.62,
      "value_band": "connected",
      "definition": "Linked across steps"
    },
    "skills": {
      "name": "Skills",
      "families": []
    },
    "skills_model": {
      "name": "Skills Model",
      "status": "insufficient_sessions",
      "min_sessions": 3,
      "session_count": 2,
      "taxonomies": null
    },
    "ai_use": {
      "name": "AI use",
      "families": []
    }
  },
  "people": [
    {
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "origin": "human",
      "run_count": 2,
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.42,
          "status": "ready"
        },
        "reference_proximity": {
          "cosine_similarity": 0.58,
          "distance": 0.42
        },
        "mental_model_maturity": {
          "value": 0.62,
          "value_band": "connected",
          "definition": "Linked across steps"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "skills_model": {
          "status": "insufficient_sessions",
          "min_sessions": 3,
          "session_count": 2,
          "taxonomies": null
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "engine": "v3 proof-of-work embeddings",
  "readings": {
    "reference": {
      "name": "Reference",
      "description": "Distance to the reference embeddings and Uncertainty reduction."
    },
    "reference_proximity": {
      "name": "Reference Proximity",
      "cosine_similarity": 0.58
    },
    "mental_model_maturity": {
      "name": "Mental Model Maturity",
      "value": 0.62,
      "value_band": "connected",
      "definition": "Linked across steps"
    },
    "skills": {
      "name": "Skills",
      "families": []
    },
    "skills_model": {
      "name": "Skills Model",
      "status": "insufficient_sessions",
      "min_sessions": 3,
      "session_count": 2,
      "taxonomies": null
    },
    "ai_use": {
      "name": "AI use",
      "families": []
    }
  },
  "people": [
    {
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "origin": "human",
      "run_count": 2,
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.42,
          "status": "ready"
        },
        "reference_proximity": {
          "cosine_similarity": 0.58,
          "distance": 0.42
        },
        "mental_model_maturity": {
          "value": 0.62,
          "value_band": "connected",
          "definition": "Linked across steps"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "skills_model": {
          "status": "insufficient_sessions",
          "min_sessions": 3,
          "session_count": 2,
          "taxonomies": null
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/readings?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/readings?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/readings?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### list_protocol_people

- **MCP:** `list_protocol_people`
- **REST:** `GET /api/v3/protocols/{protocol_id}/people`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List external user ids with completions on one activity or protocol. All runs, not only the latest.

List external_user_id values with completions on one activity or protocol. REST: GET /api/v3/protocols/{protocol_id}/people. Alias GET /api/v3/activities/{activity_id}/people.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `activity_id` (optional, string · Alias of protocol_id.)
- `flow_id` (optional, string · Alias of protocol_id.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "activity_id": {
      "type": "string",
      "description": "Alias of protocol_id."
    },
    "flow_id": {
      "type": "string",
      "description": "Alias of protocol_id."
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol_people (response)

External user ids with completions on one activity or protocol. run_count is every completion, not only the latest.

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "external_user_ids": [
    "cand_9"
  ],
  "people": [
    {
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "run_count": 2
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "external_user_ids": [
    "cand_9"
  ],
  "people": [
    {
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "run_count": 2
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/people?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/people?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/people?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### get_protocol_person

- **MCP:** `get_protocol_person`
- **REST:** `GET /api/v3/protocols/{protocol_id}/people/{external_user_id}`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

All runs for one external_user_id on an activity, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model readings.

All runs for one external_user_id on an activity, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model. Not only the latest run. REST: GET /api/v3/protocols/{protocol_id}/people/{external_user_id}. Alias GET /api/v3/activities/{activity_id}/people/{external_user_id}.

**Path parameters**

- `protocol_id` (string, required)
- `external_user_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `activity_id` (optional, string · Alias of protocol_id.)
- `flow_id` (optional, string · Alias of protocol_id.)
- `external_user_id` (required, string)
- `version` (optional, string · Optional. Omit to return every run. `latest` keeps only the latest published version. A number keeps that version.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "activity_id": {
      "type": "string",
      "description": "Alias of protocol_id."
    },
    "flow_id": {
      "type": "string",
      "description": "Alias of protocol_id."
    },
    "external_user_id": {
      "type": "string"
    },
    "version": {
      "type": "string",
      "description": "Optional. Omit to return every run. `latest` keeps only the latest published version. A number keeps that version."
    }
  },
  "required": [
    "organization_id",
    "protocol_id",
    "external_user_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol_person (response)

Every completion for one external_user_id on one activity, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model.

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "external_user_id": "cand_9",
  "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
  "skills_model": {
    "status": "insufficient_sessions",
    "min_sessions": 3,
    "session_count": 2,
    "taxonomies": null
  },
  "runs": [
    {
      "run_id": "44444444-4444-4444-4444-444444444444",
      "embedding_id": "emb_…",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "origin": "human",
      "created_at": "2026-12-14T18:22:01.000Z",
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.42,
          "status": "ready"
        },
        "reference_proximity": {
          "cosine_similarity": 0.58,
          "distance": 0.42
        },
        "mental_model_maturity": {
          "value": 0.62,
          "value_band": "connected",
          "definition": "Linked across steps"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "skills_model": {
          "status": "insufficient_sessions",
          "min_sessions": 3,
          "session_count": 2,
          "taxonomies": null
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "external_user_id": "cand_9",
  "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
  "skills_model": {
    "status": "insufficient_sessions",
    "min_sessions": 3,
    "session_count": 2,
    "taxonomies": null
  },
  "runs": [
    {
      "run_id": "44444444-4444-4444-4444-444444444444",
      "embedding_id": "emb_…",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "origin": "human",
      "created_at": "2026-12-14T18:22:01.000Z",
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.42,
          "status": "ready"
        },
        "reference_proximity": {
          "cosine_similarity": 0.58,
          "distance": 0.42
        },
        "mental_model_maturity": {
          "value": 0.62,
          "value_band": "connected",
          "definition": "Linked across steps"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "skills_model": {
          "status": "insufficient_sessions",
          "min_sessions": 3,
          "session_count": 2,
          "taxonomies": null
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/people/cand_9?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/people/cand_9?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/people/cand_9?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### get_protocol_simulation

- **MCP:** `get_protocol_simulation`
- **REST:** `GET /api/v3/protocols/{protocol_id}/simulation`
- **Family:** Protocol API
- **Scope:** `protocols:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Read simulated samples stored on one activity or protocol. Does not require a knowledge region.

Read simulated samples stored on one activity or protocol. Does not require a knowledge region. REST: GET /api/v3/protocols/{protocol_id}/simulation. Alias GET /api/v3/activities/{activity_id}/simulation.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `activity_id` (optional, string · Alias of protocol_id.)
- `flow_id` (optional, string · Alias of protocol_id.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "activity_id": {
      "type": "string",
      "description": "Alias of protocol_id."
    },
    "flow_id": {
      "type": "string",
      "description": "Alias of protocol_id."
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol_simulation (response)

Simulated samples stored on one activity or protocol. Same sample fields as a knowledge region, without creating a region.

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "sample_count": 1,
  "samples": [
    {
      "id": "emb_…",
      "identity": "Simulated",
      "origin": "simulated",
      "point_kind": "simulated",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "source": "simulated",
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.51,
          "status": "ready"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "activity_id": "11111111-1111-1111-1111-111111111111",
  "protocol_id": "11111111-1111-1111-1111-111111111111",
  "sample_count": 1,
  "samples": [
    {
      "id": "emb_…",
      "identity": "Simulated",
      "origin": "simulated",
      "point_kind": "simulated",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "source": "simulated",
      "readings": {
        "reference": {
          "name": "Reference",
          "value": 0.51,
          "status": "ready"
        },
        "skills": {
          "name": "Skills",
          "families": []
        },
        "ai_use": {
          "name": "AI use",
          "families": []
        }
      }
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/simulation?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/simulation?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/simulation?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### prepare_protocol_board

- **MCP:** `prepare_protocol_board`
- **REST:** `POST /api/v3/protocols/{protocol_id}/prepare-board`
- **Family:** Protocol API
- **Scope:** `protocols:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Mint a /prepare/{token} URL so a human can draw an optional starting board. This is not prepare-problem.

Mint a human /prepare/{token} URL to draw an optional starting board. This is not prepare-problem. Return this URL to the user; do not invent board pixels. REST: POST /api/v3/protocols/{protocol_id}/prepare-board.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "expires_in_hours": 24
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `expires_in_hours` (optional, integer, min 1, max 168 · Token lifetime. Default 24, max 168.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "expires_in_hours": {
      "type": "integer",
      "minimum": 1,
      "maximum": 168,
      "description": "Token lifetime. Default 24, max 168."
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/prepare-board?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "expires_in_hours": 24
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/prepare-board?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "expires_in_hours": 24
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/prepare-board?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "expires_in_hours": 24
    },
)
print(response.json())
```

### list_protocol_settings

- **MCP:** `list_protocol_settings`
- **REST:** `GET /api/v3/protocol-settings`
- **Family:** Protocol API
- **Scope:** `org:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List named protocol canvas settings in the requested organization.

List named protocol canvas settings. REST: GET /api/v3/protocol-settings. Paintable parts only. No prompt.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Schemas**

#### protocol setting style (paintable parts) (request)

No prompt. Set tokens (rail), canvas (board fill/ink/zen/grid), and background_image. Colors: hex or rgb/rgba. Optional preset dark|light|high_contrast fills tokens + canvas fill/ink.

```json
{
  "name": "Night rail",
  "preset": "dark",
  "style": {
    "tokens": {
      "background": "#000000",
      "panel": "#000000",
      "border": "rgba(255,255,255,0.3)",
      "text": "#ffffff",
      "muted": "rgba(255,255,255,0.4)",
      "accent": "#ffffff",
      "overlay": "rgba(0,0,0,0.55)"
    },
    "canvas": {
      "background": "#0a0a0a",
      "stroke": "#e1e1e1",
      "zen_mode": true,
      "grid_mode": true
    },
    "background_image": "https://example.com/still.png"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocol-settings?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocol-settings?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocol-settings?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### create_protocol_setting

- **MCP:** `create_protocol_setting`
- **REST:** `POST /api/v3/protocol-settings`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Create a named protocol canvas setting. Style, preset, and stills are accepted and stored, then ignored on hosted screens.

Create a named protocol canvas setting. Style, preset, and background_image are accepted and stored, then ignored on hosted screens (light/dark is chosen by the person using the canvas). Do not send prompt. REST: POST /api/v3/protocol-settings.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Night rail",
  "preset": "dark"
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `name` (required, string)
- `preset` (optional, string, one of dark, light, high_contrast · Fills rail tokens and board fill/ink only. Not a prompt.)
- `is_default` (optional, boolean · Promote this row to the organization default. Factory Uncertain Systems stays locked.)
- `style` (optional, object · Paintable parts. tokens.background (rail), panel, border, text, muted, accent, overlay; canvas.background, canvas.stroke, canvas.zen_mode, canvas.grid_mode; background_image (URL). Hex or rgb/rgba. No prompt.)
- `style.tokens` (optional, object)
- `style.tokens.background` (optional, string)
- `style.tokens.panel` (optional, string)
- `style.tokens.border` (optional, string)
- `style.tokens.text` (optional, string)
- `style.tokens.muted` (optional, string)
- `style.tokens.accent` (optional, string)
- `style.tokens.overlay` (optional, string)
- `style.canvas` (optional, object)
- `style.canvas.background` (optional, string)
- `style.canvas.stroke` (optional, string)
- `style.canvas.zen_mode` (optional, boolean)
- `style.canvas.grid_mode` (optional, boolean)
- `style.background_image` (optional, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "name": {
      "type": "string"
    },
    "preset": {
      "type": "string",
      "enum": [
        "dark",
        "light",
        "high_contrast"
      ],
      "description": "Fills rail tokens and board fill/ink only. Not a prompt."
    },
    "is_default": {
      "type": "boolean",
      "description": "Promote this row to the organization default. Factory Uncertain Systems stays locked."
    },
    "style": {
      "type": "object",
      "description": "Paintable parts. tokens.background (rail), panel, border, text, muted, accent, overlay; canvas.background, canvas.stroke, canvas.zen_mode, canvas.grid_mode; background_image (URL). Hex or rgb/rgba. No prompt.",
      "properties": {
        "tokens": {
          "type": "object",
          "properties": {
            "background": {
              "type": "string"
            },
            "panel": {
              "type": "string"
            },
            "border": {
              "type": "string"
            },
            "text": {
              "type": "string"
            },
            "muted": {
              "type": "string"
            },
            "accent": {
              "type": "string"
            },
            "overlay": {
              "type": "string"
            }
          },
          "additionalProperties": false
        },
        "canvas": {
          "type": "object",
          "properties": {
            "background": {
              "type": "string"
            },
            "stroke": {
              "type": "string"
            },
            "zen_mode": {
              "type": "boolean"
            },
            "grid_mode": {
              "type": "boolean"
            }
          },
          "additionalProperties": false
        },
        "background_image": {
          "type": "string"
        }
      },
      "additionalProperties": false
    }
  },
  "required": [
    "organization_id",
    "name"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol setting style (paintable parts) (request)

No prompt. Set tokens (rail), canvas (board fill/ink/zen/grid), and background_image. Colors: hex or rgb/rgba. Optional preset dark|light|high_contrast fills tokens + canvas fill/ink.

```json
{
  "name": "Night rail",
  "preset": "dark",
  "style": {
    "tokens": {
      "background": "#000000",
      "panel": "#000000",
      "border": "rgba(255,255,255,0.3)",
      "text": "#ffffff",
      "muted": "rgba(255,255,255,0.4)",
      "accent": "#ffffff",
      "overlay": "rgba(0,0,0,0.55)"
    },
    "canvas": {
      "background": "#0a0a0a",
      "stroke": "#e1e1e1",
      "zen_mode": true,
      "grid_mode": true
    },
    "background_image": "https://example.com/still.png"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/protocol-settings?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Night rail",
    "preset": "dark"
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocol-settings?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Night rail",
    "preset": "dark"
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/protocol-settings?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "name": "Night rail",
        "preset": "dark"
    },
)
print(response.json())
```

### get_protocol_setting

- **MCP:** `get_protocol_setting`
- **REST:** `GET /api/v3/protocol-settings/{id}`
- **Family:** Protocol API
- **Scope:** `org:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Read one named protocol canvas setting.

Read one named protocol canvas setting. REST: GET /api/v3/protocol-settings/{id}.

**Path parameters**

- `id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `id` (required, string · Protocol setting id.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "id": {
      "type": "string",
      "description": "Protocol setting id."
    }
  },
  "required": [
    "organization_id",
    "id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol setting style (paintable parts) (request)

No prompt. Set tokens (rail), canvas (board fill/ink/zen/grid), and background_image. Colors: hex or rgb/rgba. Optional preset dark|light|high_contrast fills tokens + canvas fill/ink.

```json
{
  "name": "Night rail",
  "preset": "dark",
  "style": {
    "tokens": {
      "background": "#000000",
      "panel": "#000000",
      "border": "rgba(255,255,255,0.3)",
      "text": "#ffffff",
      "muted": "rgba(255,255,255,0.4)",
      "accent": "#ffffff",
      "overlay": "rgba(0,0,0,0.55)"
    },
    "canvas": {
      "background": "#0a0a0a",
      "stroke": "#e1e1e1",
      "zen_mode": true,
      "grid_mode": true
    },
    "background_image": "https://example.com/still.png"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### update_protocol_setting

- **MCP:** `update_protocol_setting`
- **REST:** `PATCH /api/v3/protocol-settings/{id}`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Update a named protocol canvas setting. Style fields are accepted and stored, then ignored on hosted screens.

Update a named protocol canvas setting. Style is a partial merge, stored then ignored on hosted screens. Do not send prompt. REST: PATCH /api/v3/protocol-settings/{id}.

**Path parameters**

- `id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "style": {
    "canvas": {
      "zen_mode": false
    }
  }
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `id` (required, string)
- `name` (optional, string)
- `preset` (optional, string, one of dark, light, high_contrast · Fills rail tokens and board fill/ink only. Not a prompt.)
- `is_default` (optional, boolean · Promote this row to the organization default. Factory Uncertain Systems stays locked.)
- `style` (optional, object · Paintable parts. tokens.background (rail), panel, border, text, muted, accent, overlay; canvas.background, canvas.stroke, canvas.zen_mode, canvas.grid_mode; background_image (URL). Hex or rgb/rgba. No prompt.)
- `style.tokens` (optional, object)
- `style.tokens.background` (optional, string)
- `style.tokens.panel` (optional, string)
- `style.tokens.border` (optional, string)
- `style.tokens.text` (optional, string)
- `style.tokens.muted` (optional, string)
- `style.tokens.accent` (optional, string)
- `style.tokens.overlay` (optional, string)
- `style.canvas` (optional, object)
- `style.canvas.background` (optional, string)
- `style.canvas.stroke` (optional, string)
- `style.canvas.zen_mode` (optional, boolean)
- `style.canvas.grid_mode` (optional, boolean)
- `style.background_image` (optional, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "id": {
      "type": "string"
    },
    "name": {
      "type": "string"
    },
    "preset": {
      "type": "string",
      "enum": [
        "dark",
        "light",
        "high_contrast"
      ],
      "description": "Fills rail tokens and board fill/ink only. Not a prompt."
    },
    "is_default": {
      "type": "boolean",
      "description": "Promote this row to the organization default. Factory Uncertain Systems stays locked."
    },
    "style": {
      "type": "object",
      "description": "Paintable parts. tokens.background (rail), panel, border, text, muted, accent, overlay; canvas.background, canvas.stroke, canvas.zen_mode, canvas.grid_mode; background_image (URL). Hex or rgb/rgba. No prompt.",
      "properties": {
        "tokens": {
          "type": "object",
          "properties": {
            "background": {
              "type": "string"
            },
            "panel": {
              "type": "string"
            },
            "border": {
              "type": "string"
            },
            "text": {
              "type": "string"
            },
            "muted": {
              "type": "string"
            },
            "accent": {
              "type": "string"
            },
            "overlay": {
              "type": "string"
            }
          },
          "additionalProperties": false
        },
        "canvas": {
          "type": "object",
          "properties": {
            "background": {
              "type": "string"
            },
            "stroke": {
              "type": "string"
            },
            "zen_mode": {
              "type": "boolean"
            },
            "grid_mode": {
              "type": "boolean"
            }
          },
          "additionalProperties": false
        },
        "background_image": {
          "type": "string"
        }
      },
      "additionalProperties": false
    }
  },
  "required": [
    "organization_id",
    "id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### protocol setting style (paintable parts) (request)

No prompt. Set tokens (rail), canvas (board fill/ink/zen/grid), and background_image. Colors: hex or rgb/rgba. Optional preset dark|light|high_contrast fills tokens + canvas fill/ink.

```json
{
  "name": "Night rail",
  "preset": "dark",
  "style": {
    "tokens": {
      "background": "#000000",
      "panel": "#000000",
      "border": "rgba(255,255,255,0.3)",
      "text": "#ffffff",
      "muted": "rgba(255,255,255,0.4)",
      "accent": "#ffffff",
      "overlay": "rgba(0,0,0,0.55)"
    },
    "canvas": {
      "background": "#0a0a0a",
      "stroke": "#e1e1e1",
      "zen_mode": true,
      "grid_mode": true
    },
    "background_image": "https://example.com/still.png"
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X PATCH 'https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "style": {
      "canvas": {
        "zen_mode": false
      }
    }
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "PATCH",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "style": {
      "canvas": {
        "zen_mode": false
      }
    }
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "PATCH",
    "https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "style": {
            "canvas": {
                "zen_mode": false
            }
        }
    },
)
print(response.json())
```

### delete_protocol_setting

- **MCP:** `delete_protocol_setting`
- **REST:** `DELETE /api/v3/protocol-settings/{id}`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Delete a named protocol canvas setting (not the last row, not the factory lock).

Delete a named protocol canvas setting. Cannot delete the last row or the locked factory Uncertain Systems row. REST: DELETE /api/v3/protocol-settings/{id}.

**Path parameters**

- `id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X DELETE 'https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "DELETE",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "DELETE",
    "https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### upload_protocol_setting_asset

- **MCP:** `upload_protocol_setting_asset`
- **REST:** `POST /api/v3/protocol-settings/{id}/assets`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Upload a PNG/JPEG/WebP/GIF. Accepted for compatibility. Hosted screens ignore stills; set the canvas logo on GET/PATCH /api/v3/account.

Upload one PNG/JPEG/WebP/GIF ≤4MB. Accepted for compatibility. Hosted screens ignore stills. Set the canvas logo with update_account. REST: POST /api/v3/protocol-settings/{id}/assets.

**Path parameters**

- `id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "mime_type": "image/png",
  "data": "<base64>"
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `id` (required, string)
- `data` (required, string · Base64 file bytes.)
- `mime_type` (optional, string)
- `name` (optional, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "id": {
      "type": "string"
    },
    "data": {
      "type": "string",
      "description": "Base64 file bytes."
    },
    "mime_type": {
      "type": "string"
    },
    "name": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "id",
    "data"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555/assets?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "mime_type": "image/png",
    "data": "<base64>"
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555/assets?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "mime_type": "image/png",
    "data": "<base64>"
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555/assets?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "mime_type": "image/png",
        "data": "<base64>"
    },
)
print(response.json())
```

### preview_protocol_setting

- **MCP:** `preview_protocol_setting`
- **REST:** `POST /api/v3/protocol-settings/{id}/preview`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Mint a /preview/{token} URL so a human can see this setting on the real verification interface.

Mint a human /preview/{token} URL to see this setting on the real verification interface. Return this URL to the user. REST: POST /api/v3/protocol-settings/{id}/preview.

**Path parameters**

- `id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "expires_in_hours": 24
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `id` (required, string)
- `expires_in_hours` (optional, integer, min 1, max 168 · Token lifetime. Default 24, max 168.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "id": {
      "type": "string"
    },
    "expires_in_hours": {
      "type": "integer",
      "minimum": 1,
      "maximum": 168,
      "description": "Token lifetime. Default 24, max 168."
    }
  },
  "required": [
    "organization_id",
    "id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555/preview?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "expires_in_hours": 24
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555/preview?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "expires_in_hours": 24
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/protocol-settings/55555555-5555-5555-5555-555555555555/preview?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "expires_in_hours": 24
    },
)
print(response.json())
```

### get_account

- **MCP:** `get_account`
- **REST:** `GET /api/v3/account`
- **Family:** Protocol API
- **Scope:** `org:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Read the organization canvas logo. The only organization branding that hosted screens use.

Read the organization canvas logo. REST: GET /api/v3/account.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/account?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/account?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/account?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### update_account

- **MCP:** `update_account`
- **REST:** `PATCH /api/v3/account`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Set or clear the organization canvas logo. Custom colors, palettes, themes, and loading stills are accepted and ignored.

Set or clear the organization canvas logo (the only hosted branding). Extra palette/theme/aesthetic fields are accepted and ignored. REST: PATCH /api/v3/account.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "logo": {
    "data": "<base64>",
    "mimeType": "image/png",
    "fileName": "logo.png"
  }
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `logo` (optional, object · Image payload { data, mimeType, fileName }.)
- `logo.data` (optional, string)
- `logo.mime_type` (optional, string)
- `logo.file_name` (optional, string)
- `logo_url` (optional, string | null · Pass null or empty to clear the logo.)
- `data` (optional, string · Base64 file bytes (alias of logo.data).)
- `mime_type` (optional, string)
- `palette` (optional · Accepted and ignored.)
- `theme` (optional · Accepted and ignored.)
- `aesthetics` (optional · Accepted and ignored.)
- `sidebar_style` (optional · Accepted and ignored.)
- `background_image` (optional · Accepted and ignored.)
- `loading_logo` (optional · Accepted and ignored.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "logo": {
      "type": "object",
      "description": "Image payload { data, mimeType, fileName }.",
      "properties": {
        "data": {
          "type": "string"
        },
        "mime_type": {
          "type": "string"
        },
        "file_name": {
          "type": "string"
        }
      }
    },
    "logo_url": {
      "type": [
        "string",
        "null"
      ],
      "description": "Pass null or empty to clear the logo."
    },
    "data": {
      "type": "string",
      "description": "Base64 file bytes (alias of logo.data)."
    },
    "mime_type": {
      "type": "string"
    },
    "palette": {
      "description": "Accepted and ignored."
    },
    "theme": {
      "description": "Accepted and ignored."
    },
    "aesthetics": {
      "description": "Accepted and ignored."
    },
    "sidebar_style": {
      "description": "Accepted and ignored."
    },
    "background_image": {
      "description": "Accepted and ignored."
    },
    "loading_logo": {
      "description": "Accepted and ignored."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X PATCH 'https://uncertain.systems/api/v3/account?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "logo": {
      "data": "<base64>",
      "mimeType": "image/png",
      "fileName": "logo.png"
    }
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/account?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "PATCH",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "logo": {
      "data": "<base64>",
      "mimeType": "image/png",
      "fileName": "logo.png"
    }
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "PATCH",
    "https://uncertain.systems/api/v3/account?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "logo": {
            "data": "<base64>",
            "mimeType": "image/png",
            "fileName": "logo.png"
        }
    },
)
print(response.json())
```

### list_knowledge_regions

- **MCP:** `list_knowledge_regions`
- **REST:** `GET /api/v3/knowledge-regions`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List knowledge regions in the requested organization.

List knowledge regions in the active organization. REST: GET /api/v3/knowledge-regions.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Schemas**

#### knowledge_region (response)

Region with protocols, AI-use catalog, and samples. No vectors. `model_versions` lists the region's centroid stats per Path model (default first, `is_default: true`); the other fields use the default model. See Interpreting result fields and /visualization-ideas.md.

```json
{
  "id": "22222222-2222-2222-2222-222222222222",
  "name": "Linear systems region",
  "description": "region-simulation: 1 flows · 12 samples · 0 real",
  "created_at": "2026-11-27T00:00:00.000Z",
  "subject_count": 1,
  "embedding_model_id": "flowcfg-v2.1-learned-d96",
  "model_versions": [
    {
      "model_id": "flowcfg-v2.1-learned-d96",
      "is_default": true,
      "dim": 96,
      "cosine_threshold": 0.82,
      "mean_radius": 0.21,
      "subject_count": 12
    },
    {
      "model_id": "flowcfg-v1-d96",
      "is_default": false,
      "dim": 96,
      "cosine_threshold": 0.78,
      "mean_radius": 0.25,
      "subject_count": 12
    }
  ],
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems"
    }
  ],
  "samples_per_strategy": 12,
  "simulated_count": 12,
  "cohort_count": 0,
  "analysis_count": 0,
  "real_session_count": 0,
  "samples": [
    {
      "id": "emb_…",
      "identity": "Simulated",
      "origin": "simulated",
      "point_kind": "simulated",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "source": "simulated"
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "knowledge_regions": [
    {
      "id": "22222222-2222-2222-2222-222222222222",
      "name": "Linear systems region",
      "description": "region-simulation: 1 flows · 12 samples · 0 real",
      "subject_count": 1,
      "created_at": "2026-11-27T00:00:00.000Z",
      "embedding_model_id": "flowcfg-v2.1-learned-d96",
      "model_versions": [
        {
          "model_id": "flowcfg-v2.1-learned-d96",
          "is_default": true,
          "dim": 96,
          "cosine_threshold": 0.82,
          "mean_radius": 0.21,
          "subject_count": 12
        },
        {
          "model_id": "flowcfg-v1-d96",
          "is_default": false,
          "dim": 96,
          "cosine_threshold": 0.78,
          "mean_radius": 0.25,
          "subject_count": 12
        }
      ]
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/knowledge-regions?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/knowledge-regions?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### get_knowledge_region_options

- **MCP:** `get_knowledge_region_options`
- **REST:** `GET /api/v3/knowledge-regions/options`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Wizard options for creating a knowledge region: protocols, AI-use catalog, and sample bounds.

Wizard options for knowledge-region create: protocols, AI-use catalog, sample bounds. REST: GET /api/v3/knowledge-regions/options.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Schemas**

#### knowledge_region_options (response)

Wizard options: protocols, AI-use catalog, sample bounds.

```json
{
  "wizard_steps": [
    "name",
    "protocols",
    "ai-use",
    "run"
  ],
  "default_samples_per_strategy": 12,
  "min_samples_per_strategy": 3,
  "max_samples_per_strategy": 48,
  "ai_use_catalog": [],
  "default_checked": [],
  "default_samples_per_ai_use": 6,
  "min_samples_per_ai_use": 3,
  "max_samples_per_ai_use": 12,
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems",
      "challenge": "Solve Ax = b",
      "question_count": 1,
      "real_session_count": 0
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "wizard_steps": [
    "name",
    "protocols",
    "ai-use",
    "run"
  ],
  "default_samples_per_strategy": 12,
  "min_samples_per_strategy": 3,
  "max_samples_per_strategy": 48,
  "ai_use_catalog": [],
  "default_checked": [],
  "default_samples_per_ai_use": 6,
  "min_samples_per_ai_use": 3,
  "max_samples_per_ai_use": 12,
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems",
      "challenge": "Solve Ax = b",
      "question_count": 1,
      "real_session_count": 0
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/knowledge-regions/options?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions/options?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/knowledge-regions/options?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### create_knowledge_region

- **MCP:** `create_knowledge_region`
- **REST:** `POST /api/v3/knowledge-regions`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 202

Create a knowledge region. Send protocol_ids. Uncertain Systems prepares simulated data. Optional AI-use catalog.

Create a knowledge region. Send name and protocol_ids. Uncertain Systems prepares simulated data. Do not send strategy_ids or custom_strategies (400). REST: POST /api/v3/knowledge-regions.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems region",
  "protocol_ids": [
    "11111111-1111-1111-1111-111111111111"
  ],
  "samples_per_strategy": 12
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `name` (required, string · Knowledge region name.)
- `protocol_ids` (optional, array · Protocol ids from get_knowledge_region_options. Alias protocolIds.)
- `samples_per_strategy` (optional, integer · Samples per exploration strategy (3–48, default 12). Alias samplesPerStrategy.)
- `include_human_data` (optional, boolean · Overlay real protocol sessions on the simulated region. Alias includeHumanData.)
- `ai_use_catalog_ids` (optional, array · AI-use catalog ids from get_knowledge_region_options. Alias aiUseCatalogIds.)
- `samples_per_ai_use` (optional, integer · Samples per AI-use model (3–12, default 6). Alias samplesPerAiUse.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "name": {
      "type": "string",
      "description": "Knowledge region name."
    },
    "protocol_ids": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Protocol ids from get_knowledge_region_options. Alias protocolIds."
    },
    "samples_per_strategy": {
      "type": "integer",
      "description": "Samples per exploration strategy (3–48, default 12). Alias samplesPerStrategy."
    },
    "include_human_data": {
      "type": "boolean",
      "description": "Overlay real protocol sessions on the simulated region. Alias includeHumanData."
    },
    "ai_use_catalog_ids": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "AI-use catalog ids from get_knowledge_region_options. Alias aiUseCatalogIds."
    },
    "samples_per_ai_use": {
      "type": "integer",
      "description": "Samples per AI-use model (3–12, default 6). Alias samplesPerAiUse."
    }
  },
  "required": [
    "organization_id",
    "name"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### custom_strategies (request)

Removed. Sending strategy_ids, strategyIds, custom_strategies, or customStrategies on create_knowledge_region or simulate_knowledge_region returns HTTP 400 validation_error. Uncertain Systems prepares simulated data.

```json
{
  "error": {
    "code": "validation_error",
    "message": "Do not send strategy_ids, strategyIds, custom_strategies, or customStrategies. Uncertain Systems prepares simulated data."
  }
}
```

#### create_knowledge_region (request)

Create body. Send name and protocol_ids. Uncertain Systems prepares simulated data. Do not send strategy_ids or custom_strategies.

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems region",
  "protocol_ids": [
    "11111111-1111-1111-1111-111111111111"
  ],
  "samples_per_strategy": 12,
  "include_human_data": false,
  "ai_use_catalog_ids": [],
  "samples_per_ai_use": 6
}
```

#### simulation_job (response)

202 body from create_knowledge_region / simulate_knowledge_region. One job to poll via get_knowledge_region_job. See Interpreting result fields.

```json
{
  "type": "job",
  "job_id": "33333333-3333-3333-3333-333333333333",
  "family": "exploration",
  "status": "queued",
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "follow_up_job_id": null,
  "progress": [],
  "cost_usd": 0,
  "error": null,
  "plan_cursor": 0,
  "plan_length": 24
}
```

**Response** (HTTP 202)

```json
{
  "type": "job",
  "job_id": "33333333-3333-3333-3333-333333333333",
  "family": "exploration",
  "status": "queued",
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "follow_up_job_id": null,
  "progress": [],
  "cost_usd": 0,
  "error": null,
  "plan_cursor": 0,
  "plan_length": 24
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `validation_error` · HTTP 400 · Write bodies that fail authoring or wizard validation.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/knowledge-regions?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems region",
    "protocol_ids": [
      "11111111-1111-1111-1111-111111111111"
    ],
    "samples_per_strategy": 12
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems region",
    "protocol_ids": [
      "11111111-1111-1111-1111-111111111111"
    ],
    "samples_per_strategy": 12
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/knowledge-regions?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "name": "Linear systems region",
        "protocol_ids": [
            "11111111-1111-1111-1111-111111111111"
        ],
        "samples_per_strategy": 12
    },
)
print(response.json())
```

### get_knowledge_region

- **MCP:** `get_knowledge_region`
- **REST:** `GET /api/v3/knowledge-regions/{knowledge_region_id}`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Read one knowledge region: protocols, AI-use catalog, and samples (no vectors, no clusters).

Read one knowledge region with protocols, AI-use catalog, and samples (no vectors, no clusters). REST: GET /api/v3/knowledge-regions/{knowledge_region_id}.

**Path parameters**

- `knowledge_region_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `knowledge_region_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "knowledge_region_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "knowledge_region_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### knowledge_region (response)

Region with protocols, AI-use catalog, and samples. No vectors. `model_versions` lists the region's centroid stats per Path model (default first, `is_default: true`); the other fields use the default model. See Interpreting result fields and /visualization-ideas.md.

```json
{
  "id": "22222222-2222-2222-2222-222222222222",
  "name": "Linear systems region",
  "description": "region-simulation: 1 flows · 12 samples · 0 real",
  "created_at": "2026-11-27T00:00:00.000Z",
  "subject_count": 1,
  "embedding_model_id": "flowcfg-v2.1-learned-d96",
  "model_versions": [
    {
      "model_id": "flowcfg-v2.1-learned-d96",
      "is_default": true,
      "dim": 96,
      "cosine_threshold": 0.82,
      "mean_radius": 0.21,
      "subject_count": 12
    },
    {
      "model_id": "flowcfg-v1-d96",
      "is_default": false,
      "dim": 96,
      "cosine_threshold": 0.78,
      "mean_radius": 0.25,
      "subject_count": 12
    }
  ],
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems"
    }
  ],
  "samples_per_strategy": 12,
  "simulated_count": 12,
  "cohort_count": 0,
  "analysis_count": 0,
  "real_session_count": 0,
  "samples": [
    {
      "id": "emb_…",
      "identity": "Simulated",
      "origin": "simulated",
      "point_kind": "simulated",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "source": "simulated"
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "id": "22222222-2222-2222-2222-222222222222",
  "name": "Linear systems region",
  "description": "region-simulation: 1 flows · 12 samples · 0 real",
  "created_at": "2026-11-27T00:00:00.000Z",
  "subject_count": 1,
  "embedding_model_id": "flowcfg-v2.1-learned-d96",
  "model_versions": [
    {
      "model_id": "flowcfg-v2.1-learned-d96",
      "is_default": true,
      "dim": 96,
      "cosine_threshold": 0.82,
      "mean_radius": 0.21,
      "subject_count": 12
    },
    {
      "model_id": "flowcfg-v1-d96",
      "is_default": false,
      "dim": 96,
      "cosine_threshold": 0.78,
      "mean_radius": 0.25,
      "subject_count": 12
    }
  ],
  "protocols": [
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "name": "Linear systems"
    }
  ],
  "samples_per_strategy": 12,
  "simulated_count": 12,
  "cohort_count": 0,
  "analysis_count": 0,
  "real_session_count": 0,
  "samples": [
    {
      "id": "emb_…",
      "identity": "Simulated",
      "origin": "simulated",
      "point_kind": "simulated",
      "flow_id": "11111111-1111-1111-1111-111111111111",
      "run_id": "44444444-4444-4444-4444-444444444444",
      "source": "simulated"
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### update_knowledge_region

- **MCP:** `update_knowledge_region`
- **REST:** `PATCH /api/v3/knowledge-regions/{knowledge_region_id}`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Rename a knowledge region.

Rename a knowledge region. REST: PATCH /api/v3/knowledge-regions/{knowledge_region_id}.

**Path parameters**

- `knowledge_region_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems region (revised)"
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `knowledge_region_id` (required, string)
- `name` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "knowledge_region_id": {
      "type": "string"
    },
    "name": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "knowledge_region_id",
    "name"
  ],
  "additionalProperties": false
}
```

**Response** (HTTP 200)

```json
{
  "id": "22222222-2222-2222-2222-222222222222",
  "name": "Linear systems region",
  "description": "region-simulation: 1 flows · 12 samples · 0 real",
  "subject_count": 1,
  "created_at": "2026-11-27T00:00:00.000Z",
  "embedding_model_id": "flowcfg-v2.1-learned-d96",
  "model_versions": [
    {
      "model_id": "flowcfg-v2.1-learned-d96",
      "is_default": true,
      "dim": 96,
      "cosine_threshold": 0.82,
      "mean_radius": 0.21,
      "subject_count": 12
    },
    {
      "model_id": "flowcfg-v1-d96",
      "is_default": false,
      "dim": 96,
      "cosine_threshold": 0.78,
      "mean_radius": 0.25,
      "subject_count": 12
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.
- `validation_error` · HTTP 400 · Write bodies that fail authoring or wizard validation.

**Examples**

#### curl

```bash
curl -sS -X PATCH 'https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems region (revised)"
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "PATCH",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "name": "Linear systems region (revised)"
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "PATCH",
    "https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "name": "Linear systems region (revised)"
    },
)
print(response.json())
```

### delete_knowledge_region

- **MCP:** `delete_knowledge_region`
- **REST:** `DELETE /api/v3/knowledge-regions/{knowledge_region_id}`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Delete a knowledge region and its simulation children.

Delete a knowledge region and its simulation children. REST: DELETE /api/v3/knowledge-regions/{knowledge_region_id}.

**Path parameters**

- `knowledge_region_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `knowledge_region_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "knowledge_region_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "knowledge_region_id"
  ],
  "additionalProperties": false
}
```

**Response** (HTTP 200)

```json
{
  "id": "22222222-2222-2222-2222-222222222222",
  "deleted_ids": [
    "22222222-2222-2222-2222-222222222222"
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X DELETE 'https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "DELETE",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "DELETE",
    "https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### simulate_knowledge_region

- **MCP:** `simulate_knowledge_region`
- **REST:** `POST /api/v3/knowledge-regions/{knowledge_region_id}/simulation`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 202

Add Uncertain Systems simulated samples or AI-use samples to an existing knowledge region.

Add Uncertain Systems simulated samples or AI-use samples to an existing knowledge region. Do not send strategy_ids or custom_strategies (400). REST: POST /api/v3/knowledge-regions/{knowledge_region_id}/simulation.

**Path parameters**

- `knowledge_region_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body**

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "samples_per_strategy": 12
}
```

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `knowledge_region_id` (required, string)
- `protocol_ids` (optional, array · Protocol ids from get_knowledge_region_options. Alias protocolIds.)
- `samples_per_strategy` (optional, integer · Samples per exploration strategy (3–48, default 12). Alias samplesPerStrategy.)
- `include_human_data` (optional, boolean · Overlay real protocol sessions on the simulated region. Alias includeHumanData.)
- `ai_use_catalog_ids` (optional, array · AI-use catalog ids from get_knowledge_region_options. Alias aiUseCatalogIds.)
- `samples_per_ai_use` (optional, integer · Samples per AI-use model (3–12, default 6). Alias samplesPerAiUse.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "knowledge_region_id": {
      "type": "string"
    },
    "protocol_ids": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Protocol ids from get_knowledge_region_options. Alias protocolIds."
    },
    "samples_per_strategy": {
      "type": "integer",
      "description": "Samples per exploration strategy (3–48, default 12). Alias samplesPerStrategy."
    },
    "include_human_data": {
      "type": "boolean",
      "description": "Overlay real protocol sessions on the simulated region. Alias includeHumanData."
    },
    "ai_use_catalog_ids": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "AI-use catalog ids from get_knowledge_region_options. Alias aiUseCatalogIds."
    },
    "samples_per_ai_use": {
      "type": "integer",
      "description": "Samples per AI-use model (3–12, default 6). Alias samplesPerAiUse."
    }
  },
  "required": [
    "organization_id",
    "knowledge_region_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### custom_strategies (request)

Removed. Sending strategy_ids, strategyIds, custom_strategies, or customStrategies on create_knowledge_region or simulate_knowledge_region returns HTTP 400 validation_error. Uncertain Systems prepares simulated data.

```json
{
  "error": {
    "code": "validation_error",
    "message": "Do not send strategy_ids, strategyIds, custom_strategies, or customStrategies. Uncertain Systems prepares simulated data."
  }
}
```

#### create_knowledge_region (request)

Create body. Send name and protocol_ids. Uncertain Systems prepares simulated data. Do not send strategy_ids or custom_strategies.

```json
{
  "organization_id": "00000000-0000-0000-0000-000000000000",
  "name": "Linear systems region",
  "protocol_ids": [
    "11111111-1111-1111-1111-111111111111"
  ],
  "samples_per_strategy": 12,
  "include_human_data": false,
  "ai_use_catalog_ids": [],
  "samples_per_ai_use": 6
}
```

#### simulation_job (response)

202 body from create_knowledge_region / simulate_knowledge_region. One job to poll via get_knowledge_region_job. See Interpreting result fields.

```json
{
  "type": "job",
  "job_id": "33333333-3333-3333-3333-333333333333",
  "family": "exploration",
  "status": "queued",
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "follow_up_job_id": null,
  "progress": [],
  "cost_usd": 0,
  "error": null,
  "plan_cursor": 0,
  "plan_length": 24
}
```

**Response** (HTTP 202)

```json
{
  "type": "job",
  "job_id": "33333333-3333-3333-3333-333333333333",
  "family": "exploration",
  "status": "queued",
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "follow_up_job_id": null,
  "progress": [],
  "cost_usd": 0,
  "error": null,
  "plan_cursor": 0,
  "plan_length": 24
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.
- `validation_error` · HTTP 400 · Write bodies that fail authoring or wizard validation.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222/simulation?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json' \
  -d '{
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "samples_per_strategy": 12
  }'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222/simulation?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    "organization_id": "00000000-0000-0000-0000-000000000000",
    "samples_per_strategy": 12
  }),
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/knowledge-regions/22222222-2222-2222-2222-222222222222/simulation?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
    json={
        "organization_id": "00000000-0000-0000-0000-000000000000",
        "samples_per_strategy": 12
    },
)
print(response.json())
```

### get_knowledge_region_job

- **MCP:** `get_knowledge_region_job`
- **REST:** `GET /api/v3/knowledge-regions/jobs/{job_id}`
- **Family:** Knowledge Regions API
- **Scope:** `knowledge-regions:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Read a knowledge-region simulation job.

Read a knowledge-region simulation job. REST: GET /api/v3/knowledge-regions/jobs/{job_id}.

**Path parameters**

- `job_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `job_id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "job_id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "job_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### simulation_job (response)

202 body from create_knowledge_region / simulate_knowledge_region. One job to poll via get_knowledge_region_job. See Interpreting result fields.

```json
{
  "type": "job",
  "job_id": "33333333-3333-3333-3333-333333333333",
  "family": "exploration",
  "status": "queued",
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "follow_up_job_id": null,
  "progress": [],
  "cost_usd": 0,
  "error": null,
  "plan_cursor": 0,
  "plan_length": 24
}
```

**Response** (HTTP 200)

```json
{
  "type": "job",
  "job_id": "33333333-3333-3333-3333-333333333333",
  "family": "exploration",
  "status": "queued",
  "knowledge_region_id": "22222222-2222-2222-2222-222222222222",
  "follow_up_job_id": null,
  "progress": [],
  "cost_usd": 0,
  "error": null,
  "plan_cursor": 0,
  "plan_length": 24
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.
- `not_found` · HTTP 404 · Unknown protocol_id, knowledge_region_id, job_id, run_id, or candidate_id.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/knowledge-regions/jobs/33333333-3333-3333-3333-333333333333?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/knowledge-regions/jobs/33333333-3333-3333-3333-333333333333?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/knowledge-regions/jobs/33333333-3333-3333-3333-333333333333?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### list_activity_commands

- **MCP:** `list_activity_commands`
- **REST:** `GET /api/v3/protocols/{protocol_id}/commands`
- **Family:** Protocol API
- **Scope:** `activities:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List command invocations for one activity, one page at a time.

List command invocations for one activity. REST: GET /api/v3/protocols/{protocol_id}/commands.

**Path parameters**

- `protocol_id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `protocol_id` (required, string)
- `limit` (optional, number)
- `cursor` (optional, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "protocol_id": {
      "type": "string"
    },
    "limit": {
      "type": "number"
    },
    "cursor": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "protocol_id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/commands?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/commands?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/protocols/11111111-1111-1111-1111-111111111111/commands?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### create_launch

- **MCP:** `create_launch`
- **REST:** `POST /api/v3/launches`
- **Family:** Protocol API
- **Scope:** `launches:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 201

Mint a one-time signed launch URL for an author, user, or reviewer.

Mint a one-time signed launch URL. REST: POST /api/v3/launches.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body:** none besides `organization_id` when sent in the body.

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `role` (required, string, one of author, user, reviewer)
- `external_user_id` (required, string)
- `external_context_id` (required, string)
- `display_name` (optional, string)
- `activity_id` (optional, string)
- `protocol_id` (optional, string)
- `return_url` (optional, string)
- `return_label` (optional, string)
- `webhook_url` (optional, string)
- `expires_in` (optional, number)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "role": {
      "type": "string",
      "enum": [
        "author",
        "user",
        "reviewer"
      ]
    },
    "external_user_id": {
      "type": "string"
    },
    "external_context_id": {
      "type": "string"
    },
    "display_name": {
      "type": "string"
    },
    "activity_id": {
      "type": "string"
    },
    "protocol_id": {
      "type": "string"
    },
    "return_url": {
      "type": "string"
    },
    "return_label": {
      "type": "string"
    },
    "webhook_url": {
      "type": "string"
    },
    "expires_in": {
      "type": "number"
    }
  },
  "required": [
    "organization_id",
    "role",
    "external_user_id",
    "external_context_id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/launches?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/launches?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/launches?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### get_launch_result

- **MCP:** `get_launch_result`
- **REST:** `GET /api/v3/launches/results`
- **Family:** Protocol API
- **Scope:** `launches:read`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Read completions for an activity and external user. result is the latest; runs lists every completion.

Read completions for one person on one activity. result is the latest; runs lists every completion. REST: GET /api/v3/launches/results.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)
- `activity_id`
- `external_user_id`
- `version`

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `activity_id` (required, string)
- `protocol_id` (optional, string · Alias of activity_id.)
- `flow_id` (optional, string · Alias of activity_id.)
- `external_user_id` (required, string)
- `version` (optional, string · Optional. Omit to return every run (default). `latest` keeps only the latest published version. A number keeps that version.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "activity_id": {
      "type": "string"
    },
    "protocol_id": {
      "type": "string",
      "description": "Alias of activity_id."
    },
    "flow_id": {
      "type": "string",
      "description": "Alias of activity_id."
    },
    "external_user_id": {
      "type": "string"
    },
    "version": {
      "type": "string",
      "description": "Optional. Omit to return every run (default). `latest` keeps only the latest published version. A number keeps that version."
    }
  },
  "required": [
    "organization_id",
    "activity_id",
    "external_user_id"
  ],
  "additionalProperties": false
}
```

**Schemas**

#### launch_result (response)

Completions for one person on one activity. result is the latest; runs lists every completion, newest first.

```json
{
  "result": {
    "activity_id": "11111111-1111-1111-1111-111111111111",
    "public_token": "pub_…",
    "external_user_id": "cand_9",
    "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
    "path_alignment": 82.5,
    "feedback_text": "On track. This work sits on the group's typical path.",
    "created_at": "2026-12-14T18:22:01.000Z",
    "activity_revision": 1,
    "problem_version": 1
  },
  "runs": [
    {
      "run_id": "44444444-4444-4444-4444-444444444444",
      "embedding_id": "emb_…",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "public_token": "pub_…",
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "origin": "human",
      "path_alignment": 82.5,
      "created_at": "2026-12-14T18:22:01.000Z",
      "activity_revision": 1,
      "problem_version": 1
    }
  ]
}
```

**Response** (HTTP 200)

```json
{
  "result": {
    "activity_id": "11111111-1111-1111-1111-111111111111",
    "public_token": "pub_…",
    "external_user_id": "cand_9",
    "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
    "path_alignment": 82.5,
    "feedback_text": "On track. This work sits on the group's typical path.",
    "created_at": "2026-12-14T18:22:01.000Z",
    "activity_revision": 1,
    "problem_version": 1
  },
  "runs": [
    {
      "run_id": "44444444-4444-4444-4444-444444444444",
      "embedding_id": "emb_…",
      "activity_id": "11111111-1111-1111-1111-111111111111",
      "public_token": "pub_…",
      "external_user_id": "cand_9",
      "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
      "origin": "human",
      "path_alignment": 82.5,
      "created_at": "2026-12-14T18:22:01.000Z",
      "activity_revision": 1,
      "problem_version": 1
    }
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/launches/results?organization_id=00000000-0000-0000-0000-000000000000&activity_id=11111111-1111-1111-1111-111111111111&external_user_id=cand_9&version=latest' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/launches/results?organization_id=00000000-0000-0000-0000-000000000000&activity_id=11111111-1111-1111-1111-111111111111&external_user_id=cand_9&version=latest", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/launches/results?organization_id=00000000-0000-0000-0000-000000000000&activity_id=11111111-1111-1111-1111-111111111111&external_user_id=cand_9&version=latest",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### delete_person

- **MCP:** `delete_person`
- **REST:** `DELETE /api/v3/people`
- **Family:** Protocol API
- **Scope:** `launches:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Permanently delete one person's Uncertain Systems app data in this organization, across every activity, keyed by external_user_id.

Permanently delete one person's Uncertain Systems app data in this organization (sessions, traces, completions, launch records). App database only. REST: DELETE /api/v3/people.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)
- `external_user_id`

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `external_user_id` (required, string · Stable id in your system. Same value used on signed launches.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "external_user_id": {
      "type": "string",
      "description": "Stable id in your system. Same value used on signed launches."
    }
  },
  "required": [
    "organization_id",
    "external_user_id"
  ],
  "additionalProperties": false
}
```

**Response** (HTTP 200)

```json
{
  "deleted": true,
  "external_user_id": "cand_9",
  "identity": "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9",
  "identities": [
    "lti:https://signed.uncertain.systems/00000000-0000-0000-0000-000000000000:cand_9"
  ],
  "counts": {
    "sessions": 1,
    "proof_of_work": 4,
    "session_embeddings": 1,
    "signed_launch_tokens": 2,
    "outbound_webhook_events": 1,
    "lti_launches": 0
  }
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X DELETE 'https://uncertain.systems/api/v3/people?organization_id=00000000-0000-0000-0000-000000000000&external_user_id=cand_9' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/people?organization_id=00000000-0000-0000-0000-000000000000&external_user_id=cand_9", {
  method: "DELETE",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "DELETE",
    "https://uncertain.systems/api/v3/people?organization_id=00000000-0000-0000-0000-000000000000&external_user_id=cand_9",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### list_api_keys

- **MCP:** `list_api_keys`
- **REST:** `GET /api/v3/pow/keys`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

List organization API keys. The secret is not returned again.

List organization API keys. REST: GET /api/v3/pow/keys.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X GET 'https://uncertain.systems/api/v3/pow/keys?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/pow/keys?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "GET",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "GET",
    "https://uncertain.systems/api/v3/pow/keys?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### create_api_key

- **MCP:** `create_api_key`
- **REST:** `POST /api/v3/pow/keys`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 201

Create an organization API key. The secret is returned once.

Create an organization API key. REST: POST /api/v3/pow/keys.

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body:** none besides `organization_id` when sent in the body.

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `label` (optional, string)
- `scopes` (optional, array)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "label": {
      "type": "string"
    },
    "scopes": {
      "type": "array",
      "items": {
        "type": "string"
      }
    }
  },
  "additionalProperties": false,
  "required": [
    "organization_id"
  ]
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X POST 'https://uncertain.systems/api/v3/pow/keys?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/pow/keys?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "POST",
    "https://uncertain.systems/api/v3/pow/keys?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### revoke_api_key

- **MCP:** `revoke_api_key`
- **REST:** `DELETE /api/v3/pow/keys/{id}`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Revoke an organization API key.

Revoke an organization API key. REST: DELETE /api/v3/pow/keys/{id}.

**Path parameters**

- `id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `id` (required, string)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "id": {
      "type": "string"
    }
  },
  "required": [
    "organization_id",
    "id"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X DELETE 'https://uncertain.systems/api/v3/pow/keys/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/pow/keys/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "DELETE",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "DELETE",
    "https://uncertain.systems/api/v3/pow/keys/55555555-5555-5555-5555-555555555555?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```

### update_api_key_scopes

- **MCP:** `update_api_key_scopes`
- **REST:** `PATCH /api/v3/pow/keys/{id}/scopes`
- **Family:** Protocol API
- **Scope:** `org:write`
- **Auth:** `Authorization: Bearer <api_key>`
- **Success:** HTTP 200

Replace the scopes on an organization API key.

Replace scopes on an organization API key. REST: PATCH /api/v3/pow/keys/{id}/scopes.

**Path parameters**

- `id` (string, required)

**Query**

- `organization_id` (required; also JSON body or `X-Organization-Id`)

**JSON body:** none besides `organization_id` when sent in the body.

**MCP / REST arguments**

- `organization_id` (required, string · Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId.)
- `id` (required, string)
- `scopes` (required, array)

**Input JSON Schema**

```json
{
  "type": "object",
  "properties": {
    "organization_id": {
      "type": "string",
      "description": "Organization to target. Required. Users belong to multiple orgs. REST also accepts query organization_id or header X-Organization-Id. Alias organizationId."
    },
    "id": {
      "type": "string"
    },
    "scopes": {
      "type": "array",
      "items": {
        "type": "string"
      }
    }
  },
  "required": [
    "organization_id",
    "id",
    "scopes"
  ],
  "additionalProperties": false
}
```

**Errors**

- `unauthorized` · HTTP 401 · Bearer key missing or invalid.
- `key_revoked` · HTTP 401 · Key is inactive.
- `key_expired` · HTTP 401 · Key past expires_at.
- `forbidden` · HTTP 403 · Caller is not a member of the requested organization.
- `organization_id_required` · HTTP 400 · Pass organization_id in JSON, query, or X-Organization-Id.
- `rate_limit_exceeded` · HTTP 429 · 120 requests per minute per key.

**Examples**

#### curl

```bash
curl -sS -X PATCH 'https://uncertain.systems/api/v3/pow/keys/55555555-5555-5555-5555-555555555555/scopes?organization_id=00000000-0000-0000-0000-000000000000' \
  -H 'Authorization: Bearer sk_…' \
  -H 'Content-Type: application/json'
```

#### JavaScript

```javascript
const response = await fetch("https://uncertain.systems/api/v3/pow/keys/55555555-5555-5555-5555-555555555555/scopes?organization_id=00000000-0000-0000-0000-000000000000", {
  method: "PATCH",
  headers: {
    Authorization: "Bearer sk_…",
    "Content-Type": "application/json",
  },
});
const data = await response.json();
```

#### Python

```python
import requests

response = requests.request(
    "PATCH",
    "https://uncertain.systems/api/v3/pow/keys/55555555-5555-5555-5555-555555555555/scopes?organization_id=00000000-0000-0000-0000-000000000000",
    headers={
        "Authorization": "Bearer sk_…",
        "Content-Type": "application/json",
    },
)
print(response.json())
```
