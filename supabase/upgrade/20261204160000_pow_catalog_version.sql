-- Additive: stamp proof_of_work with the embeddings-host PoW event catalog.
-- Default pow-v1 matches events collected today. Do not apply to production
-- from this change set; ship via the usual upgrade path.

BEGIN;

ALTER TABLE public.proof_of_work
  ADD COLUMN IF NOT EXISTS pow_catalog_version text DEFAULT 'pow-v1'::text NOT NULL;

COMMENT ON COLUMN public.proof_of_work.pow_catalog_version IS
  'Embeddings-host PoW event catalog this row was collected under. Current value is pow-v1.';

COMMIT;
