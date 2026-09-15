-- Security hygiene: the recalc_* functions (018_computed_views.sql) are
-- SECURITY DEFINER helpers meant to run only from their own triggers
-- (reviews/enrollments/lessons/topics), never as a direct client RPC call.
-- Postgres grants EXECUTE on new functions to PUBLIC by default, which
-- PostgREST then exposes as callable RPCs to anon/authenticated — closing
-- that off here so the only way in stays "insert/update/delete on the
-- underlying table, subject to that table's own RLS policies."
revoke execute on function recalc_course_rating(uuid) from public, anon, authenticated;
revoke execute on function recalc_course_student_count(uuid) from public, anon, authenticated;
revoke execute on function recalc_course_lesson_stats(uuid) from public, anon, authenticated;
revoke execute on function recalc_subject_topic_count(uuid) from public, anon, authenticated;
revoke execute on function recalc_instructor_stats(uuid) from public, anon, authenticated;

comment on function recalc_course_rating(uuid) is
  'Trigger-internal SECURITY DEFINER function (see reviews_recalc_course_rating). Not callable via PostgREST/RPC by clients.';
comment on function recalc_course_student_count(uuid) is
  'Trigger-internal SECURITY DEFINER function (see enrollments_recalc_course_student_count). Not callable via PostgREST/RPC by clients.';
comment on function recalc_course_lesson_stats(uuid) is
  'Trigger-internal SECURITY DEFINER function (see lessons_recalc_course_lesson_stats). Not callable via PostgREST/RPC by clients.';
comment on function recalc_subject_topic_count(uuid) is
  'Trigger-internal SECURITY DEFINER function (see topics_recalc_subject_topic_count). Not callable via PostgREST/RPC by clients.';
comment on function recalc_instructor_stats(uuid) is
  'Trigger-internal SECURITY DEFINER function, invoked directly by recalc_course_student_count and by trigger_recalc_course_rating. Not callable via PostgREST/RPC by clients.';
