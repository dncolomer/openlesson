-- Additive: embeddings-service problem catalog v2 wiring.
-- Per-org sealed host key (minted on the embeddings service), cached published
-- problem mirror on verify_flows, and session pins to (problem id, version).
-- Do not apply this against production from an agent. Daniel applies it.

BEGIN;

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS embeddings_host_api_key_ciphertext text,
  ADD COLUMN IF NOT EXISTS embeddings_host_api_key_last_four text,
  ADD COLUMN IF NOT EXISTS embeddings_host_org_id text;

COMMENT ON COLUMN public.organizations.embeddings_host_api_key_ciphertext IS
  'Sealed embeddings-service org key (emb_…). Server-only. Never send to the browser or log.';
COMMENT ON COLUMN public.organizations.embeddings_host_api_key_last_four IS
  'Last four characters of the embeddings-service org key for operator display.';
COMMENT ON COLUMN public.organizations.embeddings_host_org_id IS
  'Optional embeddings-service organization id this app org is paired with.';

ALTER TABLE public.verify_flows
  ADD COLUMN IF NOT EXISTS embeddings_problem_version integer,
  ADD COLUMN IF NOT EXISTS embeddings_content_hash text,
  ADD COLUMN IF NOT EXISTS embeddings_published_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS embeddings_draft_hash text,
  ADD COLUMN IF NOT EXISTS embeddings_visibility text,
  ADD COLUMN IF NOT EXISTS embeddings_tags text[] DEFAULT '{}'::text[] NOT NULL,
  ADD COLUMN IF NOT EXISTS embeddings_starting_canvas jsonb;

COMMENT ON COLUMN public.verify_flows.embeddings_problem_version IS
  'Cached latest published embeddings-service problem version. Refresh from the service. Not the authority.';
COMMENT ON COLUMN public.verify_flows.embeddings_content_hash IS
  'Cached content hash of the latest published version.';
COMMENT ON COLUMN public.verify_flows.embeddings_starting_canvas IS
  'Cached starting canvas from the latest published embeddings-service version.';

ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS embeddings_problem_id text,
  ADD COLUMN IF NOT EXISTS embeddings_problem_version integer;

COMMENT ON COLUMN public.sessions.embeddings_problem_id IS
  'Embeddings-service problem id pinned when this session started.';
COMMENT ON COLUMN public.sessions.embeddings_problem_version IS
  'Published problem version pinned when this session started. Later publishes do not change it.';

CREATE INDEX IF NOT EXISTS sessions_embeddings_problem_idx
  ON public.sessions (embeddings_problem_id, embeddings_problem_version);

COMMIT;
