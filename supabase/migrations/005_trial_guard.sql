-- Prevent multiple free trials per business in Dodo Payments
ALTER TABLE public.barbershops
  ADD COLUMN IF NOT EXISTS has_used_trial boolean NOT NULL DEFAULT false;

-- Mark existing businesses that already had an active, canceled, or past_due subscription
UPDATE public.barbershops
SET has_used_trial = true
WHERE subscription_status IN ('active', 'canceled', 'past_due');

-- Prevent authenticated/anon clients from tampering with has_used_trial directly
REVOKE UPDATE (has_used_trial) ON public.barbershops FROM anon, authenticated;
