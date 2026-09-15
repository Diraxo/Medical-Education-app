-- Phase 3C schema correction: tests_select (011_content_access_policies.sql)
-- incorrectly conflated catalog visibility with paid test access — a
-- not-yet-purchased *published* test was invisible entirely, so the catalog
-- couldn't show it (or its question count) pre-purchase. Split the two
-- concerns, following the same status/admin/instructor shape courses_select
-- already uses (004_course_hierarchy.sql): published rows are catalog-public
-- metadata; has_test_access() still gates ownership. Tests have no
-- instructor_id / course linkage (008_tests.sql), so there is no
-- is_instructor_of_test() to preserve here — only is_admin() and
-- has_test_access() apply.
--
-- This migration touches ONLY the tests table's SELECT policy plus one new
-- read-only helper function. test_questions/questions/answer_choices/
-- test_attempts policies (010/011/012) are untouched.

drop policy if exists tests_select on tests;

create policy tests_select on tests
  for select
  using (
    status = 'published'
    or is_admin()
    or has_test_access(id)
  );

-- Catalog-safe question count: lets a catalog-visible (published, or
-- otherwise access-granted) test show "N questions" without ever exposing
-- test_questions rows, question ids, question content, or answer data to a
-- caller who isn't authorized for those. Mirrors tests_select's own
-- visibility boundary exactly, so nothing is visible here that isn't already
-- visible as catalog metadata.
create or replace function test_question_count(target_test_id uuid)
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
    when exists (
      select 1 from tests t
      where t.id = target_test_id
        and (t.status = 'published' or is_admin() or has_test_access(t.id))
    )
    then (select count(*)::integer from test_questions tq where tq.test_id = target_test_id)
    else 0
  end;
$$;

-- Postgres grants EXECUTE on new functions to PUBLIC by default (see 019's
-- note) — this function IS meant to be a client RPC, but the app's own
-- routing (app/index.tsx) redirects every unauthenticated session straight
-- to /sign-in before any catalog screen can mount, so anon execution is not
-- actually exercised anywhere in the client. Restrict to authenticated only,
-- same shape as enroll_free_course (020_free_course_enrollment.sql).
revoke execute on function test_question_count(uuid) from public;
revoke execute on function test_question_count(uuid) from anon;
grant execute on function test_question_count(uuid) to authenticated;

comment on function test_question_count(uuid) is
  'Client-callable RPC (authenticated only): returns the question count for a test visible under the same boundary as tests_select (published, admin, or has_test_access()). Returns 0 for a nonexistent or not-yet-visible test. Never returns question ids, content, or answer data.';
