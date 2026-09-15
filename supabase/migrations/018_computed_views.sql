-- Computed-only entities (CourseProgressSummary, WeeklyLearningSummary,
-- DownloadStorageUsage, Question.isBookmarked) as views/RPCs scoped to the
-- caller — never persisted, per src/types/entities.ts's own comments on
-- those types. Plus the trigger-maintained denormalized stats columns
-- promised back in 004/005/002.
--
-- Recommendation is intentionally NOT implemented here: RecommendationEngine
-- (src/services/api/repositories.ts) is a pluggable interface with no
-- concrete algorithm defined anywhere in the domain model — inventing one
-- would not be "conforming to a contract already proven," it would be
-- guessing. Leave it as a future application-layer/edge-function concern.
--
-- currentStreakDays is intentionally NOT computed here either.
-- src/utils/streak.ts's calculateLearningStreak() is explicitly local-
-- calendar-date math driven by the *device's* "today" — reimplementing it
-- against a server timezone would silently diverge from the client's
-- existing, already-correct logic. Instead, `user_activity_dates` below
-- exposes the same qualifying-activity timestamps that function already
-- expects as input, and the client keeps computing the streak itself.

-- ---------------------------------------------------------------------
-- Trigger-maintained denormalized stats
-- ---------------------------------------------------------------------

