BEGIN;

ALTER TABLE public.verify_flows
  ADD COLUMN IF NOT EXISTS commands jsonb;

COMMENT ON COLUMN public.verify_flows.commands IS
  'Optional Extended Commands for the learner side panel. JSON { commands, sidePanel }. Null or empty means the protocol behaves as today. Invocations are recorded, never graded.';

COMMIT;
