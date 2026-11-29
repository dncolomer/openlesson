-- Drop leftover Stripe, WorkOS, and credits-only billing objects.
-- Protocol runs are covered by the hosted platform fee (or self-host).
-- Idempotent so a second apply is a no-op.
BEGIN;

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
  return new;
end;
$$;

DROP POLICY IF EXISTS "Users can read own credit ledger" ON public.credit_ledger;
DROP TABLE IF EXISTS public.credit_ledger CASCADE;
DROP TABLE IF EXISTS public.pending_checkouts CASCADE;

ALTER TABLE public.organizations
  DROP COLUMN IF EXISTS stripe_customer_id,
  DROP COLUMN IF EXISTS workos_organization_id;

ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS stripe_customer_id,
  DROP COLUMN IF EXISTS credit_balance,
  DROP COLUMN IF EXISTS workos_user_id;

DROP INDEX IF EXISTS public.organizations_workos_organization_id_uidx;
DROP INDEX IF EXISTS public.profiles_workos_user_id_uidx;

COMMIT;
