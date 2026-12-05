-- =====================================================================
-- Arogya Sakhi - Supabase (PostgreSQL) schema
-- Run in Supabase SQL Editor. Re-runnable: drops and recreates tables.
-- Synthetic/demo data only. Risk thresholds live in app config, not here.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- clean start (rollback = re-run this file) ----------
drop table if exists audit_logs, consents, referrals, growth_records, children,
  anc_visits, pregnancies, beneficiaries, schemes, profiles cascade;

-- =====================================================================
-- 1. TABLES
-- =====================================================================

-- profiles: one row per auth user (id = auth.users.id)
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        text not null default 'beneficiary'
              check (role in ('beneficiary','field_worker','admin')),
  worker_type text check (worker_type in ('ASHA','AWW','ANM')),
  area_code   text,
  language    text not null default 'te' check (language in ('te','en')),
  created_at  timestamptz not null default now()
);

-- beneficiaries
-- NOTE: area_code added (not in the doc table list) so RLS can restrict
-- workers by area. Set it from the registering worker's area.
create table beneficiaries (
  id                 uuid primary key default gen_random_uuid(),
  profile_id         uuid references profiles(id) on delete set null,
  registered_by      uuid references profiles(id),
  assigned_worker_id uuid references profiles(id),
  name               text not null,
  dob                date,
  category           text not null
                     check (category in ('pregnant','lactating','adolescent','woman')),
  village            text,
  mandal             text,
  habitation_type    text check (habitation_type in ('tribal','rural','urban')),
  phone              text,
  area_code          text,
  created_at         timestamptz not null default now()
);

create table pregnancies (
  id           uuid primary key default gen_random_uuid(),
  beneficiary_id uuid not null references beneficiaries(id) on delete cascade,
  lmp_date     date,
  edd          date,
  gravida      int,
  status       text not null default 'active'
               check (status in ('active','delivered','closed')),
  risk_flag    text not null default 'none'
               check (risk_flag in ('none','review','urgent')),
  risk_reason  text,
  created_at   timestamptz not null default now()
);

create table anc_visits (
  id            uuid primary key default gen_random_uuid(),
  pregnancy_id  uuid not null references pregnancies(id) on delete cascade,
  due_date      date not null,
  visit_date    date,
  status        text not null default 'due'
                check (status in ('due','done','missed')),
  hb_value      numeric(4,1),
  bp_systolic   int,
  bp_diastolic  int,
  weight_kg     numeric(5,1),
  ifa_given     boolean default false,
  recorded_by   uuid references profiles(id)
);

create table children (
  id                uuid primary key default gen_random_uuid(),
  mother_id         uuid not null references beneficiaries(id) on delete cascade,
  name              text not null,
  dob               date not null,
  sex               text check (sex in ('M','F','O')),
  anganwadi_centre  text
);

create table growth_records (
  id           uuid primary key default gen_random_uuid(),
  child_id     uuid not null references children(id) on delete cascade,
  measured_on  date not null,
  weight_kg    numeric(5,2),
  height_cm    numeric(5,1),
  muac_cm      numeric(4,1),
  flag         text not null default 'none'
               check (flag in ('none','review','urgent')),
  recorded_by  uuid references profiles(id)
);

create table schemes (
  id                 uuid primary key default gen_random_uuid(),
  name_en            text not null,
  name_te            text,
  category           text,
  summary_en         text,
  summary_te         text,
  eligibility_notes  text,
  documents_needed   text,
  official_source_url text,
  last_verified_on   date,
  verified_by        text
);

create table referrals (
  id             uuid primary key default gen_random_uuid(),
  beneficiary_id uuid not null references beneficiaries(id) on delete cascade,
  source         text not null check (source in ('risk_flag','emergency','worker')),
  reason         text,
  assigned_to    uuid references profiles(id),
  status         text not null default 'open'
                 check (status in ('open','in_progress','closed')),
  created_at     timestamptz not null default now(),
  closed_at      timestamptz
);

create table consents (
  id             uuid primary key default gen_random_uuid(),
  beneficiary_id uuid not null references beneficiaries(id) on delete cascade,
  purpose        text not null,
  given_by       text not null default 'self',   -- self / parent / guardian
  language       text check (language in ('te','en')),
  given_at       timestamptz not null default now(),
  withdrawn_at   timestamptz
);

