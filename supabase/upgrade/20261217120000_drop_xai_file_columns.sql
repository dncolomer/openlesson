-- Drop leftover xAI Files pointers from proof_of_work and store Protocol
-- Challenge context text in Postgres. Do not delete proof_of_work rows.
-- Do not delete xAI Files objects from this migration.
--
-- Apply only after the app that no longer reads xai_file_id is deployed.
-- Export leftover ids first (see the pull request inventory).
-- Daniel must apply this to production himself. Do not run against production
-- from CI.

BEGIN;

ALTER TABLE public.proof_of_work
  DROP COLUMN IF EXISTS xai_file_id;

ALTER TABLE public.proof_of_work
  DROP COLUMN IF EXISTS xai_collection_id;

ALTER TABLE public.organizations
  DROP CONSTRAINT IF EXISTS organizations_xai_collection_status_check;

ALTER TABLE public.organizations
  DROP COLUMN IF EXISTS xai_collection_id;

ALTER TABLE public.organizations
  DROP COLUMN IF EXISTS xai_collection_name;

ALTER TABLE public.organizations
  DROP COLUMN IF EXISTS xai_collection_status;

ALTER TABLE public.organizations
  DROP COLUMN IF EXISTS xai_collection_error;

COMMENT ON TABLE public.proof_of_work IS
  'Raw evidence corpus. payload jsonb holds the row body (text or JSON). Product code must not delete rows. Embeddings are derived from this table.';

CREATE TABLE IF NOT EXISTS public.protocol_files (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    owner_user_id uuid NOT NULL,
    name text NOT NULL,
    mime_type text NOT NULL,
    body_text text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'protocol_files_pkey'
  ) THEN
    ALTER TABLE ONLY public.protocol_files
      ADD CONSTRAINT protocol_files_pkey PRIMARY KEY (id);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_protocol_files_owner
  ON public.protocol_files USING btree (owner_user_id, created_at DESC);

COMMENT ON TABLE public.protocol_files IS
  'Protocol Challenge context extracted at upload. verify_flows.artifacts stores name, mime, and this row id.';

ALTER TABLE public.protocol_files ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.protocol_files FROM PUBLIC;
REVOKE ALL ON TABLE public.protocol_files FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.protocol_files TO service_role;

COMMIT;