create or replace function recalc_course_rating(target_course_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update courses c
  set rating = coalesce((select round(avg(r.rating), 2) from reviews r where r.course_id = target_course_id), 0),
      rating_count = (select count(*) from reviews r where r.course_id = target_course_id)
  where c.id = target_course_id;
end;
$$;

create or replace function recalc_course_student_count(target_course_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update courses c
  set student_count = (
    select count(*) from enrollments e where e.course_id = target_course_id and e.status = 'active'
  )
  where c.id = target_course_id;

  perform recalc_instructor_stats(c.instructor_id) from courses c where c.id = target_course_id;
end;
$$;

create or replace function recalc_course_lesson_stats(target_course_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update courses c
  set lesson_count = (select count(*) from lessons l where l.course_id = target_course_id),
      total_duration_minutes = (
        select coalesce(round(sum(l.duration_seconds) / 60.0), 0) from lessons l where l.course_id = target_course_id
      )
  where c.id = target_course_id;
end;
$$;

create or replace function recalc_subject_topic_count(target_subject_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update subjects s
  set topic_count = (select count(*) from topics t where t.subject_id = target_subject_id)
  where s.id = target_subject_id;
end;
$$;

create or replace function recalc_instructor_stats(target_instructor_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update instructor_profiles ip
  set rating = coalesce((select round(avg(c.rating), 2) from courses c where c.instructor_id = target_instructor_id and c.rating_count > 0), 0),
      student_count = coalesce((select sum(c.student_count) from courses c where c.instructor_id = target_instructor_id), 0)
  where ip.id = target_instructor_id;
end;
$$;

create or replace function trigger_recalc_course_rating()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform recalc_course_rating(coalesce(new.course_id, old.course_id));
  perform recalc_instructor_stats(c.instructor_id) from courses c where c.id = coalesce(new.course_id, old.course_id);
  return coalesce(new, old);
end;
$$;

create trigger reviews_recalc_course_rating
  after insert or update or delete on reviews
  for each row execute function trigger_recalc_course_rating();

create or replace function trigger_recalc_course_student_count()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform recalc_course_student_count(coalesce(new.course_id, old.course_id));
  return coalesce(new, old);
end;
$$;

create trigger enrollments_recalc_course_student_count
  after insert or update or delete on enrollments
  for each row execute function trigger_recalc_course_student_count();

create or replace function trigger_recalc_course_lesson_stats()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform recalc_course_lesson_stats(coalesce(new.course_id, old.course_id));
  return coalesce(new, old);
end;
$$;

create trigger lessons_recalc_course_lesson_stats
  after insert or update or delete on lessons
  for each row execute function trigger_recalc_course_lesson_stats();

create or replace function trigger_recalc_subject_topic_count()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform recalc_subject_topic_count(coalesce(new.subject_id, old.subject_id));
  return coalesce(new, old);
end;
$$;

create trigger topics_recalc_subject_topic_count
  after insert or update or delete on topics
  for each row execute function trigger_recalc_subject_topic_count();

-- ---------------------------------------------------------------------
-- CourseProgressSummary
-- ---------------------------------------------------------------------

create view course_progress_summary
with (security_invoker = true)
as
select
  e.user_id,
  e.course_id,
  coalesce(pc.completed_count, 0)::int as completed_lesson_count,
  coalesce(lc.total_count, 0)::int as total_lesson_count,
  case when coalesce(lc.total_count, 0) = 0 then 0
       else round(100.0 * coalesce(pc.completed_count, 0) / lc.total_count, 2)
  end as percent_complete,
  last_lesson.lesson_id as last_lesson_id,
  greatest(0, coalesce(lc.total_duration_minutes, 0) - coalesce(pc.completed_duration_minutes, 0))::int as estimated_remaining_minutes
from enrollments e
left join lateral (
  select count(*) as total_count, coalesce(round(sum(l.duration_seconds) / 60.0), 0) as total_duration_minutes
  from lessons l where l.course_id = e.course_id
) lc on true
left join lateral (
  select count(*) as completed_count, coalesce(round(sum(l.duration_seconds) / 60.0), 0) as completed_duration_minutes
  from lesson_progress lp
  join lessons l on l.id = lp.lesson_id
  where lp.user_id = e.user_id and lp.course_id = e.course_id and lp.completed
) pc on true
left join lateral (
  select lp.lesson_id
  from lesson_progress lp
  where lp.user_id = e.user_id and lp.course_id = e.course_id
  order by lp.updated_at desc
  limit 1
) last_lesson on true
where e.status = 'active';

-- ---------------------------------------------------------------------
-- DownloadStorageUsage
-- ---------------------------------------------------------------------

create view download_storage_usage_totals
with (security_invoker = true)
as
select
  user_id,
  coalesce(sum(total_bytes) filter (where status = 'completed'), 0) as used_bytes,
  count(*) filter (where status = 'completed') as completed_count
from download_records
group by user_id;

create view download_storage_usage_by_course
with (security_invoker = true)
as
select
  user_id,
  course_id,
  coalesce(sum(total_bytes) filter (where status = 'completed'), 0) as used_bytes
from download_records
group by user_id, course_id;

-- ---------------------------------------------------------------------
-- Question.isBookmarked (explicitly denormalized in the TS types — Bookmark
-- is canonical; never a stored column here either).
-- ---------------------------------------------------------------------

create view questions_with_bookmark
with (security_invoker = true)
as
select
  q.*,
  exists (
    select 1 from bookmarks b
    where b.target_type = 'question' and b.target_id = q.id and b.user_id = auth.uid()
  ) as is_bookmarked
from questions q;

-- ---------------------------------------------------------------------
-- WeeklyLearningSummary (partial — see file header re: current_streak_days).
-- Range boundaries are caller-supplied (device-local "this week"), matching
-- how calculateLearningStreak() already takes a device-local `today`.
-- ---------------------------------------------------------------------

create or replace function get_weekly_learning_summary(range_start timestamptz, range_end timestamptz)
returns table (
  lessons_completed int,
  questions_answered int,
  accuracy_percent numeric
)
language sql
stable
security invoker
as $$
  with lessons_done as (
    select count(*) as n
    from lesson_progress
    where user_id = auth.uid() and completed and completed_at between range_start and range_end
  ),
  quiz_answers as (
    select jsonb_object_keys(answered) as question_id
    from quiz_attempts
    where user_id = auth.uid() and started_at between range_start and range_end
  ),
  test_answers as (
    select jsonb_object_keys(answered) as question_id
    from test_attempts
    where user_id = auth.uid() and started_at between range_start and range_end
  ),
  qbank_answers as (
    select qaq.question_id::text as question_id, qaq.is_correct
    from qbank_attempt_questions qaq
    join qbank_attempts a on a.id = qaq.qbank_attempt_id
    where a.user_id = auth.uid() and a.started_at between range_start and range_end
  ),
  all_answers as (
    select question_id, null::boolean as is_correct from quiz_answers
    union all
    select question_id, null::boolean from test_answers
    union all
    select question_id, is_correct from qbank_answers
  )
  select
    (select n from lessons_done)::int as lessons_completed,
    (select count(*) from all_answers)::int as questions_answered,
    case when (select count(*) from qbank_answers) = 0 then 0
         else round(100.0 * (select count(*) from qbank_answers where is_correct) / (select count(*) from qbank_answers), 2)
    end as accuracy_percent;
$$;

comment on function get_weekly_learning_summary is
  'accuracy_percent currently only reflects qbank_attempt_questions (which stores is_correct per answer). quiz_attempts/test_attempts store answers as a jsonb map without a stored correctness flag — computing their accuracy requires joining answered choices against answer_choices.is_correct per key, which the mock''s existing questionScoring.ts logic should be ported into this function (or a Supabase edge function) rather than re-derived here from scratch.';

-- ---------------------------------------------------------------------
-- user_activity_dates: the qualifying-activity timestamps
-- calculateLearningStreak() (src/utils/streak.ts) expects as input. Streak
-- math itself stays client-side — see file header.
-- ---------------------------------------------------------------------

create view user_activity_dates
with (security_invoker = true)
as
select completed_at as activity_at from lesson_progress
  where user_id = auth.uid() and completed and completed_at is not null
union all
select started_at from quiz_attempts where user_id = auth.uid()
union all
select started_at from test_attempts where user_id = auth.uid()
union all
select started_at from qbank_attempts where user_id = auth.uid()
union all
select answered_at from question_of_day_attempts where user_id = auth.uid();
