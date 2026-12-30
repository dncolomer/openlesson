-- Author-facing activity revision. Stored on user runs so later edits stay interpretable.
BEGIN;

ALTER TABLE public.verify_flows
  ADD COLUMN IF NOT EXISTS content_revision integer DEFAULT 1 NOT NULL;

COMMENT ON COLUMN public.verify_flows.content_revision IS
  'Author save counter. Starts at 1. User runs store the revision they ran.';

COMMIT;
