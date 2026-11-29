-- Org Path embeddings keys (emb_). Hash + sealed plaintext. Monthly usage cap.
-- Service-role only (RLS on, no client policies).
-- Idempotent so baseline+upgrade dumps match a clean baseline.
BEGIN;

CREATE TABLE IF NOT EXISTS public.embeddings_api_keys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    key_hash text NOT NULL,
    key_prefix text DEFAULT 'emb_'::text NOT NULL,
    last_four text NOT NULL,
    key_ciphertext text NOT NULL,
    monthly_limit integer DEFAULT 100000 NOT NULL,
    period_start timestamp with time zone DEFAULT now() NOT NULL,
    period_used integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT embeddings_api_keys_monthly_limit_check CHECK ((monthly_limit >= 0)),
    CONSTRAINT embeddings_api_keys_period_used_check CHECK ((period_used >= 0))
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'embeddings_api_keys_pkey'
  ) THEN
    ALTER TABLE ONLY public.embeddings_api_keys
      ADD CONSTRAINT embeddings_api_keys_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'embeddings_api_keys_key_hash_key'
  ) THEN
    ALTER TABLE ONLY public.embeddings_api_keys
      ADD CONSTRAINT embeddings_api_keys_key_hash_key UNIQUE (key_hash);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'embeddings_api_keys_organization_id_fkey'
  ) THEN
    ALTER TABLE ONLY public.embeddings_api_keys
      ADD CONSTRAINT embeddings_api_keys_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_embeddings_api_keys_key_hash
  ON public.embeddings_api_keys USING btree (key_hash);
CREATE INDEX IF NOT EXISTS idx_embeddings_api_keys_org
  ON public.embeddings_api_keys USING btree (organization_id);

COMMENT ON TABLE public.embeddings_api_keys IS
  'Org Path embeddings keys (emb_). Hash + sealed plaintext. Monthly usage cap. Service-role only.';

ALTER TABLE public.embeddings_api_keys ENABLE ROW LEVEL SECURITY;

COMMIT;