create table audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references profiles(id),
  action      text not null,
  table_name  text,
  record_id   uuid,
  logged_at   timestamptz not null default now()
);

-- ---------- indexes ----------
create index on beneficiaries (assigned_worker_id);
create index on beneficiaries (profile_id);
create index on beneficiaries (area_code);
create index on pregnancies (beneficiary_id);
create index on anc_visits (pregnancy_id, due_date);
create index on children (mother_id);
create index on growth_records (child_id, measured_on);
create index on referrals (beneficiary_id, status);
create index on consents (beneficiary_id);
create index on audit_logs (actor_id, logged_at desc);

-- =====================================================================
-- 2. HELPER FUNCTIONS (SECURITY DEFINER avoids RLS recursion)
-- =====================================================================

create or replace function app_role() returns text
language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

create or replace function app_area() returns text
language sql stable security definer set search_path = public as
$$ select area_code from profiles where id = auth.uid() $$;

-- Can the current user see this beneficiary's data?
-- Beneficiary: own record. Field worker: assigned, registered by them, or same area.
-- Admin: NO row access (aggregated only, see admin_summary()).
create or replace function can_access_beneficiary(b uuid) returns boolean
language sql stable security definer set search_path = public as
$$
  select exists (
    select 1 from beneficiaries x
    where x.id = b
      and (
        x.profile_id = auth.uid()
        or (app_role() = 'field_worker' and (
              x.assigned_worker_id = auth.uid()
           or x.registered_by = auth.uid()
           or (x.area_code is not null and x.area_code = app_area())
        ))
      )
  )
$$;

-- Consent must exist (and not be withdrawn) before clinical records are created
create or replace function has_consent(b uuid) returns boolean
language sql stable security definer set search_path = public as
$$
  select exists (
    select 1 from consents c
    where c.beneficiary_id = b and c.withdrawn_at is null
  )
$$;

-- Auto-create profile on signup. Role is ALWAYS 'beneficiary' here;
-- admins/workers are promoted manually by the DB owner (never trust client metadata).
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  insert into profiles (id, full_name, phone, language)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    coalesce(new.raw_user_meta_data->>'language','te')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Generic audit trigger for sensitive writes
create or replace function log_audit() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  insert into audit_logs (actor_id, action, table_name, record_id)
  values (auth.uid(), tg_op, tg_table_name,
          coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id'))::uuid);
  return coalesce(new, old);
end;
$$;

create trigger audit_beneficiaries after insert or update or delete on beneficiaries
  for each row execute function log_audit();
create trigger audit_pregnancies after insert or update or delete on pregnancies
  for each row execute function log_audit();
create trigger audit_anc_visits after insert or update or delete on anc_visits
  for each row execute function log_audit();
create trigger audit_growth after insert or update or delete on growth_records
  for each row execute function log_audit();
create trigger audit_referrals after insert or update or delete on referrals
  for each row execute function log_audit();
create trigger audit_consents after insert or update or delete on consents
  for each row execute function log_audit();

-- Aggregated, anonymised dashboard numbers (admin/supervisor only)
create or replace function admin_summary() returns json
language plpgsql stable security definer set search_path = public as
$$
begin
  if app_role() <> 'admin' then
    raise exception 'not allowed';
  end if;
  return json_build_object(
    'beneficiaries',      (select count(*) from beneficiaries),
    'active_pregnancies', (select count(*) from pregnancies where status = 'active'),
    'flagged_pregnancies',(select count(*) from pregnancies where risk_flag <> 'none' and status = 'active'),
    'missed_anc_visits',  (select count(*) from anc_visits where status = 'missed'),
    'children',           (select count(*) from children),
    'flagged_children',   (select count(distinct child_id) from growth_records where flag <> 'none'),
    'open_referrals',     (select count(*) from referrals where status <> 'closed')
  );
end;
$$;

-- =====================================================================
-- 3. ROW LEVEL SECURITY
-- =====================================================================

alter table profiles        enable row level security;
alter table beneficiaries   enable row level security;
alter table pregnancies     enable row level security;
alter table anc_visits      enable row level security;
alter table children        enable row level security;
alter table growth_records  enable row level security;
alter table schemes         enable row level security;
alter table referrals       enable row level security;
alter table consents        enable row level security;
alter table audit_logs      enable row level security;

-- profiles
create policy profiles_select_own on profiles for select
  using (id = auth.uid());
create policy profiles_select_worker_area on profiles for select
  using (app_role() = 'field_worker' and area_code = app_area());
create policy profiles_update_own on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = app_role());  -- cannot change own role

