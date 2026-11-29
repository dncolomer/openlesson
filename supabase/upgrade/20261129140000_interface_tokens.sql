-- Short-lived opaque tokens for /prepare/{token} and /preview/{token}.
-- Service-role only (RLS on, no client policies).
-- Idempotent so baseline+upgrade dumps match a clean baseline.
BEGIN;

CREATE TABLE IF NOT EXISTS public.interface_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    kind text NOT NULL,
    organization_id uuid NOT NULL,
    protocol_id uuid,
    protocol_setting_id uuid,
    token_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_by_api_key_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT interface_tokens_kind_check CHECK (
      (kind = ANY (ARRAY['prepare_board'::text, 'settings_preview'::text]))
    )
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'interface_tokens_pkey'
  ) THEN
    ALTER TABLE ONLY public.interface_tokens
      ADD CONSTRAINT interface_tokens_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'interface_tokens_token_hash_key'
  ) THEN
    ALTER TABLE ONLY public.interface_tokens
      ADD CONSTRAINT interface_tokens_token_hash_key UNIQUE (token_hash);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'interface_tokens_organization_id_fkey'
  ) THEN
    ALTER TABLE ONLY public.interface_tokens
      ADD CONSTRAINT interface_tokens_organization_id_fkey
      FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'interface_tokens_protocol_id_fkey'
  ) THEN
    ALTER TABLE ONLY public.interface_tokens
      ADD CONSTRAINT interface_tokens_protocol_id_fkey
      FOREIGN KEY (protocol_id) REFERENCES public.verify_flows(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'interface_tokens_protocol_setting_id_fkey'
  ) THEN
    ALTER TABLE ONLY public.interface_tokens
      ADD CONSTRAINT interface_tokens_protocol_setting_id_fkey
      FOREIGN KEY (protocol_setting_id) REFERENCES public.protocol_settings(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'interface_tokens_created_by_api_key_id_fkey'
  ) THEN
    ALTER TABLE ONLY public.interface_tokens
      ADD CONSTRAINT interface_tokens_created_by_api_key_id_fkey
      FOREIGN KEY (created_by_api_key_id) REFERENCES public.agent_api_keys(id) ON DELETE SET NULL;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_interface_tokens_token_hash
  ON public.interface_tokens USING btree (token_hash);
CREATE INDEX IF NOT EXISTS idx_interface_tokens_org
  ON public.interface_tokens USING btree (organization_id);
CREATE INDEX IF NOT EXISTS idx_interface_tokens_expires
  ON public.interface_tokens USING btree (expires_at);

COMMENT ON TABLE public.interface_tokens IS
  'Opaque prepare-board and settings-preview URLs. Hash only. Service-role only.';

ALTER TABLE public.interface_tokens ENABLE ROW LEVEL SECURITY;

COMMIT;
