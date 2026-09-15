-- Identity: profiles (shared base row for every auth.users identity, role-tagged)
-- plus a thin instructor_profiles extension. See src/types/entities.ts BaseUser/
-- Student/Instructor and src/store/authStore.ts (today only Student is wired
-- through client auth, but the schema supports every role from day one).

create table profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         user_role not null default 'student',
  full_name    text not null default '',
  avatar_url   text,
  email        text,
  phone        text,
  country      text,
  city         text,
  languages    text[],
  bio          text,
  streak_days  int not null default 0,
  xp           int not null default 0,
  level        int not null default 1,
  onboarding_completed_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on column profiles.streak_days is
  'Snapshot only. Canonical streak is computed from activity tables (see StreakRepository / src/utils/streak.ts) — never read this column as the source of truth.';

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

-- instructor-only fields, kept off the shared row so it stays lean for the
-- (much more common) student case.
create table instructor_profiles (
  id             uuid primary key references profiles(id) on delete cascade,
  bio            text not null default '',
  expertise      text[] not null default '{}',
  qualifications text[] not null default '{}',
  social_links   jsonb,
  rating         numeric(3, 2) not null default 0,
  student_count  int not null default 0,
  status         instructor_status not null default 'pending',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on column instructor_profiles.rating is 'Trigger-maintained from reviews on this instructor''s courses (see 018_computed_views.sql).';
comment on column instructor_profiles.student_count is 'Trigger-maintained from enrollments on this instructor''s courses (see 018_computed_views.sql).';

create trigger instructor_profiles_set_updated_at
  before update on instructor_profiles
  for each row execute function set_updated_at();

-- Auto-provision a profile row the moment an auth.users row exists, so every
-- later FK to profiles(id)/auth.users(id) always has a target.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Role-escalation guard: a user may update their own profile, but never their
-- own `role` — only an admin can promote/demote.
create or replace function protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role and not is_admin() then
    raise exception 'only an admin can change a profile''s role';
  end if;
  return new;
end;
$$;

-- Self-approval guard: an instructor may edit their own bio/expertise/etc,
-- but never their own moderation status.
create or replace function protect_instructor_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and not is_admin() then
    raise exception 'only an admin can change an instructor''s status';
  end if;
  return new;
end;
$$;

-- Role helper functions. STABLE + SECURITY DEFINER with a pinned search_path
-- so they can be safely referenced from every RLS policy from here on.
create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('admin', 'super_admin')
  );
$$;

create or replace function is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'super_admin'
  );
$$;

create or replace function is_instructor()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'instructor'
  );
$$;

-- Defined here (before `courses` exists) as a forward declaration is not
-- possible in SQL; recreated in 004_course_hierarchy.sql once `courses`
-- exists. Kept as a comment marker only — see that migration.

alter table profiles enable row level security;
alter table instructor_profiles enable row level security;

create trigger profiles_protect_role
  before update on profiles
  for each row execute function protect_profile_role();

create trigger instructor_profiles_protect_status
  before update on instructor_profiles
  for each row execute function protect_instructor_status();

-- profiles: a user always sees their own row; instructor/admin rows are
-- public (needed for "taught by" / instructor pages); a plain student row is
-- otherwise private.
create policy profiles_select on profiles
  for select
  using (
    id = auth.uid()
    or is_admin()
    or role in ('instructor', 'admin', 'super_admin')
  );

create policy profiles_update_self on profiles
  for update
  using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());

-- instructor_profiles: catalog data, public read.
create policy instructor_profiles_select on instructor_profiles
  for select
  using (true);

create policy instructor_profiles_upsert_self on instructor_profiles
  for insert
  with check (id = auth.uid() or is_admin());

create policy instructor_profiles_update_self on instructor_profiles
  for update
  using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());
