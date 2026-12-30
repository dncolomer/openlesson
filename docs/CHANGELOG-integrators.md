# Integrator changelog

Product name: **Uncertain Systems**.

## Catalog versions on the public API

Create and update (`POST`/`PATCH /api/v3/protocols`, MCP `create_protocol` / `update_protocol`) publish through the same host path as the editor: PUT draft, then POST publish, then bump `content_revision`. Send `draft_only: true` to save a catalog draft without publishing and without changing live published content or `content_revision`. `correction: true` is forwarded on create, update, editor republish, and prepare-problem. Tag changes on republish reach the published version.

Responses include fresh `embeddings_problem_version` and `tags`. An unpublished activity returns `embeddings_problem_version: null` (never `0`).

Results (`GET /api/v3/launches/results`, `GET /api/v3/protocols/{id}/people/{external_user_id}`, MCP `get_launch_result` / `get_protocol_person`) include `problem_version` and `activity_revision` on `result` and each run. Query `version` is optional: omit it to return every run (same as today, plus the version field). `version=latest` keeps the latest published version. A number keeps that version.

New reads:

- `GET /api/v3/catalog/tags` (MCP `list_catalog_tags`): tags this organization can see (own plus public).
- `GET /api/v3/protocols/{protocol_id}/versions` (alias `/api/v3/activities/{activity_id}/versions`, MCP `list_protocol_versions`): published versions (`version`, `published_at`, `content_hash`, `title`).

Catalog search with `tags` or `q` that matches nothing returns an empty list. It does not fall back to the unfiltered catalog.

Learner launches (signed `user`, public identity claim, LTI student) on an activity with a catalog problem id and no published version are refused with HTTP 409. Authors can still preview a draft.

After a signed author publish, the summary page stays. **Back** opens `return_url` with `activity_id` and `version` query parameters so you can store the result without the webhook.

## Author edit (activity_id)

`POST /api/v3/launches` with `role: author` and `activity_id` now seeds the hosted editor from that activity (title, what users solve, instructions, time, tools, starting board, reference status). `GET /api/editor/{draft}` is no longer blank. Saving updates the same activity id. A missing activity in the organization is HTTP 404 on consume.

Hosted Thank You and the group/class overview show **Edit activity** for authors and instructors. Reviewers do not get that control.

Authors may edit text and board after people have run the activity. Each author save increments `content_revision`. Each run stores `activity_revision`. Pull `GET /api/v3/launches/results` (and activity people/run payloads) include `activity_revision` so older completions stay interpretable.

## Partner return (Back)

`POST /api/v3/launches` already accepted `return_url`. Optional `return_label` sets the hosted **Back** control (`Back to {label}`, or **Back** if omitted). The launch cookie keeps both values while the person moves between editor, canvas, and overview. Leaving through **Back** does not complete the activity and does not send `activity.completed`. `return_url` remains http(s) only. If the organization has `organization_frame_ancestors` rows, the URL origin must match one of them.

LTI launches that include `launch_presentation.return_url` (or custom `return_url` / `return_label`) show the same control.

## v4.0.0 readings (no database migration)

Live encode on `flowcfg-v3-skill-d96` and `flowcfg-v3-aiuse-d96` returns v4.0.0 fields. Session jobs still request those model ids. `host_response` stays JSONB.

New product fields on `get_protocol_class_readings` and `get_protocol_person` (existing fields stay):

- `reference_proximity` (`cosine_similarity` from stored distance JSON)
- `mental_model_maturity` (`value`, `value_band`, definitions). Display uses `value_band`, never `band`.
- `ai_use` object axes (`content`, `agency`, `critique`)
- `skills_model` (`status`, `session_count`, `min_sessions`, `taxonomies`). Unlocked at 3 or more sessions.

Host: `POST /v1/skills` (`flowcfg-v4-skills`). `skills_input` is array-shaped in canonical taxonomy order (`solo` 5, `bloom` 6, `dok` 4, `dreyfus` 5). Legacy label maps are converted to those arrays before the call.

## Protocol field `reference_trace`

Public POST and PATCH `/api/v3/protocols` and POST `/api/v3/protocols/{id}/prepare-problem` document the optional canvas Path as `reference_trace`. `professor_trace`, `professorTrace`, `referenceTrace`, and `raw` remain accepted aliases. Stored `reference_source: "professor"` is unchanged.

Engine: **v3 proof-of-work embeddings**. Production Path default remains `flowcfg-v2.1-learned-d96` until a later switch.

## Activity reads and completion webhook (17 Dec 2026)

`activity.completed` is a completion signal only. It no longer includes `path_alignment`, `feedback_text`, or other result content. Pull results from the API.

- `GET /api/v3/launches/results` still returns `result` (latest) and now returns `runs` (every completion for that `activity_id` + `external_user_id`).
- `GET /api/v3/protocols/{protocol_id}/readings` (alias `/api/v3/activities/{activity_id}/readings`): class readings plus per-person stored readings.
- `GET /api/v3/protocols/{protocol_id}/people` (alias `/api/v3/activities/{activity_id}/people`): `external_user_id` values with completions on that activity.
- `GET /api/v3/protocols/{protocol_id}/people/{external_user_id}` (alias `/api/v3/activities/{activity_id}/people/{external_user_id}`): every run for that person, with stored Reference Proximity, Mental Model Maturity, AI use, and Skills Model.
- `GET /api/v3/protocols/{protocol_id}/simulation` (alias `/api/v3/activities/{activity_id}/simulation`): simulated samples stored on that activity, with the same reading fields. Creating simulated walks still uses knowledge-region jobs.
- Hosted group and person pages: LTI `/lti/results/{token}` and `/lti/results/{token}/people/{external_user_id}`; signed reviewer `/results/{token}` and `/results/{token}/people/{external_user_id}`. Hosted reads use stored flow embeddings and stored readings, not a knowledge region. Group pages show visual distributions for Skills, AI use, and reference distance. Person pages show each run as a visual track, not only text.
- Prospect demo hub: `/demo`. Two launches: canvas with PI-201 (`/demo/work`) and visual class results (`/demo/results`). Moodle walkthrough stays at `/demo/moodle`. `/demo/canvas` and leftover `/demo/region/*` redirect to `/demo`. Labelled simulated data, no launch cookie, no production read or write.

## Reference embeddings

Call the stored vectors **reference embeddings**, not reference solutions.

Embeddings host (separate Bearer REST; not MCP):

- `POST` / `GET` `/v1/problems/{id}/reference-embeddings` (alias `/references`)
- `GET` `/v1/problems/{id}/uncertainty-tree` (view; the service generates if missing)
- `POST` `/v1/problems/{id}/distance` response sections `reference_embeddings` and `uncertainty_tree`
- `POST` `/v1/signals/tree-mismatch` remains supported
- `POST` `/v1/uncertainty-models` and `GET` `/v1/uncertainty-models/{id}` remain supported

See `docs/EMBEDDINGS_API.md` and `/skill.md`.

## Four readings

Product readings from v3 proof-of-work embeddings, with v4.0.0 fields:

1. **Reference Proximity**. Cosine proximity to the reference path, plus Uncertainty reduction (`unsys.distance`, `excess`, `steps`)
2. **Mental Model Maturity**. `[0, 1]` plus `value_band` (Uncertain / Partial / Connected / Coherent)
3. **AI use**
4. **Skills Model**. SOLO, Bloom, DOK, Dreyfus at 3 or more sessions

Field names stay `unsys`, `path`, and `pairwise` on leftover payloads. Ignore leftover keys on the same JSON.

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
