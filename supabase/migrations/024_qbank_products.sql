-- QBank Product: an admin-managed, purchasable question-pool product (e.g.
-- "FMGE QBank — Full Access"), distinct from a Test (fixed question set) and
-- from a student's own CustomModule (self-authored). Reuses the unified
-- Question model exclusively — this table stores selection RULES, never a
-- per-question row, per the "one QBank product references a pool, not one
-- row per question" requirement.
--
-- Mirrors course_bundles/bundle_purchases (009_purchases_enrollments.sql) in
-- shape: a dedicated purchase ledger rather than extending the polymorphic
-- `purchases.item_type` enum, which avoids an ALTER TYPE ... ADD VALUE
-- (unsafe to reference within the same migration transaction on older PG,
-- and unnecessary churn on a type five other tables already depend on).

create table qbank_products (
  id                      uuid primary key default gen_random_uuid(),
  title                   text not null,
  description             text,
  -- Selection rules — all optional/ANDed. Empty array = "no filter on this
  -- dimension", matching CustomModule.filters' own optional-field shape
  -- (012_progress_attempts.sql).
  exam_category_id        uuid references exam_categories(id),
  subject_ids             uuid[] not null default '{}',
  chapter_ids             uuid[] not null default '{}',
  topic_ids               uuid[] not null default '{}',
  difficulty              question_difficulty,
  session_question_count  int not null default 20 check (session_question_count > 0),
  price_etb               numeric(12, 2) not null default 0 check (price_etb >= 0),
  price_usd               numeric(12, 2) not null default 0 check (price_usd >= 0),
  is_active               boolean not null default true,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create index qbank_products_exam_category_id_idx on qbank_products(exam_category_id);

create trigger qbank_products_set_updated_at
  before update on qbank_products for each row execute function set_updated_at();

-- Parallel ledger to bundle_purchases — no user-facing INSERT policy;
-- written by a trusted service_role edge function/RPC when billing exists,
-- same ownership boundary as every other purchase table in this schema.
create table qbank_product_purchases (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references auth.users(id),
  qbank_product_id        uuid not null references qbank_products(id),
  price_etb_at_purchase   numeric(12, 2) not null check (price_etb_at_purchase >= 0),
  price_usd_at_purchase   numeric(12, 2) not null check (price_usd_at_purchase >= 0),
  purchased_at            timestamptz not null default now(),
  status                  purchase_status not null default 'active'
);

create index qbank_product_purchases_user_id_idx on qbank_product_purchases(user_id);
create unique index qbank_product_purchases_active_unique_idx
  on qbank_product_purchases(user_id, qbank_product_id) where status = 'active';

create or replace function has_qbank_product_access(target_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    is_admin()
    or exists (
      select 1 from qbank_products p
      where p.id = target_product_id and p.price_etb = 0 and p.price_usd = 0
    )
    or exists (
      select 1 from qbank_product_purchases pp
      where pp.qbank_product_id = target_product_id and pp.user_id = auth.uid() and pp.status = 'active'
    );
$$;

alter table qbank_products enable row level security;
alter table qbank_product_purchases enable row level security;

-- Catalog: public read (same as tests/course_bundles — a product's rules and
-- price are catalog metadata, not gated content), admin write.
create policy qbank_products_select on qbank_products for select using (true);
create policy qbank_products_write on qbank_products for all
  using (is_admin()) with check (is_admin());

create policy qbank_product_purchases_select on qbank_product_purchases
  for select using (user_id = auth.uid() or is_admin());

-- ---------------------------------------------------------------------
-- Non-repeating QBank session selection.
--
-- Prefers questions the caller has never answered in ANY prior QBank attempt
-- (qbank_attempt_questions), and only repeats once the eligible pool is
-- exhausted. Runs SECURITY DEFINER so it can read qbank_attempt_questions
-- across the caller's own attempts efficiently, but every branch is scoped
-- to auth.uid() and to has_qbank_product_access() — it never lets a caller
-- pull another user's history or an unentitled product's questions.
-- ---------------------------------------------------------------------

create or replace function get_qbank_session_questions(target_product_id uuid, session_size int default null)
returns setof questions
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  caller_id uuid := auth.uid();
  product qbank_products%rowtype;
  size int;
begin
  if caller_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  select * into product from qbank_products where id = target_product_id and is_active;
  if not found then
    raise exception 'QBank product % is not available', target_product_id;
  end if;

  if not has_qbank_product_access(target_product_id) then
    raise exception 'Not entitled to this QBank product' using errcode = '42501';
  end if;

  size := greatest(1, coalesce(session_size, product.session_question_count));

  return query
  with pool as (
    select q.id from questions q
    where
      (cardinality(product.subject_ids) = 0 or q.subject_id = any(product.subject_ids))
      and (cardinality(product.chapter_ids) = 0 or q.chapter_id = any(product.chapter_ids))
      and (cardinality(product.topic_ids) = 0 or q.topic_id = any(product.topic_ids))
      and (product.difficulty is null or q.difficulty = product.difficulty)
      and (
        product.exam_category_id is null
        or exists (
          select 1 from question_exam_categories qec
          where qec.question_id = q.id and qec.exam_category_id = product.exam_category_id
        )
      )
  ),
  seen as (
    select distinct qaq.question_id
    from qbank_attempt_questions qaq
    join qbank_attempts a on a.id = qaq.qbank_attempt_id
    where a.user_id = caller_id
  ),
  chosen_unseen as (
    select id from pool where id not in (select question_id from seen)
    order by random()
    limit size
  ),
  chosen_seen as (
    select id from pool
    where id not in (select id from chosen_unseen)
    order by random()
    limit greatest(0, size - (select count(*) from chosen_unseen))
  )
  select q.* from questions q
  where q.id in (select id from chosen_unseen union select id from chosen_seen);
end;
$$;

revoke execute on function get_qbank_session_questions(uuid, int) from public, anon;
grant execute on function get_qbank_session_questions(uuid, int) to authenticated;

comment on function get_qbank_session_questions(uuid, int) is
  'Client-callable RPC (authenticated only): returns up to session_size questions for a QBank product, preferring questions the caller has never seen in a prior qbank_attempts/qbank_attempt_questions row, falling back to repeats only once the eligible pool is exhausted. Raises if the product is inactive or the caller is not entitled (has_qbank_product_access). Does not record an attempt itself — the caller still creates its own qbank_attempts/qbank_attempt_questions rows exactly as an unfiltered QBank session does today.';

comment on table qbank_products is
  'Admin-managed, purchasable QBank product: a named question pool (selection rules only, never per-question rows) with its own price_etb/price_usd. Selection at play time goes through get_qbank_session_questions().';
