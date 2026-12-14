# Core data model: Protocols, sessions, proof of work

This is the reconstruction contract for database, backend, and UI adapters.
The live product is **Embeddable Knowledge Verification Protocols**. Storage is
one protocol table (`verify_flows`, presented as Protocols), one session table
(`kind = verify`), one proof-of-work table, verification embeddings
(family `verify-flowcfg-v1-d96`; Path models `flowcfg-v2.1-learned-d96` by default and
`flowcfg-v1-d96` kept alongside), Knowledge Regions with no type,
and a raw corpus that can be backed up and re-embedded.

Ontology: [`docs/CONCEPTS.md`](./CONCEPTS.md).  
Schema: `supabase/migrations/20261128120000_baseline.sql` (clean start) and
`supabase/upgrade/*.sql` (existing staging/prod).

## Why this exists

The product has two owner containers:

1. A **Protocol** (stored in `verify_flows`). These are not workspaces. The
   former Topic/Problem field is **The Protocol Challenge**.
2. **Knowledge Regions** (`knowledge_regions`) over Path embeddings of protocol
   runs. They have no type.

A **session** is one person, one protocol run (`sessions`, `kind = verify`).

The moat is the **raw corpus**:

- every proof-of-work row (action, tool name, metadata, timestamps)
- the xAI File bytes those rows point at (transcripts, screens, video, EEG, JSON)
- the hidden-state tree used for that run (`field_model`)
- the typed session result (Distance on Verify)
- embeddings as **derived** artifacts, versioned per family, rebuildable

Embeddings can be thrown away and rebuilt. Proof of work and xAI files cannot.

## Key decisions

1. **No workspaces.** `workspaces` and `blocks` are dropped. Protocols are
   owner- and org-scoped with public tokens. `owner_user_id` is required.
2. **One `sessions` table** with `kind` constrained to `verify`. Guest TAP/ILE
   tables were dual-written, then dropped. Calibrate and Solve are not live
   writers.
3. **Proof of work always belongs to a session.** Product code never deletes
   proof-of-work rows or their xAI files.
4. **One embedding family** (`verify-flowcfg-v1-d96`), several Path models.
   `session_embeddings.vector` and `knowledge_regions.centroid` keep the model
   they were written with (`flowcfg-v1-d96` for rows written before the switch
   and for every new session row). Other models live beside them in
   `session_embedding_vectors` and `knowledge_region_centroids`, keyed by
   `embedding_model_id`. Readers serve the default model
   (`flowcfg-v2.1-learned-d96`) and only compare vectors within one model.
   Registry table `embedding_models`. CPU harness: `npm run corpus:harness`.
5. **Verify result** is the mapped path scored as Distance.
6. **Insight-crafting is gone.** There is no `insights` table.
7. **Raw corpus export** is a first-class operator path: JSONL of sessions +
   proof of work + embedding metadata + xAI file ids.
8. **UI adapters.** Protocols, work-canvas session kernel, and MCP screens
   keep working. No restyle in this plan.
9. **Knowledge Regions** stay named Knowledge Regions and have no type.
10. **Hosted platform + embeddings fees.** Invoices happen outside the app.
    There is no credit ledger or in-product checkout.

## Target tables (28 public)

Keep: `profiles`, `organizations`, `organization_members`,
`organization_invites`, `organization_guest_users`, `protocol_settings`,
`verify_flows` (Protocols), `flow_links`, `sessions`, `proof_of_work`,
`embedding_models`, `session_embeddings`, `session_embedding_vectors`,
`knowledge_regions`, `knowledge_region_centroids`, `region_simulation_jobs`, `agent_api_keys`, `embeddings_api_keys`,
`interface_tokens`, `activity_editor_drafts`, `mcp_oauth_clients`, `mcp_oauth_authorization_codes`,
`mcp_oauth_tokens`, `lti_platforms`, `lti_tool_keys`, `lti_oidc_state`,
`lti_launches`, `lti_context_regions`.

Gone: `workspaces`, `blocks`, `solve_flows`, `calibrate_flows`, `insights`,
`workspace_id` / `block_id` on kept tables, Learn/Calibrate session kinds.

## Typed contract

Canonical TypeScript lives in `lib/core-data-model.ts` (`SESSION_KINDS` is
`verify` only). Session corpus (export, backup, re-embed) lives in
`lib/session-corpus.ts`. A few constants still name dropped `workspaces` /
`blocks` tables; they are not live schema.

Proof-of-work types stay `tool` | `screen` | `video` | `eeg`. Binaries live on
xAI Files (`xai_file_id`). The database stores the pointer and the action
metadata. `proof_of_work.pow_catalog_version` (default `pow-v1`) is the
embeddings-host event catalog the row was collected under. Changing PoW event
kinds or fields requires a new catalog version and a Path model that accepts
it. Encode and simulation-job requests send `pow_catalog_version`.

A finished run writes:

1. `sessions.result` (typed)
2. `sessions.field_model` (hidden-state tree used at birth — required to retrain Path)
3. `proof_of_work` rows (already written during the run)
4. `session_embeddings` derived from (2) + (3) under a registry model id

Re-embed: load corpus → hosted `POST /v1/embed` → insert a new embedding row.
Never overwrite proof of work.

## Historical PR plan

Earlier reconstruction PRs dual-wrote Calibrate/Verify and three embedding
families. Those products are retired. Historical SQL lives under
`supabase/archive/migrations-pre-20261128/`.
