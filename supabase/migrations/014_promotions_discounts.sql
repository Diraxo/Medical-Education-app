-- Discount, HomePromotion (src/types/entities.ts). Closes the
-- active_discount_id FKs left bare on courses/subjects/tests since those
-- tables were created before `discounts` existed.

create table discounts (
  id             uuid primary key default gen_random_uuid(),
  kind           discount_kind not null,
  -- 0-100, used when kind = 'percentage'. Applied independently to etb/usd —
  -- never a currency conversion.
  percent_value  numeric(5, 2) check (percent_value between 0 and 100),
  -- Independent ETB/USD amounts to subtract, used when kind = 'fixed'.
  fixed_value_etb numeric(12, 2) check (fixed_value_etb >= 0),
  fixed_value_usd numeric(12, 2) check (fixed_value_usd >= 0),
  start_date     timestamptz not null,
  end_date       timestamptz not null,
  usage_limit    int,
  usage_count    int not null default 0,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  check (
    (kind = 'percentage' and percent_value is not null)
    or (kind = 'fixed' and fixed_value_etb is not null and fixed_value_usd is not null)
  )
);

create table discount_courses (
  discount_id  uuid not null references discounts(id) on delete cascade,
  course_id    uuid not null references courses(id) on delete cascade,
  primary key (discount_id, course_id)
);

-- Optional — lets an admin-defined discount also target eligible Tests,
-- without a separate discount system.
create table discount_tests (
  discount_id  uuid not null references discounts(id) on delete cascade,
  test_id      uuid not null references tests(id) on delete cascade,
  primary key (discount_id, test_id)
);

alter table courses add constraint courses_active_discount_id_fkey
  foreign key (active_discount_id) references discounts(id);
alter table subjects add constraint subjects_active_discount_id_fkey
  foreign key (active_discount_id) references discounts(id);
alter table tests add constraint tests_active_discount_id_fkey
  foreign key (active_discount_id) references discounts(id);

create table home_promotions (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  subtitle      text not null default '',
  image_url     text not null,
  type          home_promotion_type not null,
  target_type   promotion_target_type not null default 'none',
  -- Absent iff target_type = 'none'.
  target_id     uuid,
  discount_id   uuid references discounts(id),
  start_date    timestamptz not null,
  end_date      timestamptz not null,
  is_active     boolean not null default true,
  priority      int not null default 0
);

-- Polymorphic target_type/target_id — validated at write time, same pattern
-- as purchases.item_type/item_id and bookmarks.target_type/target_id.
create or replace function validate_home_promotion_target()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  case new.target_type
    when 'course' then
      if not exists (select 1 from courses where id = new.target_id) then
        raise exception 'home_promotions.target_id % is not a course', new.target_id;
      end if;
    when 'subject' then
      if not exists (select 1 from subjects where id = new.target_id) then
        raise exception 'home_promotions.target_id % is not a subject', new.target_id;
      end if;
    when 'quiz' then
      if not exists (select 1 from quizzes where id = new.target_id) then
        raise exception 'home_promotions.target_id % is not a quiz', new.target_id;
      end if;
    when 'test' then
      if not exists (select 1 from tests where id = new.target_id) then
        raise exception 'home_promotions.target_id % is not a test', new.target_id;
      end if;
    when 'instructor' then
      if not exists (select 1 from instructor_profiles where id = new.target_id) then
        raise exception 'home_promotions.target_id % is not an instructor', new.target_id;
      end if;
    when 'bundle' then
      if not exists (select 1 from course_bundles where id = new.target_id) then
        raise exception 'home_promotions.target_id % is not a course bundle', new.target_id;
      end if;
    when 'none' then
      if new.target_id is not null then
        raise exception 'home_promotions.target_id must be null when target_type is none';
      end if;
  end case;
  return new;
end;
$$;

create trigger home_promotions_validate_target
  before insert or update on home_promotions
  for each row execute function validate_home_promotion_target();

alter table discounts enable row level security;
alter table discount_courses enable row level security;
alter table discount_tests enable row level security;
alter table home_promotions enable row level security;

create policy discounts_select on discounts for select using (true);
create policy discounts_write on discounts for all using (is_admin()) with check (is_admin());

create policy discount_courses_select on discount_courses for select using (true);
create policy discount_courses_write on discount_courses for all using (is_admin()) with check (is_admin());

create policy discount_tests_select on discount_tests for select using (true);
create policy discount_tests_write on discount_tests for all using (is_admin()) with check (is_admin());

create policy home_promotions_select on home_promotions for select using (true);
create policy home_promotions_write on home_promotions for all using (is_admin()) with check (is_admin());
