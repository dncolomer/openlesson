-- Integration interfaces: durable signed launches, outbound webhooks,
-- delivery status, frame-ancestor allowlist, and org-scoped row access.
-- Service role bypasses RLS, so existing server handlers keep working.

CREATE TABLE IF NOT EXISTS public.signed_launch_tokens (
  jti text PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  role text NOT NULL,
  external_user_id text NOT NULL,
  external_context_id text NOT NULL,
  activity_id uuid,
  return_url text,
  webhook_url text,
  webhook_secret text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS signed_launch_tokens_org_idx
  ON public.signed_launch_tokens (organization_id, expires_at);

CREATE TABLE IF NOT EXISTS public.outbound_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  event text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  url text NOT NULL,
  secret text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_status_code integer,
  last_error text,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT outbound_webhook_events_status_check
    CHECK (status = ANY (ARRAY['pending'::text, 'delivered'::text, 'failed'::text]))
);

CREATE INDEX IF NOT EXISTS outbound_webhook_events_due_idx
  ON public.outbound_webhook_events (next_attempt_at)
  WHERE status = 'pending';

ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS delivery_status jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.organization_frame_ancestors (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  origin text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, origin)
);

ALTER TABLE public.signed_launch_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outbound_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_frame_ancestors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Org members read signed launches" ON public.signed_launch_tokens;
CREATE POLICY "Org members read signed launches"
  ON public.signed_launch_tokens FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.organization_members m
    WHERE m.user_id = auth.uid() AND m.organization_id = signed_launch_tokens.organization_id
  ));

DROP POLICY IF EXISTS "Org members read webhook events" ON public.outbound_webhook_events;
CREATE POLICY "Org members read webhook events"
  ON public.outbound_webhook_events FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.organization_members m
    WHERE m.user_id = auth.uid() AND m.organization_id = outbound_webhook_events.organization_id
  ));

DROP POLICY IF EXISTS "Org members read frame ancestors" ON public.organization_frame_ancestors;
CREATE POLICY "Org members read frame ancestors"
  ON public.organization_frame_ancestors FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.organization_members m
    WHERE m.user_id = auth.uid() AND m.organization_id = organization_frame_ancestors.organization_id
  ));

DROP POLICY IF EXISTS "Org members can view verification flows" ON public.verify_flows;
CREATE POLICY "Org members can view verification flows"
  ON public.verify_flows FOR SELECT
  USING (
    organization_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid() AND m.organization_id = verify_flows.organization_id
    )
  );

DROP POLICY IF EXISTS "Org members can view knowledge regions" ON public.knowledge_regions;
CREATE POLICY "Org members can view knowledge regions"
  ON public.knowledge_regions FOR SELECT
  USING (
    organization_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid() AND m.organization_id = knowledge_regions.organization_id
    )
  );

DROP POLICY IF EXISTS "Org members can view session embeddings" ON public.session_embeddings;
CREATE POLICY "Org members can view session embeddings"
  ON public.session_embeddings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.verify_flows f
      JOIN public.organization_members m ON m.organization_id = f.organization_id
      WHERE m.user_id = auth.uid() AND f.id::text = session_embeddings.flow_id
    )
    OR EXISTS (
      SELECT 1 FROM public.sessions s
      JOIN public.organization_members m ON m.organization_id = s.organization_id
      WHERE m.user_id = auth.uid() AND s.id = session_embeddings.session_id
    )
  );

DROP POLICY IF EXISTS "Authenticated users can upload org logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update org logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete org logos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload org aesthetics" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update org aesthetics" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete org aesthetics" ON storage.objects;

CREATE POLICY "Org members upload own org logos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'org-logos'
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid()
        AND storage.objects.name LIKE (m.organization_id::text || '/%')
    )
  );

CREATE POLICY "Org members update own org logos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'org-logos'
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid()
        AND storage.objects.name LIKE (m.organization_id::text || '/%')
    )
  );

CREATE POLICY "Org members delete own org logos"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'org-logos'
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid()
        AND storage.objects.name LIKE (m.organization_id::text || '/%')
    )
  );

CREATE POLICY "Org members upload own org aesthetics"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'org-aesthetics'
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid()
        AND storage.objects.name LIKE (m.organization_id::text || '/%')
    )
  );

CREATE POLICY "Org members update own org aesthetics"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'org-aesthetics'
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid()
        AND storage.objects.name LIKE (m.organization_id::text || '/%')
    )
  );

CREATE POLICY "Org members delete own org aesthetics"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'org-aesthetics'
    AND EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = auth.uid()
        AND storage.objects.name LIKE (m.organization_id::text || '/%')
    )
  );

GRANT ALL ON TABLE public.signed_launch_tokens TO service_role;
GRANT ALL ON TABLE public.outbound_webhook_events TO service_role;
GRANT ALL ON TABLE public.organization_frame_ancestors TO service_role;
GRANT SELECT ON TABLE public.signed_launch_tokens TO authenticated;
GRANT SELECT ON TABLE public.outbound_webhook_events TO authenticated;
GRANT SELECT ON TABLE public.organization_frame_ancestors TO authenticated;
