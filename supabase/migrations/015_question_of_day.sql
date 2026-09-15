-- HomeQuestionOfDay (admin-scheduled catalog) + QuestionOfDayAttempt
-- (src/types/entities.ts). One answer per student per window, enforced by a
-- DB unique constraint on (user_id, question_of_day_id) rather than a
-- synthetic date key, since each HomeQuestionOfDay row already IS a day
-- window by construction.

create table home_questions_of_day (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  is_active   boolean not null default true,
  sort_order  int not null default 0
);

create table question_of_day_attempts (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users(id),
  question_of_day_id  uuid not null references home_questions_of_day(id),
  question_id         uuid not null references questions(id),
  selected_choice_id  uuid not null references answer_choices(id),
  is_correct          boolean not null,
  answered_at         timestamptz not null default now(),
  unique (user_id, question_of_day_id)
);

create index question_of_day_attempts_user_id_idx on question_of_day_attempts(user_id);

alter table home_questions_of_day enable row level security;
alter table question_of_day_attempts enable row level security;

create policy home_questions_of_day_select on home_questions_of_day for select using (true);
create policy home_questions_of_day_write on home_questions_of_day for all
  using (is_admin()) with check (is_admin());

create policy question_of_day_attempts_owner on question_of_day_attempts
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
