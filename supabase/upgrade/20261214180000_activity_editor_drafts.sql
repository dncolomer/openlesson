-- Short-lived activity editor drafts shared by the editor tab and canvas tabs.
-- Service-role only (RLS on, no client policies).
BEGIN;

CREATE TABLE IF NOT EXISTS public.activity_editor_drafts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    token_hash text NOT NULL,
    payload jsonb NOT NULL,
    organization_id uuid,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'activity_editor_drafts_pkey'
  ) THEN
    ALTER TABLE ONLY public.activity_editor_drafts
      ADD CONSTRAINT activity_editor_drafts_pkey PRIMARY KEY (id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'activity_editor_drafts_token_hash_key'
  ) THEN
    ALTER TABLE ONLY public.activity_editor_drafts
      ADD CONSTRAINT activity_editor_drafts_token_hash_key UNIQUE (token_hash);
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_activity_editor_drafts_token_hash
  ON public.activity_editor_drafts USING btree (token_hash);
CREATE INDEX IF NOT EXISTS idx_activity_editor_drafts_expires
  ON public.activity_editor_drafts USING btree (expires_at);

COMMENT ON TABLE public.activity_editor_drafts IS
  'Opaque activity-editor drafts for the editor and canvas tabs. Hash only. Service-role only.';

ALTER TABLE public.activity_editor_drafts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.activity_editor_drafts FROM PUBLIC;
REVOKE ALL ON TABLE public.activity_editor_drafts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.activity_editor_drafts TO service_role;

COMMIT;
