# Proof-of-work event catalog

The private embeddings host validates PoW payloads against a versioned event
catalog. This app’s current catalog is `pow-v1` (`POW_CATALOG_VERSION` in
`lib/pow-catalog.ts`).

- Every encode (`POST /v1/embed`) and simulation job (`POST /simulate/jobs`)
  request includes `pow_catalog_version`.
- Saved `proof_of_work` rows store the same value (default `pow-v1`).
- A missing field is temporarily treated as `pow-v1` on the host. An unknown
  or mismatched version, or events that do not match the catalog, returns
  HTTP 422. This app logs that clearly and keeps the session result without
  a Path record.

Changing PoW event kinds or fields means a **new catalog version** and a Path
model that accepts it. Do not send a new vocabulary under `pow-v1`.
