-- Rename verify_flows.answers_model_seed to unsys_model_seed.
-- Idempotent: no-op if the column is already renamed.
-- Daniel must apply this to production himself before this code deploys.
-- Merging may trigger the GitHub Supabase app on production if the project is linked.

BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'verify_flows'
      AND column_name = 'answers_model_seed'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'verify_flows'
      AND column_name = 'unsys_model_seed'
  ) THEN
    ALTER TABLE public.verify_flows
      RENAME COLUMN answers_model_seed TO unsys_model_seed;
  END IF;
END $$;

COMMENT ON COLUMN public.verify_flows.unsys_model_seed IS
  'Author unsys hidden-state seed used for this Verification flow. Null generates on the fly.';

COMMIT;
