-- Strict owner-only activity tables: LessonProgress, QuizAttempt, TestAttempt,
-- QBankAttempt, CustomModule (src/types/entities.ts). Every row is
-- `user_id = auth.uid()` for select/insert/update, no sharing, no exceptions.

create table lesson_progress (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id),
  lesson_id             uuid not null references lessons(id) on delete cascade,
  course_id             uuid not null references courses(id) on delete cascade,
  completed             boolean not null default false,
  last_position_seconds int not null default 0,
  completed_at          timestamptz,
  updated_at            timestamptz not null default now(),
  unique (user_id, lesson_id)
);

create index lesson_progress_user_id_idx on lesson_progress(user_id);
create index lesson_progress_course_id_idx on lesson_progress(course_id);

create trigger lesson_progress_set_updated_at
  before update on lesson_progress for each row execute function set_updated_at();

create table quiz_attempts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id),
  quiz_id         uuid not null references quizzes(id),
  -- { questionId: choiceId }. Question membership is already defined by
  -- quiz_questions, so this only needs to store answers — validated by
  -- validate_answered_map() below.
  answered        jsonb not null default '{}'::jsonb,
  score_percent   numeric(5, 2) not null default 0,
  correct_count   int not null default 0,
  total_count     int not null default 0,
  started_at      timestamptz not null default now(),
  completed_at    timestamptz
);

create index quiz_attempts_user_id_idx on quiz_attempts(user_id);

create table test_attempts (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id),
  test_id             uuid not null references tests(id),
  exam_category_id    uuid not null references exam_categories(id),
  answered            jsonb not null default '{}'::jsonb,
  score_percent       numeric(5, 2) not null default 0,
  correct_count       int not null default 0,
  total_count         int not null default 0,
  started_at          timestamptz not null default now(),
  completed_at        timestamptz,
  duration_seconds    int,
  status              test_attempt_status not null default 'in_progress',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index test_attempts_user_id_idx on test_attempts(user_id);
create index test_attempts_test_id_idx on test_attempts(test_id);

create trigger test_attempts_set_updated_at
  before update on test_attempts for each row execute function set_updated_at();

-- Validates every key/value pair in an attempt's `answered` jsonb map
-- against real question/choice membership — a CHECK constraint can't run
-- subqueries, so this has to be a trigger.
create or replace function validate_answered_map()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  pair record;
  question_ok boolean;
  choice_ok boolean;
begin
  if new.answered is null then
    return new;
  end if;

  for pair in select * from jsonb_each_text(new.answered) loop
    if tg_table_name = 'quiz_attempts' then
      select exists (
        select 1 from quiz_questions where quiz_id = new.quiz_id and question_id = pair.key::uuid
      ) into question_ok;
    elsif tg_table_name = 'test_attempts' then
      select exists (
        select 1 from test_questions where test_id = new.test_id and question_id = pair.key::uuid
      ) into question_ok;
    else
      question_ok := true;
    end if;

    if not question_ok then
      raise exception '% is not a question in this %''s question set', pair.key, tg_table_name;
    end if;

    select exists (
      select 1 from answer_choices where id = pair.value::uuid and question_id = pair.key::uuid
    ) into choice_ok;

    if not choice_ok then
      raise exception '% is not a valid answer choice for question %', pair.value, pair.key;
    end if;
  end loop;

  return new;
end;
$$;

create trigger quiz_attempts_validate_answered
  before insert or update on quiz_attempts
  for each row execute function validate_answered_map();

create trigger test_attempts_validate_answered
  before insert or update on test_attempts
  for each row execute function validate_answered_map();

-- QBankAttempt has no backing Quiz/Test, so unlike the two attempt types
-- above, its question set IS the attempt data (relational, not a snapshot).
create table qbank_attempts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id),
  score_percent   numeric(5, 2) not null default 0,
  correct_count   int not null default 0,
  total_count     int not null default 0,
  started_at      timestamptz not null default now(),
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index qbank_attempts_user_id_idx on qbank_attempts(user_id);

create trigger qbank_attempts_set_updated_at
  before update on qbank_attempts for each row execute function set_updated_at();

create table qbank_attempt_questions (
  qbank_attempt_id    uuid not null references qbank_attempts(id) on delete cascade,
  question_id         uuid not null references questions(id),
  sort_order           int not null default 0,
  answered_choice_id  uuid references answer_choices(id),
  is_correct           boolean,
  primary key (qbank_attempt_id, question_id)
);

create table custom_modules (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id),
  name              text not null,
  description       text,
  -- { subjectIds?, chapterIds?, topicIds?, examCategoryIds?, difficulty?, limit? }
  filters           jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  last_attempted_at timestamptz
);

create index custom_modules_user_id_idx on custom_modules(user_id);

create trigger custom_modules_set_updated_at
  before update on custom_modules for each row execute function set_updated_at();

create table custom_module_questions (
  custom_module_id  uuid not null references custom_modules(id) on delete cascade,
  question_id       uuid not null references questions(id),
  sort_order        int not null default 0,
  primary key (custom_module_id, question_id)
);

alter table lesson_progress enable row level security;
alter table quiz_attempts enable row level security;
alter table test_attempts enable row level security;
alter table qbank_attempts enable row level security;
alter table qbank_attempt_questions enable row level security;
alter table custom_modules enable row level security;
alter table custom_module_questions enable row level security;

create policy lesson_progress_owner on lesson_progress
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

create policy quiz_attempts_owner on quiz_attempts
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

create policy test_attempts_owner on test_attempts
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

create policy qbank_attempts_owner on qbank_attempts
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

create policy qbank_attempt_questions_owner on qbank_attempt_questions
  for all
  using (is_admin() or exists (select 1 from qbank_attempts a where a.id = qbank_attempt_questions.qbank_attempt_id and a.user_id = auth.uid()))
  with check (is_admin() or exists (select 1 from qbank_attempts a where a.id = qbank_attempt_questions.qbank_attempt_id and a.user_id = auth.uid()));

create policy custom_modules_owner on custom_modules
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

create policy custom_module_questions_owner on custom_module_questions
  for all
  using (is_admin() or exists (select 1 from custom_modules m where m.id = custom_module_questions.custom_module_id and m.user_id = auth.uid()))
  with check (is_admin() or exists (select 1 from custom_modules m where m.id = custom_module_questions.custom_module_id and m.user_id = auth.uid()));
