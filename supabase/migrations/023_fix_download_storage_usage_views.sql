-- download_storage_usage_totals / download_storage_usage_by_course
-- (018_computed_views.sql) counted only the total_bytes of *completed*
-- downloads. src/services/mock/downloadRepository.ts's getStorageUsage has
-- always also counted a 'downloading'/'paused' record's current
-- bytes_downloaded — this brings these views in line with that existing
-- mock semantics (a fix to match established behavior, not a behavior
-- change): usedBytes = completed total_bytes + in-progress bytes_downloaded.
--
-- 018 is already applied, so its view definitions are replaced here rather
-- than edited in place. Course-level aggregation (group by user_id,
-- course_id) and the security_invoker RLS behavior are unchanged.

create or replace view download_storage_usage_totals
with (security_invoker = true)
as
select
  user_id,
  coalesce(sum(total_bytes) filter (where status = 'completed'), 0)
    + coalesce(sum(bytes_downloaded) filter (where status in ('downloading', 'paused')), 0) as used_bytes,
  count(*) filter (where status = 'completed') as completed_count
from download_records
group by user_id;

create or replace view download_storage_usage_by_course
with (security_invoker = true)
as
select
  user_id,
  course_id,
  coalesce(sum(total_bytes) filter (where status = 'completed'), 0)
    + coalesce(sum(bytes_downloaded) filter (where status in ('downloading', 'paused')), 0) as used_bytes
from download_records
group by user_id, course_id;
