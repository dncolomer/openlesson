-- Additive: per-model embedding vectors and region centroids (keeps existing rows untouched).
BEGIN;

-- Per-model Path vectors and region centroids, stored next to the original rows.
-- session_embeddings.vector and knowledge_regions.centroid keep the model they were
-- written with (flowcfg-v1-d96 for older rows). Extra model versions live here.
-- Service-role only (RLS on, no client policies). Idempotent.

CREATE TABLE IF NOT EXISTS public.session_embedding_vectors (
    session_embedding_id uuid NOT NULL,
    embedding_model_id text NOT NULL,
    dim integer NOT NULL,
    vector jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.session_embedding_vectors IS 'Path vector of a session embedding under one more embedding model. The parent row keeps its original vector.';

CREATE TABLE IF NOT EXISTS public.knowledge_region_centroids (
    knowledge_region_id uuid NOT NULL,
    embedding_model_id text NOT NULL,
    dim integer NOT NULL,
    centroid jsonb NOT NULL,
    cohort_cohesion double precision,
    mean_radius double precision,
    cosine_threshold double precision,
    subject_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.knowledge_region_centroids IS 'Region centroid under one more embedding model. The parent row keeps its original centroid.';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_embedding_vectors_pkey') THEN
    ALTER TABLE ONLY public.session_embedding_vectors
      ADD CONSTRAINT session_embedding_vectors_pkey PRIMARY KEY (session_embedding_id, embedding_model_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'session_embedding_vectors_session_embedding_id_fkey') THEN
    ALTER TABLE ONLY public.session_embedding_vectors
      ADD CONSTRAINT session_embedding_vectors_session_embedding_id_fkey
      FOREIGN KEY (session_embedding_id) REFERENCES public.session_embeddings(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'knowledge_region_centroids_pkey') THEN
    ALTER TABLE ONLY public.knowledge_region_centroids
      ADD CONSTRAINT knowledge_region_centroids_pkey PRIMARY KEY (knowledge_region_id, embedding_model_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'knowledge_region_centroids_knowledge_region_id_fkey') THEN
    ALTER TABLE ONLY public.knowledge_region_centroids
      ADD CONSTRAINT knowledge_region_centroids_knowledge_region_id_fkey
      FOREIGN KEY (knowledge_region_id) REFERENCES public.knowledge_regions(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE public.session_embedding_vectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_region_centroids ENABLE ROW LEVEL SECURITY;

COMMIT;
