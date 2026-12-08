-- Trippo Database Schema & Atomic RPC Functions
-- Execute this entire script in your Supabase SQL Editor to provision the database in one paste.

create extension if not exists "uuid-ossp";

-- ============================================================================
-- 1. CORE TABLES
-- ============================================================================

create table if not exists app_profiles (
  id uuid primary key default uuid_generate_v4(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  display_name text not null,
  mobile_no text unique,
  email text,
  location text,
  avatar_data text,
  theme_pref text not null default 'light' check (theme_pref in ('light', 'dark')),
  language_pref text not null default 'en',
  notification_pref text not null default 'allow' check (notification_pref in ('allow', 'mute')),
  upi_id text,
  upi_number text,
  upi_qr_data text,
  bank_account_name text,
  bank_name text,
  bank_account_number text,
  bank_ifsc text,
  auth_provider text not null default 'mobile' check (auth_provider in ('mobile', 'google', 'email')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent profile column upgrades if upgrading from an earlier 001 schema
alter table app_profiles add column if not exists location text;
alter table app_profiles add column if not exists avatar_data text;
alter table app_profiles add column if not exists theme_pref text not null default 'light';
alter table app_profiles add column if not exists language_pref text not null default 'en';
alter table app_profiles add column if not exists notification_pref text not null default 'allow';
alter table app_profiles add column if not exists upi_number text;
alter table app_profiles add column if not exists upi_qr_data text;
alter table app_profiles add column if not exists bank_account_name text;
alter table app_profiles add column if not exists bank_name text;
alter table app_profiles add column if not exists bank_account_number text;
alter table app_profiles add column if not exists bank_ifsc text;

create table if not exists trips (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  origin text not null,
  destination text not null,
  start_date date not null,
  end_date date not null,
  base_currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  join_code text unique not null,
  status text not null default 'active' check (status in ('active', 'closed')),
  is_demo boolean not null default false,
  created_by uuid references auth.users(id),
  owner_profile_id uuid references app_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists trip_members (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  user_id uuid references auth.users(id), -- nullable for demo/mobile personas
  profile_id uuid references app_profiles(id) on delete set null,
  display_name text not null,
  email text,
  mobile_no text,
  upi_id text,
  upi_number text,
  upi_qr_data text,
  bank_account_name text,
  bank_name text,
  bank_account_number text,
  bank_ifsc text,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  left_at timestamptz, -- null means still active on trip
  is_active boolean not null default true,
  unique (trip_id, user_id),
  unique (trip_id, profile_id)
);

-- Idempotent trip_members column upgrades
alter table trip_members add column if not exists upi_number text;
alter table trip_members add column if not exists upi_qr_data text;
alter table trip_members add column if not exists bank_account_name text;
alter table trip_members add column if not exists bank_name text;
alter table trip_members add column if not exists bank_account_number text;
alter table trip_members add column if not exists bank_ifsc text;

create table if not exists route_stops (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  name text not null,
  stop_order integer not null, -- 0 = origin, 1..n-1 = intermediate, n = destination
  travel_mode_from_prev text check (
    travel_mode_from_prev in ('car', 'bus', 'train', 'flight', 'bike', 'walking')
    or travel_mode_from_prev is null
  ),
  arrival_at timestamptz,
  departure_at timestamptz,
  duration_hours numeric(6,2),
  notes text,
  lat double precision,
  lng double precision,
  updated_at timestamptz not null default now()
);

create table if not exists expenses (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  title text not null,
  amount_minor integer not null check (amount_minor > 0), -- stored in paise/cents
  category text not null check (category in ('stay', 'food', 'transport', 'activities', 'shopping', 'other')),
  expense_date timestamptz not null,
  paid_by_member_id uuid not null references trip_members(id),
  split_type text not null check (split_type in ('equal', 'exact', 'shares', 'percent')),
  is_fixed_cost boolean not null default false,
  override_ineligible boolean not null default false,
  created_by_member_id uuid references trip_members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists expense_splits (
  id uuid primary key default uuid_generate_v4(),
  expense_id uuid not null references expenses(id) on delete cascade,
  member_id uuid not null references trip_members(id) on delete cascade,
  share_minor integer not null check (share_minor >= 0),
  unique (expense_id, member_id)
);

create table if not exists trip_activities (
  id uuid primary key default uuid_generate_v4(),
  trip_id uuid not null references trips(id) on delete cascade,
  actor_name text not null,
  action text not null,
  created_at timestamptz not null default now()
);

-- Idempotent column & constraint upgrades if upgrading from an earlier 001 schema
alter table trips add column if not exists owner_profile_id uuid references app_profiles(id) on delete set null;
alter table trips add column if not exists timezone text not null default 'Asia/Kolkata';
alter table trip_members add column if not exists profile_id uuid references app_profiles(id) on delete set null;
alter table trip_members add column if not exists mobile_no text;
alter table trip_members add column if not exists upi_number text;
alter table trip_members add column if not exists upi_qr_data text;

do $$
begin
  alter table expenses drop constraint if exists expenses_split_type_check;
  alter table expenses add constraint expenses_split_type_check
    check (split_type in ('equal', 'exact', 'shares', 'percent'));
exception when others then
  null;
end $$;

-- Server-side lock on closed trips (still permits [Settlement] payments & reopening)
create or replace function block_if_closed() returns trigger as $$
declare
  v_status text;
begin
  select status into v_status from trips where id = coalesce(new.trip_id, old.trip_id);
  if v_status = 'closed' then
    if tg_table_name = 'expenses' and coalesce(new.title, old.title, '') like '[Settlement] %' then
      return coalesce(new, old);
    end if;
    raise exception 'Trip is closed. Reopen trip to modify expenses or stops.';
  end if;
  return coalesce(new, old);
end;
$$ language plpgsql;

drop trigger if exists expenses_lock on expenses;
create trigger expenses_lock before insert or update or delete on expenses
  for each row execute function block_if_closed();

drop trigger if exists route_stops_lock on route_stops;
create trigger route_stops_lock before insert or update or delete on route_stops
  for each row execute function block_if_closed();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'trip_members_trip_id_profile_id_key'
  ) then
    alter table trip_members add constraint trip_members_trip_id_profile_id_key unique (trip_id, profile_id);
  end if;
end $$;

-- Indexes for fast queries
create index if not exists idx_app_profiles_mobile on app_profiles(mobile_no);
create index if not exists idx_app_profiles_auth_user on app_profiles(auth_user_id);
create index if not exists idx_trip_members_trip on trip_members(trip_id);
create index if not exists idx_trip_members_user on trip_members(user_id);
create index if not exists idx_trip_members_profile on trip_members(profile_id);
create index if not exists idx_route_stops_trip_order on route_stops(trip_id, stop_order);
create index if not exists idx_expenses_trip_date on expenses(trip_id, expense_date desc);
create index if not exists idx_expense_splits_expense on expense_splits(expense_id);
create index if not exists idx_expense_splits_member on expense_splits(member_id);
create index if not exists idx_trip_activities_trip on trip_activities(trip_id, created_at desc);

-- ============================================================================
-- 2. REALTIME PUBLICATION
-- ============================================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'trips'
  ) then
    alter publication supabase_realtime add table trips, trip_members, route_stops, expenses, expense_splits, trip_activities;
  end if;
exception when others then
  null;
end $$;

-- ============================================================================
-- 3. ROW-LEVEL SECURITY (RLS)
-- ============================================================================

alter table app_profiles enable row level security;
alter table trips enable row level security;
alter table trip_members enable row level security;
alter table route_stops enable row level security;
alter table expenses enable row level security;
alter table expense_splits enable row level security;
alter table trip_activities enable row level security;

drop policy if exists "app_profiles_select_own" on app_profiles;
create policy "app_profiles_select_own" on app_profiles for select
  using (auth.uid() = auth_user_id);

drop policy if exists "app_profiles_upsert_own" on app_profiles;
create policy "app_profiles_upsert_own" on app_profiles for all
  using (auth.uid() = auth_user_id)
  with check (auth.uid() = auth_user_id);

create or replace function is_trip_accessible_for(target_trip_id uuid, p_profile_id uuid default null)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from trips t
    where t.id = target_trip_id
      and (
        t.is_demo = true
        or (auth.uid() is not null and t.created_by = auth.uid())
        or (p_profile_id is not null and t.owner_profile_id = p_profile_id)
        or exists (
          select 1 from trip_members tm
          where tm.trip_id = target_trip_id
            and (
              (auth.uid() is not null and tm.user_id = auth.uid())
              or (p_profile_id is not null and tm.profile_id = p_profile_id)
            )
        )
      )
  );
$$;

create or replace function is_trip_accessible(target_trip_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select is_trip_accessible_for(target_trip_id, null);
$$;

create or replace function is_trip_admin_for(target_trip_id uuid, p_profile_id uuid default null)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from trips t
    where t.id = target_trip_id
      and (
        t.is_demo = true
        or (auth.uid() is not null and t.created_by = auth.uid())
        or (p_profile_id is not null and t.owner_profile_id = p_profile_id)
        or exists (
          select 1 from trip_members tm
          where tm.trip_id = target_trip_id
            and tm.role = 'admin'
            and (
              (auth.uid() is not null and tm.user_id = auth.uid())
              or (p_profile_id is not null and tm.profile_id = p_profile_id)
            )
        )
      )
  );
$$;

-- Trips policies
drop policy if exists "trips_select" on trips;
create policy "trips_select" on trips for select
  using (is_demo = true or created_by = auth.uid() or is_trip_accessible(id));

drop policy if exists "trips_insert" on trips;
create policy "trips_insert" on trips for insert
  with check (is_demo = true or auth.uid() is not null);

drop policy if exists "trips_update" on trips;
create policy "trips_update" on trips for update
  using (is_trip_accessible(id))
  with check (is_demo = true or is_trip_accessible(id));

drop policy if exists "trips_delete" on trips;
create policy "trips_delete" on trips for delete
  using (is_demo = true or created_by = auth.uid());

-- Trip members policies
drop policy if exists "trip_members_all" on trip_members;
create policy "trip_members_all" on trip_members for all
  using (is_trip_accessible(trip_id))
  with check (is_trip_accessible(trip_id));

-- Route stops policies
drop policy if exists "route_stops_all" on route_stops;
create policy "route_stops_all" on route_stops for all
  using (is_trip_accessible(trip_id))
  with check (is_trip_accessible(trip_id));

-- Expenses policies
drop policy if exists "expenses_all" on expenses;
create policy "expenses_all" on expenses for all
  using (is_trip_accessible(trip_id))
  with check (is_trip_accessible(trip_id));

-- Expense splits policies
drop policy if exists "expense_splits_all" on expense_splits;
create policy "expense_splits_all" on expense_splits for all
  using (
    exists (
      select 1 from expenses e
      where e.id = expense_splits.expense_id
        and is_trip_accessible(e.trip_id)
    )
  )
  with check (
    exists (
      select 1 from expenses e
      where e.id = expense_splits.expense_id
        and is_trip_accessible(e.trip_id)
    )
  );

-- Trip activities policies
drop policy if exists "trip_activities_all" on trip_activities;
create policy "trip_activities_all" on trip_activities for all
  using (is_trip_accessible(trip_id))
  with check (is_trip_accessible(trip_id));

-- ============================================================================
-- 4. AUTH PROFILE & ATOMIC TRIP RPC FUNCTIONS
-- ============================================================================

-- Drop legacy overloaded signatures if upgrading from an earlier schema paste
drop function if exists create_trip_with_route(text, text, text, date, date, text, text, text, text, text, text);
drop function if exists join_trip_by_code(text, text, text, text);
drop function if exists insert_route_stop_at(uuid, integer, text, text, timestamptz, timestamptz, numeric, text, double precision, double precision, text);
drop function if exists reorder_route_stops(uuid, uuid[], text);
drop function if exists delete_route_stop_and_reindex(uuid, uuid, text);
drop function if exists upsert_expense_with_splits(uuid, uuid, text, integer, text, timestamptz, uuid, text, boolean, boolean, uuid, jsonb, text);

-- Sign in or register with simple Name + Mobile Number (no OTP)
create or replace function signin_with_mobile(
  p_display_name text,
  p_mobile_no text,
  p_upi_id text default null
)
returns app_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean_mobile text := regexp_replace(trim(p_mobile_no), '[^0-9+]', '', 'g');
  v_clean_name text := trim(p_display_name);
  v_profile app_profiles%rowtype;
begin
  if length(v_clean_name) < 1 then
    raise exception 'Display name is required';
  end if;
  if length(v_clean_mobile) < 7 then
    raise exception 'Please enter a valid mobile number';
  end if;

  select * into v_profile from app_profiles where mobile_no = v_clean_mobile;

  if found then
    update app_profiles
    set display_name = v_clean_name,
        upi_id = coalesce(nullif(trim(p_upi_id), ''), upi_id),
        updated_at = now()
    where id = v_profile.id
    returning * into v_profile;
    return v_profile;
  end if;

  insert into app_profiles (display_name, mobile_no, upi_id, auth_provider)
  values (v_clean_name, v_clean_mobile, nullif(trim(p_upi_id), ''), 'mobile')
  returning * into v_profile;

  return v_profile;
end;
$$;

-- Update full user profile (name, missing email/mobile, location, theme/language/notifications, UPI & bank details)
create or replace function update_app_profile_rpc(
  p_profile_id uuid,
  p_patch jsonb
)
returns app_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing app_profiles%rowtype;
  v_updated app_profiles%rowtype;
  v_clean_mobile text;
begin
  select * into v_existing
  from app_profiles
  where id = p_profile_id
     or (v_uid is not null and auth_user_id = v_uid)
  limit 1;

  if not found then
    raise exception 'Profile not found';
  end if;

  if p_patch ? 'mobile_no' then
    v_clean_mobile := nullif(regexp_replace(trim(coalesce(p_patch->>'mobile_no', '')), '[^0-9+]', '', 'g'), '');
  else
    v_clean_mobile := v_existing.mobile_no;
  end if;

  update app_profiles
  set display_name = coalesce(nullif(trim(p_patch->>'display_name'), ''), display_name),
      email = case when p_patch ? 'email' then nullif(trim(coalesce(p_patch->>'email', '')), '') else email end,
      mobile_no = v_clean_mobile,
      location = case when p_patch ? 'location' then nullif(trim(coalesce(p_patch->>'location', '')), '') else location end,
      avatar_data = case when p_patch ? 'avatar_data' then nullif(p_patch->>'avatar_data', '') else avatar_data end,
      theme_pref = coalesce(nullif(p_patch->>'theme_pref', ''), theme_pref),
      language_pref = coalesce(nullif(p_patch->>'language_pref', ''), language_pref),
      notification_pref = coalesce(nullif(p_patch->>'notification_pref', ''), notification_pref),
      upi_id = case when p_patch ? 'upi_id' then nullif(trim(coalesce(p_patch->>'upi_id', '')), '') else upi_id end,
      upi_number = case when p_patch ? 'upi_number' then nullif(trim(coalesce(p_patch->>'upi_number', '')), '') else upi_number end,
      upi_qr_data = case when p_patch ? 'upi_qr_data' then nullif(p_patch->>'upi_qr_data', '') else upi_qr_data end,
      bank_account_name = case when p_patch ? 'bank_account_name' then nullif(trim(coalesce(p_patch->>'bank_account_name', '')), '') else bank_account_name end,
      bank_name = case when p_patch ? 'bank_name' then nullif(trim(coalesce(p_patch->>'bank_name', '')), '') else bank_name end,
      bank_account_number = case when p_patch ? 'bank_account_number' then nullif(trim(coalesce(p_patch->>'bank_account_number', '')), '') else bank_account_number end,
      bank_ifsc = case when p_patch ? 'bank_ifsc' then upper(nullif(trim(coalesce(p_patch->>'bank_ifsc', '')), '')) else bank_ifsc end,
      updated_at = now()
  where id = v_existing.id
  returning * into v_updated;

  -- Sync identity, UPI & bank payout details across existing trip memberships
  update trip_members
  set display_name = v_updated.display_name,
      email = coalesce(v_updated.email, email),
      mobile_no = coalesce(v_updated.mobile_no, mobile_no),
      upi_id = coalesce(v_updated.upi_id, upi_id),
      upi_number = coalesce(v_updated.upi_number, upi_number),
      upi_qr_data = coalesce(v_updated.upi_qr_data, upi_qr_data),
      bank_account_name = coalesce(v_updated.bank_account_name, bank_account_name),
      bank_name = coalesce(v_updated.bank_name, bank_name),
      bank_account_number = coalesce(v_updated.bank_account_number, bank_account_number),
      bank_ifsc = coalesce(v_updated.bank_ifsc, bank_ifsc)
  where profile_id = v_updated.id
     or (v_updated.auth_user_id is not null and user_id = v_updated.auth_user_id);

  return v_updated;
end;
$$;

-- Sync authenticated Google/Gmail or Email Supabase user into app_profiles
create or replace function sync_auth_profile(
  p_display_name text default null,
  p_upi_id text default null
)
returns app_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_user_email text;
  v_meta_name text;
  v_provider text;
  v_profile app_profiles%rowtype;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select email,
         coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', raw_user_meta_data->>'display_name', split_part(email, '@', 1)),
         case when coalesce(raw_app_meta_data->>'provider', '') = 'google' then 'google' else 'email' end
  into v_user_email, v_meta_name, v_provider
  from auth.users
  where id = v_uid;

  insert into app_profiles (auth_user_id, display_name, email, upi_id, auth_provider)
  values (
    v_uid,
    coalesce(nullif(trim(p_display_name), ''), v_meta_name, 'Traveller'),
    v_user_email,
    nullif(trim(p_upi_id), ''),
    v_provider
  )
  on conflict (auth_user_id) do update
  set display_name = coalesce(nullif(trim(p_display_name), ''), app_profiles.display_name),
      email = coalesce(v_user_email, app_profiles.email),
      upi_id = coalesce(nullif(trim(p_upi_id), ''), app_profiles.upi_id),
      updated_at = now()
  returning * into v_profile;

  return v_profile;
end;
$$;

-- Update full user profile (name, missing email/mobile, location, theme/language/notifications, UPI & bank details)
create or replace function update_app_profile_rpc(
  p_profile_id uuid,
  p_patch jsonb
)
returns app_profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing app_profiles%rowtype;
  v_updated app_profiles%rowtype;
  v_clean_mobile text;
begin
  select * into v_existing
  from app_profiles
  where id = p_profile_id
     or (v_uid is not null and auth_user_id = v_uid)
  limit 1;

  if not found then
    raise exception 'Profile not found';
  end if;

  if p_patch ? 'mobile_no' then
    v_clean_mobile := nullif(regexp_replace(trim(coalesce(p_patch->>'mobile_no', '')), '[^0-9+]', '', 'g'), '');
  else
    v_clean_mobile := v_existing.mobile_no;
  end if;

  update app_profiles
  set display_name = coalesce(nullif(trim(p_patch->>'display_name'), ''), display_name),
      email = case when p_patch ? 'email' then nullif(trim(coalesce(p_patch->>'email', '')), '') else email end,
      mobile_no = v_clean_mobile,
      location = case when p_patch ? 'location' then nullif(trim(coalesce(p_patch->>'location', '')), '') else location end,
      avatar_data = case when p_patch ? 'avatar_data' then nullif(p_patch->>'avatar_data', '') else avatar_data end,
      theme_pref = coalesce(nullif(p_patch->>'theme_pref', ''), theme_pref),
      language_pref = coalesce(nullif(p_patch->>'language_pref', ''), language_pref),
      notification_pref = coalesce(nullif(p_patch->>'notification_pref', ''), notification_pref),
      upi_id = case when p_patch ? 'upi_id' then nullif(trim(coalesce(p_patch->>'upi_id', '')), '') else upi_id end,
      upi_number = case when p_patch ? 'upi_number' then nullif(trim(coalesce(p_patch->>'upi_number', '')), '') else upi_number end,
      upi_qr_data = case when p_patch ? 'upi_qr_data' then nullif(p_patch->>'upi_qr_data', '') else upi_qr_data end,
      bank_account_name = case when p_patch ? 'bank_account_name' then nullif(trim(coalesce(p_patch->>'bank_account_name', '')), '') else bank_account_name end,
      bank_name = case when p_patch ? 'bank_name' then nullif(trim(coalesce(p_patch->>'bank_name', '')), '') else bank_name end,
      bank_account_number = case when p_patch ? 'bank_account_number' then nullif(trim(coalesce(p_patch->>'bank_account_number', '')), '') else bank_account_number end,
      bank_ifsc = case when p_patch ? 'bank_ifsc' then upper(nullif(trim(coalesce(p_patch->>'bank_ifsc', '')), '')) else bank_ifsc end,
      updated_at = now()
  where id = v_existing.id
  returning * into v_updated;

  -- Sync identity, UPI & bank payout details across existing trip memberships
  update trip_members
  set display_name = v_updated.display_name,
      email = coalesce(v_updated.email, email),
      mobile_no = coalesce(v_updated.mobile_no, mobile_no),
      upi_id = coalesce(v_updated.upi_id, upi_id),
      upi_number = coalesce(v_updated.upi_number, upi_number),
      upi_qr_data = coalesce(v_updated.upi_qr_data, upi_qr_data),
      bank_account_name = coalesce(v_updated.bank_account_name, bank_account_name),
      bank_name = coalesce(v_updated.bank_name, bank_name),
      bank_account_number = coalesce(v_updated.bank_account_number, bank_account_number),
      bank_ifsc = coalesce(v_updated.bank_ifsc, bank_ifsc)
  where profile_id = v_updated.id
     or (v_updated.auth_user_id is not null and user_id = v_updated.auth_user_id);

  return v_updated;
end;
$$;

-- List trips accessible for a signed-in user (by auth.uid() or mobile profile_id)
create or replace function list_trips_for_profile(p_profile_id uuid default null)
returns setof trips
language sql
security definer
stable
set search_path = public
as $$
  select t.*
  from trips t
  where is_trip_accessible_for(t.id, p_profile_id)
  order by t.updated_at desc;
$$;

-- Fetch trip summary by invite code safely (so invite preview works before joining)
create or replace function find_trip_by_join_code_rpc(p_join_code text)
returns setof trips
language sql
security definer
stable
set search_path = public
as $$
  select * from trips where upper(join_code) = upper(trim(p_join_code)) limit 1;
$$;

-- Fetch full trip bundle for either authenticated or mobile-profile members
create or replace function get_trip_bundle_rpc(
  p_trip_id uuid,
  p_profile_id uuid default null
)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_trip trips%rowtype;
  v_members jsonb;
  v_stops jsonb;
  v_expenses jsonb;
  v_activities jsonb;
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    return null;
  end if;

  select * into v_trip from trips where id = p_trip_id;
  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(m order by m.joined_at asc), '[]'::jsonb)
  into v_members
  from trip_members m where m.trip_id = p_trip_id;

  select coalesce(jsonb_agg(s order by s.stop_order asc), '[]'::jsonb)
  into v_stops
  from route_stops s where s.trip_id = p_trip_id;

  select coalesce(jsonb_agg(
    to_jsonb(e) || jsonb_build_object(
      'splits', coalesce((
        select jsonb_agg(es)
        from expense_splits es
        where es.expense_id = e.id
      ), '[]'::jsonb)
    )
    order by e.expense_date desc
  ), '[]'::jsonb)
  into v_expenses
  from expenses e where e.trip_id = p_trip_id;

  select coalesce(jsonb_agg(a order by a.created_at desc), '[]'::jsonb)
  into v_activities
  from (
    select * from trip_activities where trip_id = p_trip_id order by created_at desc limit 50
  ) a;

  return jsonb_build_object(
    'trip', to_jsonb(v_trip),
    'members', v_members,
    'stops', v_stops,
    'expenses', v_expenses,
    'activities', v_activities
  );
end;
$$;

-- Create a trip with Origin & Destination stops and Admin member atomically
create or replace function create_trip_with_route(
  p_name text,
  p_origin text,
  p_destination text,
  p_start_date date,
  p_end_date date,
  p_base_currency text,
  p_join_code text,
  p_creator_name text,
  p_creator_email text default null,
  p_creator_upi text default null,
  p_travel_mode text default 'train',
  p_profile_id uuid default null,
  p_creator_mobile text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip_id uuid;
  v_uid uuid := auth.uid();
  v_valid_profile_id uuid := null;
  v_upi_number text := null;
  v_upi_qr text := null;
  v_bank_account_name text := null;
  v_bank_name text := null;
  v_bank_account_number text := null;
  v_bank_ifsc text := null;
begin
  if p_profile_id is not null then
    select id, upi_number, upi_qr_data, bank_account_name, bank_name, bank_account_number, bank_ifsc
    into v_valid_profile_id, v_upi_number, v_upi_qr, v_bank_account_name, v_bank_name, v_bank_account_number, v_bank_ifsc
    from app_profiles where id = p_profile_id;
  end if;

  if v_uid is null and v_valid_profile_id is null then
    raise exception 'Please sign in first to create a persistent trip';
  end if;

  insert into trips (name, origin, destination, start_date, end_date, base_currency, join_code, created_by, owner_profile_id)
  values (p_name, p_origin, p_destination, p_start_date, p_end_date, coalesce(p_base_currency, 'INR'), upper(p_join_code), v_uid, v_valid_profile_id)
  returning id into v_trip_id;

  insert into trip_members (
    trip_id, user_id, profile_id, display_name, email, mobile_no,
    upi_id, upi_number, upi_qr_data,
    bank_account_name, bank_name, bank_account_number, bank_ifsc,
    role, joined_at, is_active
  )
  values (
    v_trip_id, v_uid, v_valid_profile_id, p_creator_name, p_creator_email, p_creator_mobile,
    p_creator_upi, v_upi_number, v_upi_qr,
    v_bank_account_name, v_bank_name, v_bank_account_number, v_bank_ifsc,
    'admin', now(), true
  );

  insert into route_stops (trip_id, name, stop_order, travel_mode_from_prev, notes)
  values
    (v_trip_id, p_origin, 0, null, 'Starting point'),
    (v_trip_id, p_destination, 1, p_travel_mode, 'Final destination');

  insert into trip_activities (trip_id, actor_name, action)
  values (v_trip_id, p_creator_name, 'Created trip "' || p_name || '"');

  return v_trip_id;
end;
$$;

-- Join a trip via shareable join_code
create or replace function join_trip_by_code(
  p_join_code text,
  p_display_name text,
  p_email text default null,
  p_upi_id text default null,
  p_profile_id uuid default null,
  p_mobile_no text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip trips%rowtype;
  v_existing trip_members%rowtype;
  v_member trip_members%rowtype;
  v_uid uuid := auth.uid();
  v_valid_profile_id uuid := null;
  v_upi_number text := null;
  v_upi_qr text := null;
  v_bank_account_name text := null;
  v_bank_name text := null;
  v_bank_account_number text := null;
  v_bank_ifsc text := null;
begin
  select * into v_trip from trips where upper(join_code) = upper(trim(p_join_code));
  if not found then
    raise exception 'Trip not found for join code %', p_join_code;
  end if;
  if v_trip.status = 'closed' then
    raise exception 'This trip is closed and no longer accepts new members';
  end if;

  if p_profile_id is not null then
    select id, upi_number, upi_qr_data, bank_account_name, bank_name, bank_account_number, bank_ifsc
    into v_valid_profile_id, v_upi_number, v_upi_qr, v_bank_account_name, v_bank_name, v_bank_account_number, v_bank_ifsc
    from app_profiles where id = p_profile_id;
  end if;

  if v_uid is not null then
    select * into v_existing from trip_members where trip_id = v_trip.id and user_id = v_uid;
    if found then
      return jsonb_build_object('trip_id', v_trip.id, 'member_id', v_existing.id, 'already_member', true);
    end if;
  end if;

  if v_valid_profile_id is not null then
    select * into v_existing from trip_members where trip_id = v_trip.id and profile_id = v_valid_profile_id;
    if found then
      return jsonb_build_object('trip_id', v_trip.id, 'member_id', v_existing.id, 'already_member', true);
    end if;
  end if;

  insert into trip_members (
    trip_id, user_id, profile_id, display_name, email, mobile_no,
    upi_id, upi_number, upi_qr_data,
    bank_account_name, bank_name, bank_account_number, bank_ifsc,
    role, joined_at, is_active
  )
  values (
    v_trip.id, v_uid, v_valid_profile_id, trim(p_display_name), p_email, p_mobile_no,
    p_upi_id, v_upi_number, v_upi_qr,
    v_bank_account_name, v_bank_name, v_bank_account_number, v_bank_ifsc,
    'member', now(), true
  )
  returning * into v_member;

  insert into trip_activities (trip_id, actor_name, action)
  values (v_trip.id, trim(p_display_name), 'Joined the trip via invite code ' || v_trip.join_code);

  return jsonb_build_object('trip_id', v_trip.id, 'member_id', v_member.id, 'already_member', false);
end;
$$;

-- Atomically insert a stop after p_insert_after_order and shift subsequent stops
create or replace function insert_route_stop_at(
  p_trip_id uuid,
  p_insert_after_order integer,
  p_name text,
  p_travel_mode_from_prev text default 'car',
  p_arrival_at timestamptz default null,
  p_departure_at timestamptz default null,
  p_duration_hours numeric default null,
  p_notes text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_actor_name text default 'Member',
  p_profile_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_id uuid;
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized to modify this trip';
  end if;

  perform 1 from route_stops where trip_id = p_trip_id for update;

  update route_stops
  set stop_order = stop_order + 1,
      updated_at = now()
  where trip_id = p_trip_id
    and stop_order > p_insert_after_order;

  insert into route_stops (
    trip_id, name, stop_order, travel_mode_from_prev,
    arrival_at, departure_at, duration_hours, notes, lat, lng, updated_at
  )
  values (
    p_trip_id, p_name, p_insert_after_order + 1,
    case when p_insert_after_order + 1 = 0 then null else coalesce(p_travel_mode_from_prev, 'car') end,
    p_arrival_at, p_departure_at, p_duration_hours, p_notes, p_lat, p_lng, now()
  )
  returning id into v_new_id;

  update trips set updated_at = now() where id = p_trip_id;

  insert into trip_activities (trip_id, actor_name, action)
  values (p_trip_id, p_actor_name, 'Added stop "' || p_name || '"');

  return v_new_id;
end;
$$;

-- Atomically reorder route stops from an ordered array of stop IDs
create or replace function reorder_route_stops(
  p_trip_id uuid,
  p_ordered_stop_ids uuid[],
  p_actor_name text default 'Member',
  p_profile_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  i integer;
  v_count integer := array_length(p_ordered_stop_ids, 1);
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized to modify this trip';
  end if;

  perform 1 from route_stops where trip_id = p_trip_id for update;

  for i in 1..v_count loop
    update route_stops
    set stop_order = i - 1,
        travel_mode_from_prev = case when i = 1 then null else coalesce(travel_mode_from_prev, 'car') end,
        updated_at = now()
    where id = p_ordered_stop_ids[i]
      and trip_id = p_trip_id;
  end loop;

  update trips set updated_at = now() where id = p_trip_id;

  insert into trip_activities (trip_id, actor_name, action)
  values (p_trip_id, p_actor_name, 'Reordered route stops');
end;
$$;

-- Atomically delete a stop and re-index remaining stops
create or replace function delete_route_stop_and_reindex(
  p_trip_id uuid,
  p_stop_id uuid,
  p_actor_name text default 'Member',
  p_profile_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized to modify this trip';
  end if;

  perform 1 from route_stops where trip_id = p_trip_id for update;

  select name into v_name from route_stops where id = p_stop_id and trip_id = p_trip_id;
  delete from route_stops where id = p_stop_id and trip_id = p_trip_id;

  with reindexed as (
    select id, row_number() over (order by stop_order asc) - 1 as new_order
    from route_stops
    where trip_id = p_trip_id
  )
  update route_stops rs
  set stop_order = r.new_order,
      travel_mode_from_prev = case when r.new_order = 0 then null else coalesce(rs.travel_mode_from_prev, 'car') end,
      updated_at = now()
  from reindexed r
  where rs.id = r.id;

  update trips set updated_at = now() where id = p_trip_id;

  if v_name is not null then
    insert into trip_activities (trip_id, actor_name, action)
    values (p_trip_id, p_actor_name, 'Removed stop "' || v_name || '"');
  end if;
end;
$$;

-- Atomically upsert an expense and its exact/equal splits in one transaction
create or replace function upsert_expense_with_splits(
  p_expense_id uuid,
  p_trip_id uuid,
  p_title text,
  p_amount_minor integer,
  p_category text,
  p_expense_date timestamptz,
  p_paid_by_member_id uuid,
  p_split_type text,
  p_is_fixed_cost boolean,
  p_override_ineligible boolean,
  p_created_by_member_id uuid,
  p_splits jsonb,
  p_actor_name text default 'Member',
  p_profile_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expense_id uuid;
  v_split_sum integer;
  v_item jsonb;
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized to modify expenses on this trip';
  end if;
  if coalesce(p_override_ineligible, false) and not is_trip_admin_for(p_trip_id, p_profile_id) then
    raise exception 'Only trip admins can override eligibility rules';
  end if;

  if p_amount_minor <= 0 then
    raise exception 'Expense amount must be strictly positive';
  end if;

  select coalesce(sum((elem->>'share_minor')::integer), 0)
  into v_split_sum
  from jsonb_array_elements(p_splits) as elem;

  if v_split_sum <> p_amount_minor then
    raise exception 'Split shares sum (%) does not equal expense amount (%)', v_split_sum, p_amount_minor;
  end if;

  if p_expense_id is null then
    insert into expenses (
      trip_id, title, amount_minor, category, expense_date,
      paid_by_member_id, split_type, is_fixed_cost, override_ineligible, created_by_member_id
    )
    values (
      p_trip_id, p_title, p_amount_minor, p_category, p_expense_date,
      p_paid_by_member_id, p_split_type, p_is_fixed_cost, p_override_ineligible, p_created_by_member_id
    )
    returning id into v_expense_id;
  else
    update expenses
    set title = p_title,
        amount_minor = p_amount_minor,
        category = p_category,
        expense_date = p_expense_date,
        paid_by_member_id = p_paid_by_member_id,
        split_type = p_split_type,
        is_fixed_cost = p_is_fixed_cost,
        override_ineligible = p_override_ineligible,
        updated_at = now()
    where id = p_expense_id and trip_id = p_trip_id
    returning id into v_expense_id;

    delete from expense_splits where expense_id = v_expense_id;
  end if;

  for v_item in select * from jsonb_array_elements(p_splits) loop
    insert into expense_splits (expense_id, member_id, share_minor)
    values (v_expense_id, (v_item->>'member_id')::uuid, (v_item->>'share_minor')::integer);
  end loop;

  update trips set updated_at = now() where id = p_trip_id;

  insert into trip_activities (trip_id, actor_name, action)
  values (
    p_trip_id,
    p_actor_name,
    (case when p_expense_id is null then 'Added' else 'Updated' end) || ' expense "' || p_title || '"'
  );

  return v_expense_id;
end;
$$;

-- Helper mutation RPCs so mobile-profile users can also edit stops, members, status & delete expenses cleanly
create or replace function update_trip_status_rpc(
  p_trip_id uuid,
  p_status text,
  p_actor_name text default 'Admin',
  p_profile_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_trip_admin_for(p_trip_id, p_profile_id) then
    raise exception 'Only trip admins can close or reopen a trip';
  end if;
  update trips set status = p_status, updated_at = now() where id = p_trip_id;
  insert into trip_activities (trip_id, actor_name, action)
  values (
    p_trip_id,
    p_actor_name,
    case when p_status = 'closed' then 'Closed the trip and generated final settlement plan' else 'Reopened the trip for further edits' end
  );
end;
$$;

create or replace function update_route_stop_rpc(
  p_trip_id uuid,
  p_stop_id uuid,
  p_patch jsonb,
  p_actor_name text default 'Member',
  p_activity_label text default null,
  p_profile_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized';
  end if;

  update route_stops
  set name = coalesce(p_patch->>'name', name),
      travel_mode_from_prev = case when p_patch ? 'travel_mode_from_prev' then p_patch->>'travel_mode_from_prev' else travel_mode_from_prev end,
      arrival_at = case when p_patch ? 'arrival_at' then (p_patch->>'arrival_at')::timestamptz else arrival_at end,
      departure_at = case when p_patch ? 'departure_at' then (p_patch->>'departure_at')::timestamptz else departure_at end,
      duration_hours = case when p_patch ? 'duration_hours' then (p_patch->>'duration_hours')::numeric else duration_hours end,
      notes = case when p_patch ? 'notes' then p_patch->>'notes' else notes end,
      lat = case when p_patch ? 'lat' then (p_patch->>'lat')::double precision else lat end,
      lng = case when p_patch ? 'lng' then (p_patch->>'lng')::double precision else lng end,
      updated_at = now()
  where id = p_stop_id and trip_id = p_trip_id;

  update trips set updated_at = now() where id = p_trip_id;

  if p_activity_label is not null then
    insert into trip_activities (trip_id, actor_name, action)
    values (p_trip_id, p_actor_name, p_activity_label);
  end if;
end;
$$;

create or replace function add_trip_member_rpc(
  p_trip_id uuid,
  p_display_name text,
  p_upi_id text default null,
  p_role text default 'member',
  p_joined_at timestamptz default now(),
  p_actor_name text default 'Admin',
  p_profile_id uuid default null
)
returns trip_members
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member trip_members%rowtype;
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized';
  end if;

  insert into trip_members (trip_id, display_name, upi_id, role, joined_at, is_active)
  values (p_trip_id, trim(p_display_name), nullif(trim(p_upi_id), ''), coalesce(p_role, 'member'), coalesce(p_joined_at, now()), true)
  returning * into v_member;

  insert into trip_activities (trip_id, actor_name, action)
  values (p_trip_id, p_actor_name, 'Added ' || trim(p_display_name) || ' to the trip');

  return v_member;
end;
$$;

create or replace function update_trip_member_rpc(
  p_trip_id uuid,
  p_member_id uuid,
  p_patch jsonb,
  p_actor_name text default 'Admin',
  p_activity_label text default null,
  p_profile_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized';
  end if;
  if (p_patch ? 'role' or p_patch ? 'left_at' or p_patch ? 'is_active')
     and not is_trip_admin_for(p_trip_id, p_profile_id) then
    raise exception 'Only trip admins can change member roles or departure status';
  end if;

  update trip_members
  set role = coalesce(p_patch->>'role', role),
      left_at = case when p_patch ? 'left_at' then (p_patch->>'left_at')::timestamptz else left_at end,
      is_active = case when p_patch ? 'is_active' then (p_patch->>'is_active')::boolean else is_active end,
      upi_id = case when p_patch ? 'upi_id' then p_patch->>'upi_id' else upi_id end,
      upi_number = case when p_patch ? 'upi_number' then p_patch->>'upi_number' else upi_number end,
      upi_qr_data = case when p_patch ? 'upi_qr_data' then p_patch->>'upi_qr_data' else upi_qr_data end,
      bank_account_name = case when p_patch ? 'bank_account_name' then p_patch->>'bank_account_name' else bank_account_name end,
      bank_name = case when p_patch ? 'bank_name' then p_patch->>'bank_name' else bank_name end,
      bank_account_number = case when p_patch ? 'bank_account_number' then p_patch->>'bank_account_number' else bank_account_number end,
      bank_ifsc = case when p_patch ? 'bank_ifsc' then p_patch->>'bank_ifsc' else bank_ifsc end,
      joined_at = case when p_patch ? 'joined_at' then (p_patch->>'joined_at')::timestamptz else joined_at end,
      display_name = coalesce(p_patch->>'display_name', display_name)
  where id = p_member_id and trip_id = p_trip_id;

  if p_activity_label is not null then
    insert into trip_activities (trip_id, actor_name, action)
    values (p_trip_id, p_actor_name, p_activity_label);
  end if;
end;
$$;

create or replace function delete_expense_rpc(
  p_trip_id uuid,
  p_expense_id uuid,
  p_actor_name text default 'Member',
  p_profile_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_title text;
begin
  if not is_trip_accessible_for(p_trip_id, p_profile_id) then
    raise exception 'Not authorized';
  end if;

  select title into v_title from expenses where id = p_expense_id and trip_id = p_trip_id;
  delete from expenses where id = p_expense_id and trip_id = p_trip_id;

  update trips set updated_at = now() where id = p_trip_id;

  if v_title is not null then
    insert into trip_activities (trip_id, actor_name, action)
    values (p_trip_id, p_actor_name, 'Deleted expense "' || v_title || '"');
  end if;
end;
$$;

-- ============================================================================
-- 5. ROLE GRANTS FOR ANON & AUTHENTICATED (RLS ENFORCED ABOVE)
-- ============================================================================

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- Refresh PostgREST schema cache immediately so new RPCs work without delay
notify pgrst, 'reload schema';

-- RLS Verification Audit Query (must return 0 rows):
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' and rowsecurity = false;
