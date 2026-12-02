-- Catalog + per-model vector tables: RLS on, no client policies, no
-- anon/authenticated table grants (including TRUNCATE). Service-role only.
-- App/API never read embedding_models with anon or authenticated (ids are
-- hardcoded); no SELECT policy. Idempotent.
BEGIN;

ALTER TABLE public.embedding_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_embedding_vectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_region_centroids ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.embedding_models FROM PUBLIC;
REVOKE ALL ON TABLE public.embedding_models FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.embedding_models TO service_role;

REVOKE ALL ON TABLE public.session_embedding_vectors FROM PUBLIC;
REVOKE ALL ON TABLE public.session_embedding_vectors FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.session_embedding_vectors TO service_role;

REVOKE ALL ON TABLE public.knowledge_region_centroids FROM PUBLIC;
REVOKE ALL ON TABLE public.knowledge_region_centroids FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.knowledge_region_centroids TO service_role;

COMMENT ON TABLE public.knowledge_regions IS
  'Knowledge regions. UI name stays Knowledge Region. Live Path regions use the default Path model; additional models are stored alongside.';

COMMIT;
