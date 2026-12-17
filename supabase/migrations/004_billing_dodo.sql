-- =============================================================================
-- Migration 004: Dodo Payments Billing Columns
-- Note: Direct UPDATE on public.barbershops is already revoked from
-- anon/authenticated in 003_security_rls.sql (only profile columns are granted),
-- so dodo_customer_id and dodo_subscription_id can only be updated by service_role.
-- =============================================================================

alter table public.barbershops
  add column if not exists dodo_customer_id text,
  add column if not exists dodo_subscription_id text;

create index if not exists barbershops_dodo_customer_id_idx
  on public.barbershops (dodo_customer_id)
  where dodo_customer_id is not null;

create index if not exists barbershops_dodo_subscription_id_idx
  on public.barbershops (dodo_subscription_id)
  where dodo_subscription_id is not null;
