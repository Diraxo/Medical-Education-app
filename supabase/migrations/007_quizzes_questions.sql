-- Quiz, Question, AnswerChoice — the unified question model used by Quiz,
-- Test, QBank practice, and Topic content alike (src/types/entities.ts).
-- Closes the lessons<->quizzes circular FK opened in 004.

create table quizzes (
  id                    uuid primary key default gen_random_uuid(),
  scope                 quiz_scope not null,
  kind                  quiz_kind not null,
  course_id             uuid not null references courses(id) on delete cascade,
  module_id             uuid references modules(id) on delete cascade,
  lesson_id             uuid references lessons(id) on delete cascade,
  title                 text not null,
  time_limit_seconds    int,
  passing_score_percent int not null default 0,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index quizzes_course_id_idx on quizzes(course_id);
create index quizzes_lesson_id_idx on quizzes(lesson_id);

create trigger quizzes_set_updated_at
  before update on quizzes for each row execute function set_updated_at();

create table questions (
  id                  uuid primary key default gen_random_uuid(),
  quiz_id             uuid references quizzes(id) on delete set null,
  sort_order          int,
  subject_id          uuid references subjects(id) on delete set null,
  chapter_id          uuid references chapters(id) on delete set null,
  topic_id            uuid references topics(id) on delete set null,
  course_id           uuid references courses(id) on delete set null,
  prompt              text not null,
  explanation          text not null default '',
  image_url           text,
  -- Source of truth is answer_choices.is_correct; this is a trigger-
  -- maintained denormalization for fast lookup (see 018) and deliberately
  -- has NO enforced FK (answer_choices.question_id -> questions.id would
  -- otherwise create an unresolvable creation-order cycle).
  correct_answer_id   uuid,
  difficulty          question_difficulty,
  question_type       question_type,
  tags                text[] not null default '{}',
  source              text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index questions_quiz_id_idx on questions(quiz_id);
create index questions_subject_id_idx on questions(subject_id);
create index questions_topic_id_idx on questions(topic_id);
create index questions_course_id_idx on questions(course_id);

create trigger questions_set_updated_at
  before update on questions for each row execute function set_updated_at();

create table answer_choices (
  id           uuid primary key default gen_random_uuid(),
  question_id  uuid not null references questions(id) on delete cascade,
  text         text not null,
  is_correct   boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

create index answer_choices_question_id_idx on answer_choices(question_id);

-- Question.testIds is derived by reverse-querying test_questions (008) —
-- no separate join table needed here.
create table quiz_questions (
  quiz_id      uuid not null references quizzes(id) on delete cascade,
  question_id  uuid not null references questions(id) on delete cascade,
  sort_order   int not null default 0,
  primary key (quiz_id, question_id)
);

create table topic_questions (
  topic_id     uuid not null references topics(id) on delete cascade,
  question_id  uuid not null references questions(id) on delete cascade,
  sort_order   int not null default 0,
  primary key (topic_id, question_id)
);

create table question_exam_categories (
  question_id       uuid not null references questions(id) on delete cascade,
  exam_category_id  uuid not null references exam_categories(id) on delete cascade,
  primary key (question_id, exam_category_id)
);

-- Closes the circular FK opened in 004_course_hierarchy.sql.
alter table lessons
  add constraint lessons_quiz_id_fkey
  foreign key (quiz_id) references quizzes(id) on delete set null;

-- Keep questions.correct_answer_id in sync with answer_choices.is_correct.
create or replace function sync_question_correct_answer()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_question_id uuid;
begin
  target_question_id := coalesce(new.question_id, old.question_id);

  update questions
  set correct_answer_id = (
    select id from answer_choices
    where question_id = target_question_id and is_correct = true
    order by sort_order
    limit 1
  )
  where id = target_question_id;

  return coalesce(new, old);
end;
$$;

create trigger answer_choices_sync_correct_answer
  after insert or update or delete on answer_choices
  for each row execute function sync_question_correct_answer();

alter table quizzes enable row level security;
alter table questions enable row level security;
alter table answer_choices enable row level security;
alter table quiz_questions enable row level security;
alter table topic_questions enable row level security;
alter table question_exam_categories enable row level security;

-- Gated SELECT policies for questions/answer_choices/quiz_questions/
-- topic_questions land in 011_content_access_policies.sql (need
-- has_course_access/has_subject_access/has_test_access from 010). RLS is
-- enabled now so there is no default-allow gap.
create policy quizzes_write on quizzes
  for all
  using (is_admin() or is_instructor_of_course(course_id))
  with check (is_admin() or is_instructor_of_course(course_id));

create policy questions_write on questions
  for all
  using (
    is_admin()
    or (course_id is not null and is_instructor_of_course(course_id))
    or (quiz_id is not null and exists (select 1 from quizzes q where q.id = questions.quiz_id and is_instructor_of_course(q.course_id)))
  )
  with check (
    is_admin()
    or (course_id is not null and is_instructor_of_course(course_id))
    or (quiz_id is not null and exists (select 1 from quizzes q where q.id = questions.quiz_id and is_instructor_of_course(q.course_id)))
  );

create policy answer_choices_write on answer_choices
  for all
  using (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answer_choices.question_id
        and (
          (q.course_id is not null and is_instructor_of_course(q.course_id))
          or (q.quiz_id is not null and exists (select 1 from quizzes qz where qz.id = q.quiz_id and is_instructor_of_course(qz.course_id)))
        )
    )
  )
  with check (
    is_admin()
    or exists (
      select 1 from questions q
      where q.id = answer_choices.question_id
        and (
          (q.course_id is not null and is_instructor_of_course(q.course_id))
          or (q.quiz_id is not null and exists (select 1 from quizzes qz where qz.id = q.quiz_id and is_instructor_of_course(qz.course_id)))
        )
    )
  );

create policy quiz_questions_write on quiz_questions
  for all
  using (is_admin() or exists (select 1 from quizzes q where q.id = quiz_questions.quiz_id and is_instructor_of_course(q.course_id)))
  with check (is_admin() or exists (select 1 from quizzes q where q.id = quiz_questions.quiz_id and is_instructor_of_course(q.course_id)));

create policy topic_questions_write on topic_questions
  for all
  using (is_admin() or exists (select 1 from topics t where t.id = topic_questions.topic_id and t.course_id is not null and is_instructor_of_course(t.course_id)))
  with check (is_admin() or exists (select 1 from topics t where t.id = topic_questions.topic_id and t.course_id is not null and is_instructor_of_course(t.course_id)));

create policy question_exam_categories_write on question_exam_categories
  for all
  using (is_admin())
  with check (is_admin());
