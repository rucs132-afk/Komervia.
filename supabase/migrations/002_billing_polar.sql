-- =============================================================================
-- Migration 002: Polar.sh Subscription Billing Columns
-- Note: In Komervia v2, the businesses table is `public.barbershops`.
-- =============================================================================

alter table public.barbershops
  add column if not exists subscription_status text not null default 'trialing'
    check (subscription_status in ('trialing', 'active', 'past_due', 'canceled')),
  add column if not exists trial_ends_at timestamptz not null default (now() + interval '14 days'),
  add column if not exists polar_customer_id text,
  add column if not exists polar_subscription_id text;

update public.barbershops
set trial_ends_at = coalesce(created_at, now()) + interval '14 days'
where trial_ends_at is null;

create index if not exists barbershops_polar_customer_id_idx
  on public.barbershops (polar_customer_id)
  where polar_customer_id is not null;

create index if not exists barbershops_polar_subscription_id_idx
  on public.barbershops (polar_subscription_id)
  where polar_subscription_id is not null;
