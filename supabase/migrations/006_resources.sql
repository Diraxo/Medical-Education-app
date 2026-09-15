-- Resource (src/types/entities.ts) belongs to exactly one Lesson — there is
-- no Resource.topicId in the TS contract. A Topic's `resourceIds` instead
-- references the SAME resource rows its source Lesson owns (topic content is
-- copied/shared, never re-authored — see 005's header note), so that
-- relationship is a join table, not a second FK on `resources`.

create table resources (
  id              uuid primary key default gen_random_uuid(),
  lesson_id       uuid not null references lessons(id) on delete cascade,
  title           text not null,
  kind            resource_kind not null,
  file_size_bytes bigint,
  -- Future: a Cloudflare R2 object key. Never a public URL.
  uri             text not null,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index resources_lesson_id_idx on resources(lesson_id);

create trigger resources_set_updated_at
  before update on resources for each row execute function set_updated_at();

create table topic_resources (
  topic_id     uuid not null references topics(id) on delete cascade,
  resource_id  uuid not null references resources(id) on delete cascade,
  sort_order   int not null default 0,
  primary key (topic_id, resource_id)
);

alter table resources enable row level security;
alter table topic_resources enable row level security;

-- Gated SELECT policies land in 011_content_access_policies.sql. Writes are
-- author-only (course instructor or admin) — resolved via the owning lesson.
create policy resources_write on resources
  for all
  using (
    is_admin()
    or exists (
      select 1 from lessons l where l.id = resources.lesson_id and is_instructor_of_course(l.course_id)
    )
  )
  with check (
    is_admin()
    or exists (
      select 1 from lessons l where l.id = resources.lesson_id and is_instructor_of_course(l.course_id)
    )
  );

create policy topic_resources_write on topic_resources
  for all
  using (
    is_admin()
    or exists (
      select 1 from topics t where t.id = topic_resources.topic_id and t.course_id is not null and is_instructor_of_course(t.course_id)
    )
  )
  with check (
    is_admin()
    or exists (
      select 1 from topics t where t.id = topic_resources.topic_id and t.course_id is not null and is_instructor_of_course(t.course_id)
    )
  );
