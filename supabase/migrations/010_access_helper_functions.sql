-- Cross-entity access-resolution helpers, ported from src/utils/{access,
-- courseAccess,subjectAccess,testAccess}.ts. Each is referenced by several
-- tables' RLS policies (011_content_access_policies.sql) — centralized here
-- so a rule only needs fixing in one place. All bake in the admin/instructor
-- bypass so call sites don't have to repeat it.

-- Course access = free price OR an active Enrollment row (courseAccess.ts:
-- a course purchase always also creates an Enrollment, so Enrollment is the
-- single source of truth for course ownership, not Purchase directly).
create or replace function has_course_access(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    is_admin()
    or is_instructor_of_course(target_course_id)
    or exists (
      select 1 from courses c
      where c.id = target_course_id and c.price_etb = 0 and c.price_usd = 0
    )
    or exists (
      select 1 from enrollments e
      where e.course_id = target_course_id and e.user_id = auth.uid() and e.status = 'active'
    );
$$;

-- Subject access = free price OR a direct Purchase(subject) OR
-- (subject.course_id is set AND the caller has access to that parent course)
-- — subjectAccess.ts: "a course owner is never charged again for a linked
-- subject."
create or replace function has_subject_access(target_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    is_admin()
    or exists (
      select 1 from subjects s
      where s.id = target_subject_id
        and (s.course_id is not null and is_instructor_of_course(s.course_id))
    )
    or exists (
      select 1 from subjects s
      where s.id = target_subject_id and s.price_etb = 0 and s.price_usd = 0
    )
    or exists (
      select 1 from purchases p
      where p.user_id = auth.uid() and p.item_type = 'subject' and p.item_id = target_subject_id and p.status = 'active'
    )
    or exists (
      select 1 from subjects s
      where s.id = target_subject_id and s.course_id is not null and has_course_access(s.course_id)
    );
$$;

-- Test access = free price OR a direct Purchase(test). No linked-course
-- fallback (testAccess.ts — simpler than Subject).
create or replace function has_test_access(target_test_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    is_admin()
    or exists (
      select 1 from tests t
      where t.id = target_test_id and t.price_etb = 0 and t.price_usd = 0
    )
    or exists (
      select 1 from purchases p
      where p.user_id = auth.uid() and p.item_type = 'test' and p.item_id = target_test_id and p.status = 'active'
    );
$$;

-- Question visibility: public when the question has no test/subject/topic/
-- quiz association (pure QBank content); otherwise gated through whichever
-- parent reaches it.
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
    );
$$;
