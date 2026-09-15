-- question_is_visible() already grants visibility through test_questions
-- membership (a question added to a published test is visible to anyone
-- with test access, regardless of the question's own subject/topic/quiz_id).
-- The equivalent path was missing for quiz_questions: a question added to a
-- quiz via the quiz_questions join table (the Admin Web "add existing
-- question to a quiz" flow — quiz_questions is the same kind of M:N join as
-- test_questions, see 007_quizzes_questions.sql) was only visible if the
-- question's own direct questions.quiz_id FK happened to point at that same
-- quiz. An admin reusing an existing QBank question (subject-gated, authored
-- for a different quiz, etc.) across quizzes via quiz_questions would
-- silently produce quiz questions invisible to students with course access.
-- This adds the missing clause, mirroring the existing test_questions one
-- exactly. No other policy changes.

create or replace function question_is_visible(target_question_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    is_admin()
    or (
      -- Unattached to any test/subject/topic/quiz => public QBank content.
      not exists (
        select 1 from questions q
        where q.id = target_question_id
          and (q.subject_id is not null or q.topic_id is not null or q.quiz_id is not null)
      )
      and not exists (select 1 from test_questions tq where tq.question_id = target_question_id)
      and not exists (select 1 from quiz_questions qq where qq.question_id = target_question_id)
    )
    or exists (
      select 1 from questions q
      where q.id = target_question_id and q.subject_id is not null and has_subject_access(q.subject_id)
    )
    or exists (
      select 1 from questions q join topics t on t.id = q.topic_id
      where q.id = target_question_id and has_subject_access(t.subject_id)
    )
    or exists (
      select 1 from questions q join quizzes qz on qz.id = q.quiz_id
      where q.id = target_question_id and has_course_access(qz.course_id)
    )
    or exists (
      select 1 from test_questions tq
      where tq.question_id = target_question_id and has_test_access(tq.test_id)
    )
    or exists (
      select 1 from quiz_questions qq join quizzes qz on qz.id = qq.quiz_id
      where qq.question_id = target_question_id and has_course_access(qz.course_id)
    );
$$;
