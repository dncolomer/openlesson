-- Drop unused per-organization OpenRouter key storage.
-- Hosted simulations use the embeddings host's key. Idempotent.
BEGIN;

ALTER TABLE public.organizations
  DROP COLUMN IF EXISTS openrouter_api_key_ciphertext,
  DROP COLUMN IF EXISTS openrouter_api_key_last_four;

COMMIT;
