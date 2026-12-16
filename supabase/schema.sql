-- =============================================================================
-- Komervia v2 - Database Schema & Row Level Security (RLS)
-- =============================================================================

-- 1. Tables
-- -----------------------------------------------------------------------------

create table public.barbershops (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  slug text unique not null,
  whatsapp_phone text not null,
  business_type text default 'barberia',
  description text,
  accent_color text default '#18181B',
  logo_url text,
  open_time time default '09:00',
  close_time time default '20:00',
  subscription_status text not null default 'trialing' check (subscription_status in ('trialing', 'active', 'past_due', 'canceled')),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  polar_customer_id text,
  polar_subscription_id text,
  created_at timestamptz default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  barbershop_id uuid not null references public.barbershops (id) on delete cascade,
  name text not null,
  duration_minutes int not null check (duration_minutes % 15 = 0 and duration_minutes > 0),
  price_dop numeric not null,
  active boolean default true
);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.barbershops (id) on delete cascade,
  name text not null,
  role text,
  active boolean default true,
  created_at timestamptz default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  barbershop_id uuid not null references public.barbershops (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  staff_id uuid references public.staff_members (id) on delete set null,
  client_name text not null,
  client_phone text not null,
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  status text default 'confirmed',
  created_at timestamptz default now()
);

create table public.blocked_slots (
  id uuid primary key default gen_random_uuid(),
  barbershop_id uuid not null references public.barbershops (id) on delete cascade,
  staff_id uuid references public.staff_members (id) on delete set null,
  block_date date not null,
  start_time time not null,
  end_time time not null,
  reason text
);

-- 2. Foreign Key & RLS Indexes
-- -----------------------------------------------------------------------------

create index services_barbershop_id_idx on public.services (barbershop_id);
create index staff_members_business_id_idx on public.staff_members (business_id);
create index appointments_barbershop_date_idx on public.appointments (barbershop_id, appointment_date);
create index appointments_service_id_idx on public.appointments (service_id);
create index appointments_staff_id_idx on public.appointments (staff_id);
create index blocked_slots_barbershop_date_idx on public.blocked_slots (barbershop_id, block_date);
create index blocked_slots_staff_id_idx on public.blocked_slots (staff_id);

-- 3. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

alter table public.barbershops enable row level security;
alter table public.services enable row level security;
alter table public.staff_members enable row level security;
alter table public.appointments enable row level security;
alter table public.blocked_slots enable row level security;

-- barbershops policies
create policy "Public read access on barbershops"
  on public.barbershops
  for select
  to anon, authenticated
  using (true);

create policy "Owner full access on barbershops"
  on public.barbershops
  for all
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- services policies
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

-- staff_members policies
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

-- appointments policies
create policy "Public read access on appointments"
  on public.appointments
  for select
  to anon, authenticated
  using (true);

create policy "Public insert access on appointments"
  on public.appointments
  for insert
  to anon, authenticated
  with check (true);

create policy "Owner full access on appointments"
  on public.appointments
  for all
  to authenticated
  using ((select auth.uid()) = barbershop_id)
  with check ((select auth.uid()) = barbershop_id);

-- blocked_slots policies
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

-- 4. Storage: business-logos public bucket & RLS
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'business-logos',
  'business-logos',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public read access on business-logos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'business-logos');

create policy "Authenticated users can upload own business logo"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Authenticated users can update own business logo"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Authenticated users can delete own business logo"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'business-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
