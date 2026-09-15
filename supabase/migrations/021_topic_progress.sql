-- Standalone Topic progress (Phase 3B.1). A Topic derived from a Lesson
-- (topics.lesson_id set) already shares that Lesson's lesson_progress row —
-- see resolveTopicLesson() in progressRepository.ts. A standalone Topic (no
-- linked lesson, e.g. a QBank-only subject with no courseId) has no
-- lesson_progress row it can legally reference under that schema, since
-- lesson_progress.lesson_id is a NOT NULL FK to lessons.id. Standalone
-- Topics are genuine learner-facing units (their own screen, their own
-- completion action, consumed by chapter/subject progress UI), so this adds
-- a dedicated table for them rather than fabricating a Lesson/Course.

create table topic_progress (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null references auth.users(id),
  topic_id              uuid not null references topics(id) on delete cascade,
  completed             boolean not null default false,
  last_position_seconds int not null default 0,
  completed_at          timestamptz,
  updated_at            timestamptz not null default now(),
  unique (user_id, topic_id)
);

create index topic_progress_user_id_idx on topic_progress(user_id);
create index topic_progress_topic_id_idx on topic_progress(topic_id);

create trigger topic_progress_set_updated_at
  before update on topic_progress for each row execute function set_updated_at();

alter table topic_progress enable row level security;

create policy topic_progress_owner on topic_progress
  for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
