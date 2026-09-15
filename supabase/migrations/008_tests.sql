-- Test + the test<->question join (src/types/entities.ts Test).
-- Question.testIds is derived by reverse-querying test_questions.

create table tests (
  id                      uuid primary key default gen_random_uuid(),
  exam_category_id       uuid not null references exam_categories(id),
  title                   text not null,
  description             text,
  type                    test_type not null default 'practice',
  duration_seconds        int not null default 0,
  price_etb               numeric(12, 2) not null default 0 check (price_etb >= 0),
  price_usd               numeric(12, 2) not null default 0 check (price_usd >= 0),
  active_discount_id      uuid, -- FK to discounts added in 014_promotions_discounts.sql
  passing_score_percent   int,
  scheduled_start_at      timestamptz,
  scheduled_end_at        timestamptz,
  year                    int,
  institution             text,
  status                  test_status not null default 'draft',
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create index tests_exam_category_id_idx on tests(exam_category_id);
create index tests_status_idx on tests(status);

create trigger tests_set_updated_at
  before update on tests for each row execute function set_updated_at();

create table test_questions (
  test_id      uuid not null references tests(id) on delete cascade,
  question_id  uuid not null references questions(id) on delete cascade,
  sort_order   int not null default 0,
  primary key (test_id, question_id)
);

alter table tests enable row level security;
alter table test_questions enable row level security;

-- Gated SELECT policies land in 011_content_access_policies.sql (need
-- has_test_access() from 010). RLS enabled now so there's no gap.
create policy tests_write on tests
  for all
  using (is_admin())
  with check (is_admin());

create policy test_questions_write on test_questions
  for all
  using (is_admin())
  with check (is_admin());
