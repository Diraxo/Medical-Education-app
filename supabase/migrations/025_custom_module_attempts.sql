-- Closes a known schema gap: customModuleRepository.submitCustomModuleAttempt
-- has always thrown NotImplementedInSupabaseModeError in Supabase mode
-- because there was no custom_module_attempts table — the mock repository's
-- workaround (reusing test_attempts with testId standing in for the custom
-- module id) can't work against real FKs/triggers. Mirrors qbank_attempts /
-- qbank_attempt_questions (012_progress_attempts.sql) exactly, since a
-- CustomModule attempt has the same shape (no backing Quiz/Test, so the
-- question set IS the attempt data, not a snapshot against a join table).

create table custom_module_attempts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id),
  custom_module_id  uuid not null references custom_modules(id) on delete cascade,
  score_percent     numeric(5, 2) not null default 0,
  correct_count     int not null default 0,
  total_count       int not null default 0,
  started_at        timestamptz not null default now(),
  completed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index custom_module_attempts_user_id_idx on custom_module_attempts(user_id);
create index custom_module_attempts_module_id_idx on custom_module_attempts(custom_module_id);

create trigger custom_module_attempts_set_updated_at
  before update on custom_module_attempts for each row execute function set_updated_at();

create table custom_module_attempt_questions (
  custom_module_attempt_id  uuid not null references custom_module_attempts(id) on delete cascade,
  question_id               uuid not null references questions(id),
  sort_order                int not null default 0,
  answered_choice_id        uuid references answer_choices(id),
  is_correct                boolean,
  primary key (custom_module_attempt_id, question_id)
);

alter table custom_module_attempts enable row level security;
alter table custom_module_attempt_questions enable row level security;

create policy custom_module_attempts_owner on custom_module_attempts
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());

create policy custom_module_attempt_questions_owner on custom_module_attempt_questions
  for all
  using (
    is_admin()
    or exists (
      select 1 from custom_module_attempts a
      where a.id = custom_module_attempt_questions.custom_module_attempt_id and a.user_id = auth.uid()
    )
  )
  with check (
    is_admin()
    or exists (
      select 1 from custom_module_attempts a
      where a.id = custom_module_attempt_questions.custom_module_attempt_id and a.user_id = auth.uid()
    )
  );

-- Keeps custom_modules.last_attempted_at current, same denormalization
-- pattern as the trigger-maintained stats columns in 018_computed_views.sql.
create or replace function trigger_touch_custom_module_last_attempted()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update custom_modules
  set last_attempted_at = new.started_at
  where id = new.custom_module_id
    and (last_attempted_at is null or last_attempted_at < new.started_at);
  return new;
end;
$$;

create trigger custom_module_attempts_touch_module
  after insert on custom_module_attempts
  for each row execute function trigger_touch_custom_module_last_attempted();
