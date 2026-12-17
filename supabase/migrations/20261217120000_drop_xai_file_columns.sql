-- Drop leftover xAI Files pointers from proof_of_work and organizations.
-- Do not delete proof_of_work rows.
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

COMMIT;
