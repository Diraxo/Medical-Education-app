-- Client-callable RPC that creates the real free-course Enrollment row (see
-- 009_purchases_enrollments.sql's "no user-facing INSERT policy" note). This
-- is the ONLY client-writable path onto `enrollments` — it is intentionally
-- narrow: course id in, one authoritative server-side free-price check, one
-- row out. It grants no paid ownership and cannot be pointed at another user.
--
-- Paid purchases remain entirely out of scope here: `purchases` and
-- `enrollments.source = 'mock_purchase'` still have no client-callable path.
-- That is deliberate — see the ownership-boundary design report — and will
-- be a trusted Edge Function (payment webhook / verified receipt), never a
-- public RPC, when billing is implemented.

create or replace function enroll_free_course(target_course_id uuid)
returns enrollments
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_id uuid := auth.uid();
  result enrollments;
begin
  -- Identity comes only from the session JWT — never from a parameter, so
  -- the client cannot enroll on another user's behalf.
  if caller_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Authoritative free-price check happens here, server-side, against the
  -- catalog row — the client cannot claim "isFree" for a paid course.
  if not exists (
    select 1 from courses
    where id = target_course_id
      and status = 'published'
      and price_etb = 0
      and price_usd = 0
  ) then
    raise exception 'Course % is not a published free course', target_course_id
      using errcode = '22023';
  end if;

  -- Idempotent: enrollments(user_id, course_id) is unique (009), so a
  -- double tap / retry just no-ops instead of erroring or duplicating. A
  -- pre-existing non-active row (e.g. an admin-revoked enrollment) is
  -- returned as-is rather than silently reactivated.
  insert into enrollments (user_id, course_id, status, source)
  values (caller_id, target_course_id, 'active', 'mock_free_enroll')
  on conflict (user_id, course_id) do nothing;

  select * into result from enrollments
  where user_id = caller_id and course_id = target_course_id;

  return result;
end;
$$;

-- Postgres grants EXECUTE on new functions to PUBLIC by default (019's
-- concern) — here we want the opposite of that migration: this function
-- SHOULD be a client RPC, but only for signed-in users, never anon.
revoke execute on function enroll_free_course(uuid) from public;
revoke execute on function enroll_free_course(uuid) from anon;
grant execute on function enroll_free_course(uuid) to authenticated;

comment on function enroll_free_course(uuid) is
  'Client-callable RPC (authenticated only): creates the Enrollment row for a published, genuinely free course (price_etb = 0 AND price_usd = 0, checked server-side) for auth.uid(). Idempotent via enrollments(user_id, course_id). Grants no paid ownership — see 009_purchases_enrollments.sql and the ownership-boundary design report.';
