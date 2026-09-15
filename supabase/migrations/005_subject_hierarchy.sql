-- Subject -> Chapter -> Topic: the medical-taxonomy tree that parallels
-- Course -> Module -> Lesson (see the Module/Chapter reconciliation note in
-- src/types/entities.ts). `topics.lesson_id` is a provenance pointer only —
-- Topic content is copied from Lesson at seed time and never re-joined live,
-- so the two trees can drift independently by design. Never turn topics'
-- content columns into generated/joined values off lessons.

create table subjects (
  id                  uuid primary key default gen_random_uuid(),
  category_id         uuid not null references categories(id),
  course_id           uuid references courses(id),
  name                text not null,
  slug                text not null unique,
  description         text,
  icon                text,
  sort_order          int not null default 0,
  -- Denormalized for quick UI display; trigger-maintained (018).
  topic_count         int not null default 0,
  price_etb           numeric(12, 2) not null default 0 check (price_etb >= 0),
  price_usd           numeric(12, 2) not null default 0 check (price_usd >= 0),
  active_discount_id  uuid, -- FK to discounts added in 014_promotions_discounts.sql
  status              subject_status not null default 'draft',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index subjects_category_id_idx on subjects(category_id);
create index subjects_course_id_idx on subjects(course_id);

create trigger subjects_set_updated_at
  before update on subjects for each row execute function set_updated_at();

create table chapters (
  id          uuid primary key default gen_random_uuid(),
  subject_id  uuid not null references subjects(id) on delete cascade,
  course_id   uuid references courses(id),
  title       text not null,
  sort_order  int not null default 0,
  status      chapter_status not null default 'draft',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index chapters_subject_id_idx on chapters(subject_id);

create trigger chapters_set_updated_at
  before update on chapters for each row execute function set_updated_at();

create table topics (
  id                uuid primary key default gen_random_uuid(),
  chapter_id        uuid not null references chapters(id) on delete cascade,
  subject_id        uuid not null references subjects(id) on delete cascade,
  course_id         uuid references courses(id),
  -- Provenance only — see file header. Not dereferenced at read time.
  lesson_id         uuid references lessons(id),
  title             text not null,
  sort_order        int not null default 0,
  kind              topic_kind not null default 'article',
  duration_seconds  int not null default 0,
  video_source_id   uuid references video_sources(id),
  article_body      text,
  is_preview        boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index topics_chapter_id_idx on topics(chapter_id);
create index topics_subject_id_idx on topics(subject_id);

create trigger topics_set_updated_at
  before update on topics for each row execute function set_updated_at();

alter table subjects enable row level security;
alter table chapters enable row level security;
alter table topics enable row level security;

-- Final gated SELECT policies land in 011_content_access_policies.sql (they
-- need has_subject_access()/has_course_access(), defined in 010). RLS is
-- enabled now so there is no default-allow gap in between.
create policy subjects_write on subjects
  for all
  using (is_admin() or (course_id is not null and is_instructor_of_course(course_id)))
  with check (is_admin() or (course_id is not null and is_instructor_of_course(course_id)));

create policy chapters_write on chapters
  for all
  using (is_admin() or (course_id is not null and is_instructor_of_course(course_id)))
  with check (is_admin() or (course_id is not null and is_instructor_of_course(course_id)));

create policy topics_write on topics
  for all
  using (is_admin() or (course_id is not null and is_instructor_of_course(course_id)))
  with check (is_admin() or (course_id is not null and is_instructor_of_course(course_id)));
