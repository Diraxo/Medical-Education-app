-- Note, Bookmark, Certificate, Review (src/types/entities.ts). Notes/
-- Bookmarks/Certificates are strict owner-only; Reviews are the one table
-- here with public SELECT alongside owner-only writes.

create table notes (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id),
  course_id         uuid not null references courses(id),
  module_id         uuid not null references modules(id),
  lesson_id         uuid not null references lessons(id),
  timestamp_seconds int not null default 0,
  body              text not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index notes_user_id_idx on notes(user_id);
create index notes_course_id_idx on notes(course_id);

create trigger notes_set_updated_at
  before update on notes for each row execute function set_updated_at();

create table bookmarks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id),
  target_type  bookmark_target_type not null,
  target_id    uuid not null,
  -- Absent for targets not scoped to a course (e.g. a standalone QBank question).
  course_id    uuid references courses(id),
  created_at   timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

create index bookmarks_user_id_idx on bookmarks(user_id);

-- Bookmark.targetType/targetId is polymorphic — validated at write time
-- instead of a native FK, same pattern as purchases.item_type/item_id.
create or replace function validate_bookmark_target()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  case new.target_type
    when 'lesson' then
      if not exists (select 1 from lessons where id = new.target_id) then
        raise exception 'bookmarks.target_id % is not a lesson', new.target_id;
      end if;
    when 'resource' then
      if not exists (select 1 from resources where id = new.target_id) then
        raise exception 'bookmarks.target_id % is not a resource', new.target_id;
      end if;
    when 'question' then
      if not exists (select 1 from questions where id = new.target_id) then
        raise exception 'bookmarks.target_id % is not a question', new.target_id;
      end if;
    when 'course' then
      if not exists (select 1 from courses where id = new.target_id) then
        raise exception 'bookmarks.target_id % is not a course', new.target_id;
      end if;
  end case;
  return new;
end;
$$;

create trigger bookmarks_validate_target
  before insert or update on bookmarks
  for each row execute function validate_bookmark_target();

create table certificates (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id),
  course_id           uuid not null references courses(id),
  instructor_id       uuid not null references profiles(id),
  certificate_number  text not null unique,
  issued_at           timestamptz not null default now(),
  -- Placeholder for a future verification-page URL encoded in a QR code.
  verification_url    text not null
);

create index certificates_user_id_idx on certificates(user_id);

create table reviews (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id),
  course_id             uuid not null references courses(id),
  rating                smallint not null check (rating between 1 and 5),
  body                  text not null default '',
  is_verified_enrollment boolean not null default false,
  created_at            timestamptz not null default now(),
  unique (user_id, course_id)
);

create index reviews_course_id_idx on reviews(course_id);

-- A review is only "verified" if the author actually has course access at
-- write time — never trust a client-supplied flag here.
create or replace function set_review_verified_enrollment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.is_verified_enrollment := has_course_access(new.course_id);
  return new;
end;
$$;

create trigger reviews_set_verified_enrollment
  before insert or update on reviews
  for each row execute function set_review_verified_enrollment();

alter table notes enable row level security;
alter table bookmarks enable row level security;
alter table certificates enable row level security;
alter table reviews enable row level security;

create policy notes_owner on notes
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

create policy bookmarks_owner on bookmarks
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

-- certificates: owner (and admin) can read; only service_role/admin issues
-- them — no user INSERT/UPDATE/DELETE policy.
create policy certificates_select on certificates
  for select using (user_id = auth.uid() or is_admin());

create policy certificates_admin_write on certificates
  for insert with check (is_admin());

create policy certificates_admin_update on certificates
  for update using (is_admin()) with check (is_admin());

-- reviews: public read, author-only write.
create policy reviews_select on reviews for select using (true);

create policy reviews_insert on reviews
  for insert with check (user_id = auth.uid());

create policy reviews_update on reviews
  for update using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());
