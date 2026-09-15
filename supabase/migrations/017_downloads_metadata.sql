-- DownloadRecord metadata (src/types/entities.ts) — mirrors
-- src/services/mock/downloadRepository.ts / Phase A offline foundation.
-- Deliberately artifact-level: target_id points at video_sources.id or
-- resources.id, never lessons.id, so two lessons sharing the same video/
-- resource never produce two downloaded copies.
--
-- No `local_uri` column at all on this table — a device filesystem path has
-- no business leaving the device; it is device-local state only. The
-- backend/Purchase ledger remains the sole authority for entitlement, this
-- table only ever tracks "do I physically have this file" state.

create table download_records (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id),
  course_id         uuid not null references courses(id),
  target_type       download_target_type not null,
  target_id         uuid not null,
  status            download_status not null default 'queued',
  total_bytes       bigint not null default 0,
  bytes_downloaded  bigint not null default 0,
  failure_reason    text,
  queued_at         timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  completed_at      timestamptz,
  unique (user_id, target_type, target_id)
);

create index download_records_user_id_idx on download_records(user_id);

create trigger download_records_set_updated_at
  before update on download_records for each row execute function set_updated_at();

-- target_id is polymorphic (video_sources.id or resources.id depending on
-- target_type) — validated at write time, same pattern as every other
-- type+id pair in this schema.
create or replace function validate_download_target()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  case new.target_type
    when 'lesson_video' then
      if not exists (select 1 from video_sources where id = new.target_id) then
        raise exception 'download_records.target_id % is not a video_source', new.target_id;
      end if;
    when 'resource' then
      if not exists (select 1 from resources where id = new.target_id) then
        raise exception 'download_records.target_id % is not a resource', new.target_id;
      end if;
  end case;
  return new;
end;
$$;

create trigger download_records_validate_target
  before insert or update on download_records
  for each row execute function validate_download_target();

alter table download_records enable row level security;

create policy download_records_owner on download_records
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
