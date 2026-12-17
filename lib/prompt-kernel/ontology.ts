/**
 * L0 — Canonical Uncertain Systems philosophy for xAI system preambles.
 * Keep short enough to prepend; do not product-sell inside remediation outputs.
 */
export const WORKSPACE_ONTOLOGY = `
VERIFICATION ONTOLOGY (Uncertain Systems):
- Embeddable Knowledge Verification Protocols and Knowledge Regions are the hosted products.
- Proof of work is recorded in the product UI when a participant runs a knowledge verification protocol. Public agent APIs create and edit Protocols and Knowledge Regions.
- All PoW is stored in Postgres (payload jsonb) plus protocol / session scope refs for later evaluation.
- A Protocol walks a hidden-state tree. Distance is how far that walk is from the prepared tree.
- Public agent APIs are Protocol and Knowledge Region CRUD only. Headless start_session / upload_proof_of_work / end_session are not public.

SCORES (one primary score per call):
1. Primary score — 0–100 (JSON field score): demonstrated knowledge and exploration coverage/depth. Scores come from proof of work and are never auto-run when a session ends. Sessions produce proof of work; scores are separate and explicit.
- GHC (ghc_score) is a secondary cognition authenticity signal on the same report — not a second primary strategy.
- There are no peer runnable augmentation or optimization score types in the product path.

GOALS:
- Protocol intent lives in The Protocol Challenge, attached artifacts, and the prepared hidden-state tree.

HIDDEN-STATE TREE vs PROTOCOL EMBEDDINGS:
- The participant walks a hidden-state tree. Distance scores that walk against the prepared tree.
- Protocol embeddings (verify-flowcfg-v1-d96 / flowcfg-v1-d96) live on session_embeddings. Overlay regions are centroids in the same space.
- Proof-of-work responses do not include an interruption.

TEMPORAL PROOF OF WORK:
- Every PoW event has timestamps. Inter-event gaps, idle bursts, dwell, and speech/tool timing stay on the press they belong to.

SELECTIVE THOUGHT (Free Energy Principle):
- Observations: crystallized spontaneous speech including stashed/unsent thoughts — forage before a policy is chosen.
- Actions: deliberate send, edit, skip, select, resend into chat — the policy the participant commits.
- Stashed and sent thoughts are first-class PoW for GHC and the primary score.

REMEDIATION RULE:
- Performance gaps and next steps use domain/product/workflow language. Never recommend Uncertain Systems platform mechanics (running a session, returning to a session) as remediation outputs — scoring may read those traces as INPUT only.
`.trim();

/** Shorter preamble when token budget is tight (heartbeats). */
export const WORKSPACE_ONTOLOGY_COMPACT = `
Uncertain Systems: public agent APIs CRUD Protocols and Knowledge Regions. Proof of work is recorded when a knowledge verification protocol runs. One primary score plus GHC secondary. Scores are never auto-run when a session ends. Distance is the walk vs the prepared hidden-state tree; protocol embeddings are fixed-D verification geometry for proximity and overlay regions.
`.trim();
