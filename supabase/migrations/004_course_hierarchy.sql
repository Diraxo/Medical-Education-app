-- Course -> Module -> Lesson, mirroring src/types/entities.ts Course/Module/Lesson.
-- `lessons.quiz_id` is created WITHOUT its FK constraint here — quizzes doesn't
-- exist until 007_quizzes_questions.sql, which closes this circular
-- dependency (a lesson can have a quiz; a quiz can point back at its lesson).

create table courses (
  id                    uuid primary key default gen_random_uuid(),
  instructor_id         uuid not null references profiles(id),
  category_id           uuid not null references categories(id),
  subcategory_id        uuid references subcategories(id),
  title                 text not null,
  subtitle              text not null default '',
  description           text not null default '',
  learning_outcomes     text[] not null default '{}',
  requirements          text[] not null default '{}',
  thumbnail_url         text not null default '',
  level                 course_level not null default 'all_levels',
  language              course_language not null default 'en',
  status                course_status not null default 'draft',
  -- DualPrice: never derived from one another, both authored directly.
  price_etb             numeric(12, 2) not null default 0 check (price_etb >= 0),
  price_usd             numeric(12, 2) not null default 0 check (price_usd >= 0),
  active_discount_id    uuid, -- FK to discounts added in 014_promotions_discounts.sql
  -- CourseStats: trigger-maintained, never hand-written by app code (018).
  student_count         int not null default 0,
  rating                numeric(3, 2) not null default 0,
  rating_count          int not null default 0,
  total_duration_minutes int not null default 0,
  lesson_count          int not null default 0,
  tags                  text[] not null default '{}',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index courses_instructor_id_idx on courses(instructor_id);
create index courses_category_id_idx on courses(category_id);
create index courses_status_idx on courses(status);

create trigger courses_set_updated_at
  before update on courses for each row execute function set_updated_at();

-- Which exam categories this course prepares for (Course.examCategoryIds).
create table course_exam_categories (
  course_id         uuid not null references courses(id) on delete cascade,
  exam_category_id  uuid not null references exam_categories(id) on delete cascade,
  primary key (course_id, exam_category_id)
);

create table modules (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references courses(id) on delete cascade,
  title       text not null,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index modules_course_id_idx on modules(course_id);

create trigger modules_set_updated_at
  before update on modules for each row execute function set_updated_at();

create table lessons (
  id                uuid primary key default gen_random_uuid(),
  module_id         uuid not null references modules(id) on delete cascade,
  course_id         uuid not null references courses(id) on delete cascade,
  title             text not null,
  sort_order        int not null default 0,
  kind              lesson_kind not null default 'video',
  duration_seconds  int not null default 0,
  video_source_id   uuid references video_sources(id),
  article_body      text,
  -- FK to quizzes added in 007_quizzes_questions.sql once that table exists.
  quiz_id           uuid,
  is_preview        boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index lessons_module_id_idx on lessons(module_id);
create index lessons_course_id_idx on lessons(course_id);

create trigger lessons_set_updated_at
  before update on lessons for each row execute function set_updated_at();

-- Instructor-of-course helper — defined here since it needs `courses` to
-- exist. Referenced by every course-scoped write policy from here on.
create or replace function is_instructor_of_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from courses
    where id = target_course_id and instructor_id = auth.uid()
  ) and is_instructor();
$$;

alter table courses enable row level security;
alter table course_exam_categories enable row level security;
alter table modules enable row level security;
alter table lessons enable row level security;

-- courses/modules: published catalog is public; drafts are visible only to
-- their author and admins. (No purchase/enrollment gating at this level —
-- that only applies to lesson/resource *content*, see 011.)
create policy courses_select on courses
  for select
  using (status = 'published' or is_admin() or is_instructor_of_course(id));

create policy courses_insert on courses
  for insert
  with check (is_admin() or (is_instructor() and instructor_id = auth.uid()));

create policy courses_update on courses
  for update
  using (is_admin() or is_instructor_of_course(id))
  with check (is_admin() or is_instructor_of_course(id));

create policy courses_delete on courses
  for delete
  using (is_admin());

create policy course_exam_categories_select on course_exam_categories
  for select
  using (
    exists (
      select 1 from courses c
      where c.id = course_exam_categories.course_id
        and (c.status = 'published' or is_admin() or is_instructor_of_course(c.id))
    )
  );

create policy course_exam_categories_write on course_exam_categories
  for all
  using (is_admin() or is_instructor_of_course(course_id))
  with check (is_admin() or is_instructor_of_course(course_id));

create policy modules_select on modules
  for select
  using (
    is_admin() or is_instructor_of_course(course_id)
    or exists (select 1 from courses c where c.id = modules.course_id and c.status = 'published')
  );

create policy modules_write on modules
  for all
  using (is_admin() or is_instructor_of_course(course_id))
  with check (is_admin() or is_instructor_of_course(course_id));

-- lessons: gated content (Pattern C). Final SELECT policy is defined in
-- 011_content_access_policies.sql since it needs has_course_access(), which
-- itself needs `enrollments` (009) to exist first. RLS is enabled now
-- (default-deny) so there is no gap.
create policy lessons_write on lessons
  for all
  using (is_admin() or is_instructor_of_course(course_id))
  with check (is_admin() or is_instructor_of_course(course_id));
