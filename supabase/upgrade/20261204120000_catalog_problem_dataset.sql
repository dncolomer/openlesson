-- Additive: problem catalog datasets for the Path embeddings host.
-- Service-role only (RLS on, no anon/authenticated policies or grants).
-- Does not alter or drop existing tables. Idempotent.
BEGIN;

CREATE TABLE IF NOT EXISTS public.catalog_problems (
    id text NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    domain text NOT NULL,
    difficulty text NOT NULL,
    statement text NOT NULL,
    sku text NOT NULL,
    license text NOT NULL,
    price_tier text NOT NULL,
    created_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS public.catalog_problem_versions (
    id text NOT NULL,
    problem_id text NOT NULL,
    version integer NOT NULL,
    status text NOT NULL,
    embedding_model_id text NOT NULL,
    published_at bigint
);

CREATE TABLE IF NOT EXISTS public.catalog_records (
    id text NOT NULL,
    problem_version_id text NOT NULL,
    learner_id text NOT NULL,
    source text NOT NULL,
    embedding_model_id text NOT NULL,
    embedding jsonb NOT NULL,
    walk jsonb NOT NULL,
    provenance jsonb NOT NULL,
    labels jsonb NOT NULL,
    created_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS public.catalog_cluster_runs (
    id text NOT NULL,
    problem_version_id text NOT NULL,
    method text NOT NULL,
    embedding_model_id text NOT NULL,
    published integer NOT NULL,
    created_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS public.catalog_clusters (
    id text NOT NULL,
    cluster_run_id text NOT NULL,
    name text NOT NULL,
    size integer NOT NULL,
    centroid jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS public.catalog_assignments (
    record_id text NOT NULL,
    cluster_run_id text NOT NULL,
    cluster_id text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.catalog_labels (
    record_id text NOT NULL,
    kind text NOT NULL,
    value text NOT NULL
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_problems_pkey') THEN
    ALTER TABLE ONLY public.catalog_problems
      ADD CONSTRAINT catalog_problems_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_problems_slug_key') THEN
    ALTER TABLE ONLY public.catalog_problems
      ADD CONSTRAINT catalog_problems_slug_key UNIQUE (slug);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_problem_versions_pkey') THEN
    ALTER TABLE ONLY public.catalog_problem_versions
      ADD CONSTRAINT catalog_problem_versions_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_problem_versions_problem_id_version_key') THEN
    ALTER TABLE ONLY public.catalog_problem_versions
      ADD CONSTRAINT catalog_problem_versions_problem_id_version_key UNIQUE (problem_id, version);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_problem_versions_problem_id_fkey') THEN
    ALTER TABLE ONLY public.catalog_problem_versions
      ADD CONSTRAINT catalog_problem_versions_problem_id_fkey
      FOREIGN KEY (problem_id) REFERENCES public.catalog_problems(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_records_pkey') THEN
    ALTER TABLE ONLY public.catalog_records
      ADD CONSTRAINT catalog_records_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_records_problem_version_id_fkey') THEN
    ALTER TABLE ONLY public.catalog_records
      ADD CONSTRAINT catalog_records_problem_version_id_fkey
      FOREIGN KEY (problem_version_id) REFERENCES public.catalog_problem_versions(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_cluster_runs_pkey') THEN
    ALTER TABLE ONLY public.catalog_cluster_runs
      ADD CONSTRAINT catalog_cluster_runs_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_cluster_runs_problem_version_id_fkey') THEN
    ALTER TABLE ONLY public.catalog_cluster_runs
      ADD CONSTRAINT catalog_cluster_runs_problem_version_id_fkey
      FOREIGN KEY (problem_version_id) REFERENCES public.catalog_problem_versions(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_clusters_pkey') THEN
    ALTER TABLE ONLY public.catalog_clusters
      ADD CONSTRAINT catalog_clusters_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_clusters_cluster_run_id_fkey') THEN
    ALTER TABLE ONLY public.catalog_clusters
      ADD CONSTRAINT catalog_clusters_cluster_run_id_fkey
      FOREIGN KEY (cluster_run_id) REFERENCES public.catalog_cluster_runs(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_assignments_pkey') THEN
    ALTER TABLE ONLY public.catalog_assignments
      ADD CONSTRAINT catalog_assignments_pkey PRIMARY KEY (record_id, cluster_run_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_assignments_record_id_fkey') THEN
    ALTER TABLE ONLY public.catalog_assignments
      ADD CONSTRAINT catalog_assignments_record_id_fkey
      FOREIGN KEY (record_id) REFERENCES public.catalog_records(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_assignments_cluster_id_fkey') THEN
    ALTER TABLE ONLY public.catalog_assignments
      ADD CONSTRAINT catalog_assignments_cluster_id_fkey
      FOREIGN KEY (cluster_id) REFERENCES public.catalog_clusters(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_labels_pkey') THEN
    ALTER TABLE ONLY public.catalog_labels
      ADD CONSTRAINT catalog_labels_pkey PRIMARY KEY (record_id, kind, value);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'catalog_labels_record_id_fkey') THEN
    ALTER TABLE ONLY public.catalog_labels
      ADD CONSTRAINT catalog_labels_record_id_fkey
      FOREIGN KEY (record_id) REFERENCES public.catalog_records(id) ON DELETE CASCADE;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS catalog_records_version_idx
  ON public.catalog_records USING btree (problem_version_id, source);
CREATE INDEX IF NOT EXISTS catalog_records_learner_idx
  ON public.catalog_records USING btree (problem_version_id, learner_id);
CREATE INDEX IF NOT EXISTS catalog_cluster_runs_version_published_idx
  ON public.catalog_cluster_runs USING btree (problem_version_id, published);
CREATE INDEX IF NOT EXISTS catalog_clusters_run_idx
  ON public.catalog_clusters USING btree (cluster_run_id);
CREATE INDEX IF NOT EXISTS catalog_assignments_run_idx
  ON public.catalog_assignments USING btree (cluster_run_id);
CREATE INDEX IF NOT EXISTS catalog_labels_kind_idx
  ON public.catalog_labels USING btree (kind, value);

COMMENT ON TABLE public.catalog_problems IS
  'Sold catalog problems (statement + SKU). Service-role only; Path embeddings host.';
COMMENT ON TABLE public.catalog_records IS
  'Pseudonymous catalog trajectories and embeddings. Not session_embeddings.';
COMMENT ON TABLE public.catalog_labels IS
  'Queryable labels on catalog records (persona, outcome, tags).';

ALTER TABLE public.catalog_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_problem_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_cluster_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_clusters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_labels ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.catalog_problems FROM PUBLIC;
REVOKE ALL ON TABLE public.catalog_problems FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_problems TO service_role;

REVOKE ALL ON TABLE public.catalog_problem_versions FROM PUBLIC;
REVOKE ALL ON TABLE public.catalog_problem_versions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_problem_versions TO service_role;

REVOKE ALL ON TABLE public.catalog_records FROM PUBLIC;
REVOKE ALL ON TABLE public.catalog_records FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_records TO service_role;

REVOKE ALL ON TABLE public.catalog_cluster_runs FROM PUBLIC;
REVOKE ALL ON TABLE public.catalog_cluster_runs FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_cluster_runs TO service_role;

REVOKE ALL ON TABLE public.catalog_clusters FROM PUBLIC;
REVOKE ALL ON TABLE public.catalog_clusters FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_clusters TO service_role;

REVOKE ALL ON TABLE public.catalog_assignments FROM PUBLIC;
REVOKE ALL ON TABLE public.catalog_assignments FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_assignments TO service_role;

REVOKE ALL ON TABLE public.catalog_labels FROM PUBLIC;
REVOKE ALL ON TABLE public.catalog_labels FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.catalog_labels TO service_role;

COMMIT;
