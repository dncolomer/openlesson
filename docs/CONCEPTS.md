# Concepts — Uncertain Systems

What the current codebase actually is. Product names first, then storage, then leftover TypeScript that is not a product.

---

## The product

Uncertain Systems is a **human learning harness** for **Embeddable Knowledge Verification Protocols**. Someone works a hard problem on a timed canvas. The useful record is the work, not a multiple-choice score.

Two owner objects:

1. **Protocol** — The Protocol Challenge plus how a session is run.
2. **Knowledge Region** — a reference cloud of Path embeddings for those protocols.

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
      Unsys seed (answers_model_seed)
      duration, channels, artifacts, opening canvas
        Session  (sessions, kind = verify)
          identity, private_token_hash
          field_model (hidden-state tree at birth)
          result (Distance / answers)
            Proof of work  (proof_of_work)
              canvas, speech, idle, thought-trace, optional EEG
            Embedding  (session_embeddings + session_embedding_vectors)
    Knowledge Region  (knowledge_regions)
      centroid + strategy clusters
      samples (human + simulated)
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
- files, challenge generated when a learner opens
- `opening_canvas_scene`

Also: duration, enforced channels, Unsys seed, protocol setting. Public launch is `/v/{token}` (`get_protocol_url`).

### Protocol Settings

Org-level live-board style (colors, still, logo). A protocol may pin a setting or follow the org default.

### Unsys (uncertainty model)

A hidden-state tree the author seeds (`answers_model_seed`) and the session copies into `sessions.field_model`. Public science copy says **uncertainty model**. Authoring chrome still says Unsys. Distance is a walk on this tree against recorded work.

### Session

One row in `sessions`. Schema check is `kind = 'verify'` only. Identity, guest or member, private token, status, result. Proof of work is never deleted from here.

### Proof of work

Rows on `proof_of_work` (`tool` | `screen` | `video` | `eeg`). Bytes live on xAI Files (or a filesystem blob store). Families in the live runner: canvas, speech start/stop, idle heartbeat, thought-trace. Optional Muse EEG.

The event vocabulary sent to the embeddings host is versioned (`pow_catalog_version`, currently `pow-v1`). Changing PoW event kinds or fields means a new catalog version plus a Path model that accepts it. Requests include the tag; unknown versions or events that do not match the catalog are refused (HTTP 422).

### Path embedding

Derived 96-dim vectors from the hosted embeddings service, one per Path model: `flowcfg-v2.1-learned-d96` (default, in `session_embedding_vectors`) and `flowcfg-v1-d96` (hand-coded, kept on the `session_embeddings` row). Vectors are only compared within one model. Region centroids follow the same split (`knowledge_regions` row + `knowledge_region_centroids`). Rebuildable. Unique per `(owner_user_id, run_id)`.

### Knowledge region

A named cloud over those embeddings: parent row plus strategy cluster children. Wizard: protocols × exploration strategies (exploit-heavy, information-seeking, novelty-seeking, balanced, narrow-and-deep, optional custom prompt) × optional AI-use catalog. Human samples can be included. List hides cluster children.

### Candidate / Distance

`get_knowledge_region_candidate` scores an identity against cluster centroids (L2, nearest, unsys steps). Not an IQ score or a job-performance claim.

### Simulation jobs

Durable `region_simulation_jobs`. Each job starts one job on the simulation host (`POST /simulate/jobs`) and polls it (`GET /simulate/jobs/{id}`), storing samples as they arrive. The host runs exploration and AI-use and pays for model calls. Cron + `CRON_SECRET` drain ticks under an atomic lease.

### Agent API

REST `/api/v3` (activities at `/api/v3/protocols`, regions, launches, keys) with MCP parity at `POST /api/mcp`. Scopes: `activities:*` (alias `protocols:*`), `regions:*` (alias `knowledge-regions:*`), `launches:*`, `org:*`, `*`. Catalog: `/skill.md`. Signed launch and LTI both open the hosted editor, canvas, and overview.

### LTI 1.3

LMS launch into a protocol or region. Platforms and context→region bindings are org-scoped.

---

## User journeys

**Author (dashboard)**  
Create protocol → optional Unsys generate → copy `/v/{token}` → create knowledge region (simulate) → inspect clusters and candidates.

**Learner**  
Open `/v/{token}` → identify → timed canvas + speech/trace → complete → embed.

**Agent**  
`list_protocols` → `create_protocol` → `get_protocol_url` → `create_knowledge_region` → poll job → `get_knowledge_region` / `get_knowledge_region_candidate`.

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
