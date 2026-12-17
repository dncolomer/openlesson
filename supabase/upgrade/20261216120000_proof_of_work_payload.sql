-- M1 (additive): store proof-of-work bodies in Postgres jsonb.
-- Relax leftover file columns so new rows do not need xAI Files.
-- Protocol Challenge files are unchanged (BlobStore / upload_protocol_file).
-- Daniel must apply this to production himself before this code deploys.
-- Merging may trigger the GitHub Supabase app on production if the project is linked.

BEGIN;

ALTER TABLE public.proof_of_work
  ADD COLUMN IF NOT EXISTS payload jsonb;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'proof_of_work'
      AND column_name = 'xai_file_id'
  ) THEN
    ALTER TABLE public.proof_of_work
      ALTER COLUMN xai_file_id DROP NOT NULL;
    COMMENT ON COLUMN public.proof_of_work.xai_file_id IS
      'Optional leftover BlobStore id. New proof-of-work rows leave this null. Protocol Challenge files are not stored here.';
  END IF;
END
$$;

ALTER TABLE public.proof_of_work
  ALTER COLUMN file_name SET DEFAULT ''::text;

ALTER TABLE public.proof_of_work
  ALTER COLUMN mime_type SET DEFAULT 'application/json'::text;

ALTER TABLE public.proof_of_work
  ALTER COLUMN file_size SET DEFAULT 0;

COMMENT ON TABLE public.proof_of_work IS
  'Raw evidence corpus. payload jsonb holds the row body (text or JSON). xai_file_id is optional leftover from file storage. Product code must not delete rows. Embeddings are derived from this table.';

COMMENT ON COLUMN public.proof_of_work.payload IS
  'Inline proof-of-work body (JSON or text). List queries must omit this column.';

COMMIT;
