-- =============================================================================
-- Migration 003: Production Security Hardening (RLS, Billing Column Protection,
-- and Zero-PII Public Availability RPC)
-- Note: In Komervia v2, the businesses table is `public.barbershops`.
-- =============================================================================

-- 1. Ensure RLS is enabled on all core tables
-- -----------------------------------------------------------------------------

alter table public.barbershops enable row level security;
alter table public.services enable row level security;
alter table public.staff_members enable row level security;
alter table public.appointments enable row level security;
alter table public.blocked_slots enable row level security;

-- 2. Strict policies on public.barbershops (businesses)
-- -----------------------------------------------------------------------------

drop policy if exists "Public read access on barbershops" on public.barbershops;
drop policy if exists "Owner full access on barbershops" on public.barbershops;
drop policy if exists "Owner insert on barbershops" on public.barbershops;
drop policy if exists "Owner update on barbershops" on public.barbershops;
drop policy if exists "Owner delete on barbershops" on public.barbershops;

create policy "Public read access on barbershops"
  on public.barbershops
  for select
  to anon, authenticated
  using (true);

create policy "Owner insert on barbershops"
  on public.barbershops
  for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and subscription_status = 'trialing'
    and polar_customer_id is null
    and polar_subscription_id is null
  );

create policy "Owner update on barbershops"
  on public.barbershops
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Owner delete on barbershops"
  on public.barbershops
  for delete
  to authenticated
  using ((select auth.uid()) = id);

-- Revoke direct UPDATE on billing columns from anon/authenticated;
-- only service_role (Polar webhook) may modify subscription/billing fields.
revoke update on public.barbershops from anon, authenticated;
grant update (
  name,
  slug,
  whatsapp_phone,
  business_type,
  description,
  accent_color,
  logo_url,
  open_time,
  close_time
) on public.barbershops to authenticated;

-- 3. Strict policies on services, staff_members, and blocked_slots
-- -----------------------------------------------------------------------------

drop policy if exists "Public read access on services" on public.services;
drop policy if exists "Owner full access on services" on public.services;

create policy "Public read access on services"
  on public.services
  for select
  to anon, authenticated
  using (true);

create policy "Owner full access on services"
  on public.services
  for all
  to authenticated
  using ((select auth.uid()) = barbershop_id)
  with check ((select auth.uid()) = barbershop_id);

drop policy if exists "Public read access on active staff_members" on public.staff_members;
drop policy if exists "Owner full access on staff_members" on public.staff_members;

create policy "Public read access on active staff_members"
  on public.staff_members
  for select
  to anon, authenticated
  using (active = true);

create policy "Owner full access on staff_members"
  on public.staff_members
  for all
  to authenticated
  using ((select auth.uid()) = business_id)
  with check ((select auth.uid()) = business_id);

drop policy if exists "Public read access on blocked_slots" on public.blocked_slots;
drop policy if exists "Owner full access on blocked_slots" on public.blocked_slots;

create policy "Public read access on blocked_slots"
  on public.blocked_slots
  for select
  to anon, authenticated
  using (true);

create policy "Owner full access on blocked_slots"
  on public.blocked_slots
  for all
  to authenticated
  using ((select auth.uid()) = barbershop_id)
  with check ((select auth.uid()) = barbershop_id);

-- 4. Strict policies on appointments (NO public SELECT — protects client PII)
-- -----------------------------------------------------------------------------

drop policy if exists "Public read access on appointments" on public.appointments;
drop policy if exists "Public insert access on appointments" on public.appointments;
drop policy if exists "Public validated insert on appointments" on public.appointments;
drop policy if exists "Owner full access on appointments" on public.appointments;

create policy "Owner full access on appointments"
  on public.appointments
  for all
  to authenticated
  using ((select auth.uid()) = barbershop_id)
  with check ((select auth.uid()) = barbershop_id);

create policy "Public validated insert on appointments"
  on public.appointments
  for insert
  to anon, authenticated
  with check (
    length(trim(client_name)) > 0
    and length(trim(client_phone)) >= 7
    and status = 'confirmed'
    and end_time > start_time
    and (appointment_date + start_time) > (now() at time zone 'America/Santo_Domingo')
  );

-- 5. Zero-PII SECURITY DEFINER RPCs for public availability calculation
-- -----------------------------------------------------------------------------

create or replace function public.get_booked_slots(
  p_business_id uuid,
  p_date date
)
returns table (
  start_time time,
  end_time time,
  staff_id uuid
)
language sql
security definer
set search_path = ''
as $$
  select a.start_time, a.end_time, a.staff_id
  from public.appointments a
  where a.barbershop_id = p_business_id
    and a.appointment_date = p_date
    and a.status = 'confirmed'
  order by a.start_time asc;
$$;

revoke all on function public.get_booked_slots(uuid, date) from public;
grant execute on function public.get_booked_slots(uuid, date) to anon, authenticated;

create or replace function public.get_booked_slots_range(
  p_business_id uuid,
  p_start_date date,
  p_end_date date
)
returns table (
  appointment_date date,
  start_time time,
  end_time time,
  staff_id uuid
)
language sql
security definer
set search_path = ''
as $$
  select a.appointment_date, a.start_time, a.end_time, a.staff_id
  from public.appointments a
  where a.barbershop_id = p_business_id
    and a.appointment_date >= p_start_date
    and a.appointment_date <= p_end_date
    and a.status = 'confirmed'
  order by a.appointment_date asc, a.start_time asc;
$$;

revoke all on function public.get_booked_slots_range(uuid, date, date) from public;
grant execute on function public.get_booked_slots_range(uuid, date, date) to anon, authenticated;