-- beneficiaries
create policy ben_select on beneficiaries for select
  using (can_access_beneficiary(id));
create policy ben_insert on beneficiaries for insert
  with check (
    (app_role() = 'beneficiary' and profile_id = auth.uid())
    or (app_role() = 'field_worker' and registered_by = auth.uid())
  );
create policy ben_update on beneficiaries for update
  using (can_access_beneficiary(id)) with check (can_access_beneficiary(id));

-- consents (beneficiary/worker can create; withdrawal = update)
create policy consent_select on consents for select
  using (can_access_beneficiary(beneficiary_id));
create policy consent_insert on consents for insert
  with check (can_access_beneficiary(beneficiary_id));
create policy consent_update on consents for update
  using (can_access_beneficiary(beneficiary_id));

-- pregnancies (consent required to create)
create policy preg_select on pregnancies for select
  using (can_access_beneficiary(beneficiary_id));
create policy preg_insert on pregnancies for insert
  with check (can_access_beneficiary(beneficiary_id) and has_consent(beneficiary_id));
create policy preg_update on pregnancies for update
  using (app_role() = 'field_worker' and can_access_beneficiary(beneficiary_id));

-- anc_visits (workers write, beneficiary reads own)
create policy anc_select on anc_visits for select
  using (exists (select 1 from pregnancies p
                 where p.id = pregnancy_id and can_access_beneficiary(p.beneficiary_id)));
create policy anc_insert on anc_visits for insert
  with check (app_role() = 'field_worker' and exists (
    select 1 from pregnancies p
    where p.id = pregnancy_id and can_access_beneficiary(p.beneficiary_id)));
create policy anc_update on anc_visits for update
  using (app_role() = 'field_worker' and exists (
    select 1 from pregnancies p
    where p.id = pregnancy_id and can_access_beneficiary(p.beneficiary_id)));

-- children (parent = mother's account; consent required)
create policy child_select on children for select
  using (can_access_beneficiary(mother_id));
create policy child_insert on children for insert
  with check (can_access_beneficiary(mother_id) and has_consent(mother_id));
create policy child_update on children for update
  using (can_access_beneficiary(mother_id));

-- growth_records (workers write, parent reads)
create policy growth_select on growth_records for select
  using (exists (select 1 from children c
                 where c.id = child_id and can_access_beneficiary(c.mother_id)));
create policy growth_insert on growth_records for insert
  with check (app_role() = 'field_worker' and exists (
    select 1 from children c
    where c.id = child_id and can_access_beneficiary(c.mother_id)));
create policy growth_update on growth_records for update
  using (app_role() = 'field_worker' and exists (
    select 1 from children c
    where c.id = child_id and can_access_beneficiary(c.mother_id)));

-- schemes: everyone reads; only admin writes
create policy schemes_read on schemes for select using (true);
create policy schemes_admin_write on schemes for all
  using (app_role() = 'admin') with check (app_role() = 'admin');

-- referrals: anyone with access to the beneficiary can create; workers update
create policy ref_select on referrals for select
  using (can_access_beneficiary(beneficiary_id) or assigned_to = auth.uid());
create policy ref_insert on referrals for insert
  with check (can_access_beneficiary(beneficiary_id));
create policy ref_update on referrals for update
  using (app_role() = 'field_worker'
         and (assigned_to = auth.uid() or can_access_beneficiary(beneficiary_id)));

-- audit_logs: admin reads; inserts happen via SECURITY DEFINER trigger
create policy audit_admin_read on audit_logs for select
  using (app_role() = 'admin');
-- (no insert/update/delete policy => clients cannot tamper with logs)

-- =====================================================================
-- 4. HOW TO PROMOTE A USER (run manually after they sign up)
-- =====================================================================
-- update profiles set role='field_worker', worker_type='ASHA', area_code='DEMO-01'
--   where id = '<auth-user-uuid>';
-- update profiles set role='admin' where id = '<auth-user-uuid>';
