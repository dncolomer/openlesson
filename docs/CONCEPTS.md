# Concepts: Uncertain Systems

What the current codebase actually is. Product names first, then storage, then leftover TypeScript that is not a product.

---

## The product

Uncertain Systems is a **human learning harness** for **Embeddable Knowledge Verification Protocols**. Someone works a hard problem on a timed canvas. The useful record is the work, not a multiple-choice score.

Two owner objects:

1. **Protocol**: The Protocol Challenge plus how a session is run.
2. **Knowledge Region**: a reference cloud of Path embeddings for those protocols.

A **session** is one person, one protocol run. **Proof of work** is the timestamped corpus of that run. **Embeddings** are derived from that corpus. **Distance** is how a candidate sits relative to a region.

There is no Learning Map, workspace, Calibrate, Solve, or All You Can Learn product. Authoring is REST `/api/v3/*` and MCP `/api/mcp`. Humans run protocols at `/v/{token}` and open `/prepare/{token}` or `/preview/{token}` when they need the real board.

---

## Object graph

```
Organization
  members, invites, guests
  protocol_settings (live-board aesthetics)
  sealed backends (xAI / blob)
  embeddings_api_keys (emb_)
    Protocol  (verify_flows)
      public_token → /v/{token}
      The Protocol Challenge (stored topic)
      Unsys seed (unsys_model_seed)
      duration, channels, opening canvas
        Session  (sessions, kind = verify)
          identity, private_token_hash
          field_model (hidden-state tree at birth)
          result (Distance / answers)
            Proof of work  (proof_of_work)
              canvas, speech, idle
            Embedding  (session_embeddings + session_embedding_vectors)
    Knowledge Region  (knowledge_regions)
      centroid + samples Uncertain Systems prepares
      samples (human + simulated prepared by Uncertain Systems)
      region_simulation_jobs
```

---

## Live concepts

### Organization

Tenancy. Every protocol, region, API key, and LTI platform belongs to one org. Members switch orgs (`X-Organization-Id` / `organization_id` on every agent call). Personal orgs exist; teams add invites and guests.

### Access and fees

Organizations are operator-provisioned. Agents authorize with `sk_` keys. Hosted billing is a monthly platform fee plus a Path embeddings monthly fee with a usage cap. Self-host pays the embeddings license. Credit-ledger tables remain in Postgres as leftover storage; protocol starts do not debit them.

### Protocol

Stored as `verify_flows`. Presented as Protocol. The former topic field is **The Protocol Challenge**. Author sources (exactly one):

- written challenge (optional `exact_problem_on_canvas`)
- `opening_canvas_scene`

Pick a catalog problem with `catalog_problem_id`, or write a challenge. File upload is not an authoring source.

Also: duration, enforced channels, Unsys seed, protocol setting. Public launch is `/v/{token}` (`get_protocol_url`).

### Protocol Settings

Org-level live-board style (colors, still, logo). A protocol may pin a setting or follow the org default.

### Unsys (uncertainty model)

A hidden-state tree the author seeds (`unsys_model_seed`) and the session copies into `sessions.field_model`. Public science copy says **uncertainty model**. Authoring chrome still says Unsys. Distance is a walk on this tree against recorded work.

### Session

One row in `sessions`. Schema check is `kind = 'verify'` only. Identity, guest or member, private token, status, result. Proof of work is never deleted from here.

### Proof of work

Rows on `proof_of_work` (`tool`). Bodies live in `payload` jsonb. Families in the live runner: canvas, speech start/stop, idle heartbeat.

The event vocabulary sent to the embeddings host is versioned (`pow_catalog_version`, currently `pow-v1`). Changing PoW event kinds or fields means a new catalog version plus a Path model that accepts it. Requests include the tag; unknown versions or events that do not match the catalog are refused (HTTP 422).

### Path embedding

Derived 96-dim vectors from the hosted embeddings service, one per Path model: `flowcfg-v2.1-learned-d96` (default) and `flowcfg-v1-d96`. Vectors are only compared within one model. Region centroids follow the same split. Rebuildable. Unique per `(owner_user_id, run_id)`. Professor **reference embeddings** (not reference solutions) live on the embeddings host: `POST`/`GET` `/v1/problems/{id}/reference-embeddings` (alias `/references`). See `docs/EMBEDDINGS_API.md`.

### Knowledge region

A named cloud over those embeddings. Wizard: protocols, then simulated data Uncertain Systems prepares, plus optional AI-use catalog. Professors and users do not send defined groups. Human samples can be included.

### Class readings

`get_protocol_class_readings` returns the product readings from v3 proof-of-work embeddings (v4.0.0 fields on the same model ids): Reference Proximity, Mental Model Maturity, AI use, and Skills Model, plus per-person stored readings. Hosted results and these reads use stored flow embeddings, not a knowledge region. Ignore leftover keys. Not an IQ figure or a job-performance claim. Leftover REST `get_knowledge_region_candidate` is not on the professor MCP journey.

### Simulation jobs

Durable `region_simulation_jobs`. Each job starts one job on the simulation host (`POST /simulate/jobs`) and polls it (`GET /simulate/jobs/{id}`), storing samples as they arrive. The host runs exploration and AI-use and pays for model calls. Cron + `CRON_SECRET` drain ticks under an atomic lease.

### Agent API

REST `/api/v3` (activities at `/api/v3/protocols`, regions, launches, keys) with MCP parity at `POST /api/mcp`. Scopes: `activities:*` (alias `protocols:*`), `regions:*` (alias `knowledge-regions:*`), `launches:*`, `org:*`, `*`. Catalog: `/skill.md`. Signed launch and LTI both open the hosted editor, canvas, and overview.

### LTI 1.3

LMS launch into a protocol or region. Platforms and context→region bindings are org-scoped.

---

## User journeys

**Author (dashboard)**  
Catalog pick or create (optional professor canvas trace) → prepare-problem → view the service-generated tree → copy `/v/{token}` → students on canvas → class-level readings. Optional knowledge region for a labelled simulated set.

**Learner**  
Open `/v/{token}` → identify → timed canvas + speech → complete → embed.

**Agent**  
`list_catalog_problems` → `create_protocol` → `prepare_problem` → `get_protocol_url` → students on canvas → `get_protocol_class_readings` → `get_protocol_person`.

---

## What is gone (not products)

Learning Maps, workspaces, blocks, Calibrate, Solve, All You Can Learn, subscription modules. `SESSION_KINDS` is `verify` only. Dashboard has no workspace counts. `lib/workspace-kind.ts` and related workspace modules are deleted.

## Identifiers that remain

These are storage or canvas names, not dashboard objects.

| Name | Role |
|---|---|
| `verify_flows` | Protocol table |
| `IleWorkCanvas*` | Verify / simulation canvas scene types |
| `data-learn-*`, `data-ile-*` | DOM hooks on the live board |
| `WORKSPACES_TABLE` / `BLOCKS_TABLE` | Constants; tables dropped |
| `tap_guest` | Request principal kind for token guests |
| `lib/admin/data-studio.ts` | Projection helper used by region inspect |

Do not document Learning Maps, Calibrate, Solve, or workspaces as live surfaces.
