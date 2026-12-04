BEGIN;

ALTER TABLE public.session_embeddings
  ADD COLUMN IF NOT EXISTS study_code text;

CREATE INDEX IF NOT EXISTS idx_session_embeddings_study_code
  ON public.session_embeddings USING btree (study_code)
  WHERE ((study_code IS NOT NULL) AND (study_code <> ''::text));

ALTER TABLE public.verify_flows
  ADD COLUMN IF NOT EXISTS require_study_code boolean DEFAULT false NOT NULL;

COMMIT;
