-- Purchase (item-agnostic ledger), Enrollment (the single source of truth for
-- course ownership), CourseBundle + BundlePurchase. See src/types/entities.ts
-- and the Purchase/Enrollment relationship note there: a course Purchase
-- always also creates an Enrollment; Subject/Quiz/Test ownership is read
-- directly from Purchase.
--
-- No user-facing INSERT policy on purchases/enrollments/bundle_purchases —
-- these are written by a service_role edge function/RPC (the future payment
-- flow), so a client can never self-grant access.

create table purchases (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references auth.users(id),
  item_type               purchasable_item_type not null,
  item_id                 uuid not null,
  -- Snapshot of the price paid — must survive later catalog price changes.
  price_etb_at_purchase   numeric(12, 2) not null check (price_etb_at_purchase >= 0),
  price_usd_at_purchase   numeric(12, 2) not null check (price_usd_at_purchase >= 0),
  purchased_at            timestamptz not null default now(),
  status                  purchase_status not null default 'active',
  -- Future: 'apple_iap' | 'google_iap' | ... — kept as text, not an enum, so
  -- adding a real payment provider never needs a migration.
  source                  text not null default 'mock_purchase'
);

create index purchases_user_id_idx on purchases(user_id);
create index purchases_item_idx on purchases(item_type, item_id);
-- One active purchase per user+item at a time (a refund can be re-purchased).
create unique index purchases_active_unique_idx on purchases(user_id, item_type, item_id) where status = 'active';

-- Polymorphic item_id validation (Purchase.itemType/itemId can't be a native
-- FK across four possible target tables) — enforced at write time instead.
create or replace function validate_purchase_item()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  case new.item_type
    when 'course' then
      if not exists (select 1 from courses where id = new.item_id) then
        raise exception 'purchases.item_id % is not a course', new.item_id;
      end if;
    when 'subject' then
      if not exists (select 1 from subjects where id = new.item_id) then
        raise exception 'purchases.item_id % is not a subject', new.item_id;
      end if;
    when 'quiz' then
      if not exists (select 1 from quizzes where id = new.item_id) then
        raise exception 'purchases.item_id % is not a quiz', new.item_id;
      end if;
    when 'test' then
      if not exists (select 1 from tests where id = new.item_id) then
        raise exception 'purchases.item_id % is not a test', new.item_id;
      end if;
  end case;
  return new;
end;
$$;

create trigger purchases_validate_item
  before insert or update on purchases
  for each row execute function validate_purchase_item();

create table enrollments (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id),
  course_id     uuid not null references courses(id),
  purchase_id   uuid references purchases(id),
  status        enrollment_status not null default 'active',
  enrolled_at   timestamptz not null default now(),
  expires_at    timestamptz,
  source        enrollment_source not null default 'mock_free_enroll',
  unique (user_id, course_id)
);

create index enrollments_user_id_idx on enrollments(user_id);
create index enrollments_course_id_idx on enrollments(course_id);

create table course_bundles (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,
  description         text,
  mode                bundle_mode not null,
  -- For 'specific' this equals course_count; for 'any_count' it's the
  -- required selection count.
  course_count        int not null,
  bundle_price_etb    numeric(12, 2) not null check (bundle_price_etb >= 0),
  bundle_price_usd    numeric(12, 2) not null check (bundle_price_usd >= 0),
  is_active           boolean not null default true,
  starts_at           timestamptz not null default now(),
  expires_at          timestamptz,
  created_at          timestamptz not null default now()
);

-- Required when mode = 'specific' — the exact fixed set of courses.
create table bundle_courses (
  bundle_id  uuid not null references course_bundles(id) on delete cascade,
  course_id  uuid not null references courses(id) on delete cascade,
  primary key (bundle_id, course_id)
);

-- Optional whitelist for mode = 'any_count'; no rows means any published
-- course qualifies.
create table bundle_eligible_courses (
  bundle_id  uuid not null references course_bundles(id) on delete cascade,
  course_id  uuid not null references courses(id) on delete cascade,
  primary key (bundle_id, course_id)
);

create table bundle_purchases (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null references auth.users(id),
  bundle_id                 uuid not null references course_bundles(id),
  total_price_paid_etb      numeric(12, 2) not null check (total_price_paid_etb >= 0),
  total_price_paid_usd      numeric(12, 2) not null check (total_price_paid_usd >= 0),
  purchased_at              timestamptz not null default now(),
  status                    purchase_status not null default 'active'
);

create index bundle_purchases_user_id_idx on bundle_purchases(user_id);

-- Immutable snapshot of which courses this specific bundle purchase granted
-- (the bundle's own course list can change later; this row must not).
create table bundle_purchase_courses (
  bundle_purchase_id  uuid not null references bundle_purchases(id) on delete cascade,
  course_id           uuid not null references courses(id),
  primary key (bundle_purchase_id, course_id)
);

alter table purchases enable row level security;
alter table enrollments enable row level security;
alter table course_bundles enable row level security;
alter table bundle_courses enable row level security;
alter table bundle_eligible_courses enable row level security;
alter table bundle_purchases enable row level security;
alter table bundle_purchase_courses enable row level security;

-- purchases/enrollments/bundle_purchases: owner can read their own rows;
-- writes are service_role-only (no insert/update/delete policy for regular
-- users — service_role bypasses RLS entirely).
create policy purchases_select on purchases
  for select using (user_id = auth.uid() or is_admin());

create policy enrollments_select on enrollments
  for select using (user_id = auth.uid() or is_admin());

create policy bundle_purchases_select on bundle_purchases
  for select using (user_id = auth.uid() or is_admin());

create policy bundle_purchase_courses_select on bundle_purchase_courses
  for select using (
    is_admin()
    or exists (select 1 from bundle_purchases bp where bp.id = bundle_purchase_courses.bundle_purchase_id and bp.user_id = auth.uid())
  );

-- course_bundles: public catalog, admin-write.
create policy course_bundles_select on course_bundles for select using (true);
create policy course_bundles_write on course_bundles for all
  using (is_admin()) with check (is_admin());

create policy bundle_courses_select on bundle_courses for select using (true);
create policy bundle_courses_write on bundle_courses for all
  using (is_admin()) with check (is_admin());

create policy bundle_eligible_courses_select on bundle_eligible_courses for select using (true);
create policy bundle_eligible_courses_write on bundle_eligible_courses for all
  using (is_admin()) with check (is_admin());
