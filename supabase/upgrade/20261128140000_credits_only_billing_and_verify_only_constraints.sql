-- Move billing to credits-only (drop legacy subscription/plan/token-tier columns)
-- and narrow embedding_models.family CHECK constraint to 'verify' only.
-- Leaves vendor-named xai_* columns untouched.
BEGIN;

-- 1. Update profile triggers before dropping legacy profile billing columns.
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_privileged_profile_escalation() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
declare
  jwt_role text;
begin
  jwt_role := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    auth.jwt() ->> 'role',
    ''
  );

  if jwt_role = 'service_role'
     or current_user in ('postgres', 'supabase_admin', 'supabase_auth_admin') then
    return new;
  end if;

  if new.is_admin is distinct from old.is_admin then
    raise exception 'Cannot modify is_admin';
  end if;
  if new.is_org_admin is distinct from old.is_org_admin then
    raise exception 'Cannot modify is_org_admin';
  end if;
  if new.organization_id is distinct from old.organization_id then
    raise exception 'Cannot modify organization_id';
  end if;
  if new.stripe_customer_id is distinct from old.stripe_customer_id then
    raise exception 'Cannot modify stripe_customer_id';
  end if;
  if new.credit_balance is distinct from old.credit_balance then
    raise exception 'Cannot modify credit_balance';
  end if;
  return new;
end;
$$;

-- 2. Drop legacy token-tier indexes and retired subscription/plan columns on profiles.
DROP INDEX IF EXISTS public.idx_profiles_token_tier;
DROP INDEX IF EXISTS public.idx_profiles_token_expiry;

ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS plan,
  DROP COLUMN IF EXISTS subscription_status,
  DROP COLUMN IF EXISTS current_period_end,
  DROP COLUMN IF EXISTS extra_lessons,
  DROP COLUMN IF EXISTS extra_workspaces,
  DROP COLUMN IF EXISTS stripe_subscription_id,
  DROP COLUMN IF EXISTS token_tier,
  DROP COLUMN IF EXISTS token_validated_at,
  DROP COLUMN IF EXISTS token_validity_expires_at;

-- 3. Drop retired subscription/plan columns on organizations.
DROP INDEX IF EXISTS public.idx_organizations_plan;

ALTER TABLE public.organizations
  DROP CONSTRAINT IF EXISTS organizations_billing_mode_check,
  DROP COLUMN IF EXISTS billing_mode,
  DROP COLUMN IF EXISTS plan,
  DROP COLUMN IF EXISTS subscription_status,
  DROP COLUMN IF EXISTS current_period_end,
  DROP COLUMN IF EXISTS extra_lessons,
  DROP COLUMN IF EXISTS stripe_subscription_id;

-- 4. Delete any remaining non-verify rows and narrow embedding_models.family CHECK to 'verify' only.
DELETE FROM public.session_embeddings WHERE flow_kind <> 'verify';
DELETE FROM public.sessions WHERE kind <> 'verify';
DELETE FROM public.embedding_models WHERE family <> 'verify';

ALTER TABLE public.embedding_models
  DROP CONSTRAINT IF EXISTS embedding_models_family_check,
  ADD CONSTRAINT embedding_models_family_check CHECK ((family = 'verify'::text));

COMMIT;
