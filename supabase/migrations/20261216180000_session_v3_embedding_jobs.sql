-- Additive: two v3 embedding jobs per session, per-model results, and
-- stored copies of service distance responses. Nothing dropped or renamed.
-- Daniel must apply this to production himself before this code deploys.
-- Merging may trigger the GitHub Supabase app on production if the project is linked.

BEGIN;

ALTER TABLE public.verify_flows
  ADD COLUMN IF NOT EXISTS embeddings_problem_id text;

COMMENT ON COLUMN public.verify_flows.embeddings_problem_id IS
  'Optional embeddings-service catalog problem id used for POST /v1/problems/{id}/distance. Null falls back to this flow id.';

CREATE TABLE IF NOT EXISTS public.session_embedding_jobs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_user_id uuid,
    session_embedding_id uuid NOT NULL,
    flow_id text,
    run_id text,
    region_id uuid,
    embedding_model_id text NOT NULL,
    status text DEFAULT 'queued'::text NOT NULL,
    catalog_problem_id text,
    flow_snapshot jsonb,
    region_snapshot jsonb,
    session_raw jsonb NOT NULL,
    problem_snapshot jsonb,
    uncertainty_tree jsonb,
    reference_embeddings_sent jsonb,
    reference_embeddings_returned jsonb,
    embed_request jsonb,
    embed_response jsonb,
    distance_request jsonb,
    distance_response jsonb,
    distance_status text,
    error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT session_embedding_jobs_model_check
      CHECK (embedding_model_id = ANY (ARRAY['flowcfg-v3-skill-d96'::text, 'flowcfg-v3-aiuse-d96'::text])),
    CONSTRAINT session_embedding_jobs_status_check
      CHECK (status = ANY (ARRAY['queued'::text, 'running'::text, 'done'::text, 'failed'::text])),
    CONSTRAINT session_embedding_jobs_distance_status_check
      CHECK (
        distance_status IS NULL
        OR distance_status = ANY (ARRAY['stored'::text, 'unavailable'::text, 'skipped'::text, 'error'::text])
      )
);

COMMENT ON TABLE public.session_embedding_jobs IS
  'One v3 embed job per (session, model). Stores flow, region, and catalog problem snapshots, uncertainty trees, reference embeddings sent and returned, and the service distance payload (including uncertainty_tree) from POST /v1/problems/{id}/distance.';

CREATE TABLE IF NOT EXISTS public.session_model_embeddings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id uuid,
    session_embedding_id uuid,
    embedding_model_id text NOT NULL,
    model_version text,
    dim integer NOT NULL,
    vector jsonb NOT NULL,
    taxonomies jsonb,
    host_response jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.session_model_embeddings IS
  'Stored copy of one embeddings-service /v1/embed result, keyed by session and model id.';

CREATE TABLE IF NOT EXISTS public.session_reference_distances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id uuid,
    session_embedding_id uuid,
    embedding_model_id text NOT NULL,
    catalog_problem_id text NOT NULL,
    result jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.session_reference_distances IS
  'Exact JSON returned by embeddings-service POST /v1/problems/{id}/distance. The app does not compute product distance.';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_embedding_jobs_pkey') THEN
    ALTER TABLE ONLY public.session_embedding_jobs
      ADD CONSTRAINT session_embedding_jobs_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_embedding_jobs_session_model_key') THEN
    ALTER TABLE ONLY public.session_embedding_jobs
      ADD CONSTRAINT session_embedding_jobs_session_model_key
      UNIQUE (session_embedding_id, embedding_model_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_embedding_jobs_session_embedding_id_fkey') THEN
    ALTER TABLE ONLY public.session_embedding_jobs
      ADD CONSTRAINT session_embedding_jobs_session_embedding_id_fkey
      FOREIGN KEY (session_embedding_id) REFERENCES public.session_embeddings(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_model_embeddings_pkey') THEN
    ALTER TABLE ONLY public.session_model_embeddings
      ADD CONSTRAINT session_model_embeddings_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_model_embeddings_session_model_key') THEN
    ALTER TABLE ONLY public.session_model_embeddings
      ADD CONSTRAINT session_model_embeddings_session_model_key
      UNIQUE (session_embedding_id, embedding_model_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_model_embeddings_job_id_fkey') THEN
    ALTER TABLE ONLY public.session_model_embeddings
      ADD CONSTRAINT session_model_embeddings_job_id_fkey
      FOREIGN KEY (job_id) REFERENCES public.session_embedding_jobs(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_model_embeddings_session_embedding_id_fkey') THEN
    ALTER TABLE ONLY public.session_model_embeddings
      ADD CONSTRAINT session_model_embeddings_session_embedding_id_fkey
      FOREIGN KEY (session_embedding_id) REFERENCES public.session_embeddings(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_reference_distances_pkey') THEN
    ALTER TABLE ONLY public.session_reference_distances
      ADD CONSTRAINT session_reference_distances_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_reference_distances_job_id_fkey') THEN
    ALTER TABLE ONLY public.session_reference_distances
      ADD CONSTRAINT session_reference_distances_job_id_fkey
      FOREIGN KEY (job_id) REFERENCES public.session_embedding_jobs(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS session_embedding_jobs_status_idx
  ON public.session_embedding_jobs (status, created_at);
CREATE INDEX IF NOT EXISTS session_embedding_jobs_run_idx
  ON public.session_embedding_jobs (run_id, embedding_model_id);

ALTER TABLE public.session_embedding_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_model_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_reference_distances ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.session_embedding_jobs FROM PUBLIC;
REVOKE ALL ON TABLE public.session_embedding_jobs FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.session_embedding_jobs TO service_role;

REVOKE ALL ON TABLE public.session_model_embeddings FROM PUBLIC;
REVOKE ALL ON TABLE public.session_model_embeddings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.session_model_embeddings TO service_role;

REVOKE ALL ON TABLE public.session_reference_distances FROM PUBLIC;
REVOKE ALL ON TABLE public.session_reference_distances FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.session_reference_distances TO service_role;

COMMIT;
