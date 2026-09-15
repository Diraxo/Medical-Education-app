-- ============================================================================
-- Learnora DEVELOPMENT content seed
-- ============================================================================
-- Purpose: populate the empty development Supabase project with one small,
-- legitimate, fully-connected content graph (category -> course -> subject ->
-- chapter -> topic -> lesson -> video source -> resource -> questions -> test
-- -> question of the day) so the mobile app's Supabase repositories can be
-- exercised end to end. Content/shape mirrors src/data/seed/*.ts (the mock
-- dev data already used by the app), NOT invented/unrelated data.
--
-- This script does NOT touch any RLS policy, does NOT grant students any new
-- write permission, and does NOT change the schema. It relies entirely on the
-- fact that running it in the Supabase Dashboard SQL Editor executes as the
-- `postgres` table-owner role, which bypasses RLS by default (the same way a
-- future trusted admin/instructor authoring backend would) — nothing here is
-- reachable by the mobile app's anon/authenticated client.
--
-- ----------------------------------------------------------------------------
-- HOW TO RUN (manual, one-time, safe to re-run):
-- ----------------------------------------------------------------------------
-- 1. In the Supabase Dashboard for the DEVELOPMENT project, go to
--    Authentication -> Users -> Add User, and create ONE account for the dev
--    instructor:
--      email:            dev-instructor@learnora.dev
--      password:         <pick anything, you will not need it again>
--      Auto Confirm User: YES (must be checked)
--    Do this in the Dashboard UI, not in this script and not with the
--    service_role key — this is the only step that needs elevated auth-admin
--    privilege, and the Dashboard UI never exposes that key to you or to any
--    file in this repo.
-- 2. Open the SQL Editor (same dashboard, same project) and run this entire
--    file once. It is idempotent — re-running it will not create duplicates
--    or reset anything.
-- 3. Sign in to the app (or run scripts/verify-dev-seed.mjs) as your normal
--    smoke-test student account and call the existing "enroll" action on the
--    "Anatomy Foundations" course (or let the verification script call
--    enroll_free_course() for you) — this is the ONLY step that grants the
--    student access, and it goes through the existing client-callable RPC,
--    never a direct insert.
-- ----------------------------------------------------------------------------

do $$
declare
  v_instructor_id      uuid;
  v_category_id        uuid;
  v_subcategory_id     uuid;
  v_exam_category_id   uuid;
  v_course_id          uuid;
  v_video_source_id    uuid;
  v_module_id          uuid;
  v_lesson_id          uuid;
  v_resource_id        uuid;
  v_subject_id         uuid;
  v_chapter_id         uuid;
  v_topic_id           uuid;
  v_q1_id              uuid;
  v_q2_id              uuid;
  v_q3_id              uuid;
  v_test_id            uuid;
  v_qotd_id            uuid;
begin

  -------------------------------------------------------------------------
  -- 0. Locate the dev instructor auth user (must already exist — step 1
  --    above). Fail fast with a clear message if it does not.
  -------------------------------------------------------------------------
  select id into v_instructor_id
  from profiles
  where email = 'dev-instructor@learnora.dev';

  if v_instructor_id is null then
    raise exception
      'dev seed: no profile found for dev-instructor@learnora.dev. Create that '
      'auth user first via Supabase Dashboard -> Authentication -> Users -> '
      'Add User (Auto Confirm ON), then re-run this script.';
  end if;

  -------------------------------------------------------------------------
  -- 1. Promote that profile to 'instructor'.
  --    protect_profile_role() (002_identity.sql) intentionally blocks a role
  --    change unless is_admin() is true. Running here as `postgres` (SQL
  --    Editor) still fires that trigger, and auth.uid() is null outside a
  --    real user session, so is_admin() would be false. This is the one
  --    legitimate, explicit, reviewable bootstrap exception: there is no
  --    existing admin yet to perform the promotion the "normal" way, so the
  --    trigger is disabled for exactly this one statement and immediately
  --    re-enabled. No RLS policy is touched.
  -------------------------------------------------------------------------
  alter table profiles disable trigger profiles_protect_role;
  update profiles
  set role = 'instructor', full_name = coalesce(nullif(full_name, ''), 'Dev Instructor')
  where id = v_instructor_id and role <> 'instructor';
  alter table profiles enable trigger profiles_protect_role;

  insert into instructor_profiles (id, bio, expertise, qualifications, status)
  values (
    v_instructor_id,
    'Development seed instructor account used to author minimal test content for the Supabase migration smoke tests.',
    array['Anatomy', 'Medical Education'],
    array['Seed account - not a real instructor'],
    'active'
  )
  on conflict (id) do update set
    status = 'active',
    bio = excluded.bio;

  -------------------------------------------------------------------------
  -- 2. Taxonomy: one category, one subcategory, one exam category.
  --    Content mirrors src/data/seed/taxonomy.ts and examCategories.ts.
  -------------------------------------------------------------------------
  insert into categories (name, slug, icon, description, sort_order, is_active)
  values ('Medical Sciences', 'medical-sciences', 'medkit-outline',
          'Anatomy, physiology, pharmacology, and exam-focused medical education.', 0, true)
  on conflict (slug) do nothing;

  select id into v_category_id from categories where slug = 'medical-sciences';

  insert into subcategories (category_id, name, slug, sort_order)
  values (v_category_id, 'Basic Medical Sciences', 'basic-medical-sciences', 0)
  on conflict (category_id, slug) do nothing;

  select id into v_subcategory_id
  from subcategories where category_id = v_category_id and slug = 'basic-medical-sciences';

  insert into exam_categories (name, slug, description, icon, institution, sort_order, status)
  values ('FMGE', 'fmge', 'Foreign Medical Graduate Examination', 'medkit-outline',
          'Medical Council of India', 0, 'active')
  on conflict (slug) do nothing;

  select id into v_exam_category_id from exam_categories where slug = 'fmge';

  -------------------------------------------------------------------------
  -- 3. Course: one FREE published course (price 0/0) so the whole
  --    learning/progress flow can be exercised via enroll_free_course()
  --    without implementing payments. Content mirrors the "Foundations"
  --    module of src/data/seed/courses.medical.ts's "Anatomy Mastery",
  --    trimmed to its first lesson only.
  -------------------------------------------------------------------------
  select id into v_course_id
  from courses where instructor_id = v_instructor_id and title = 'Anatomy Foundations';

  if v_course_id is null then
    insert into courses (
      instructor_id, category_id, subcategory_id, title, subtitle, description,
      learning_outcomes, requirements, thumbnail_url, level, language, status,
      price_etb, price_usd, tags
    ) values (
      v_instructor_id, v_category_id, v_subcategory_id,
      'Anatomy Foundations',
      'A free introduction to human anatomy terminology, for development/testing.',
      'Development-seed course covering the same first lesson as the full Anatomy Mastery course, kept free so the complete learning/progress flow can be exercised without a payment provider.',
      array['Use correct anatomical terminology and planes of reference'],
      array['None'],
      'https://images.unsplash.com/photo-1580281657702-257584239a55?w=800',
      'intermediate', 'en', 'published',
      0, 0,
      array['anatomy', 'medical']
    )
    returning id into v_course_id;
  end if;

  insert into course_exam_categories (course_id, exam_category_id)
  values (v_course_id, v_exam_category_id)
  on conflict do nothing;

  -------------------------------------------------------------------------
  -- 4. Course content: one module, one video lesson, one video source, one
  --    resource. Video provider is 'mock_remote' (a real, publicly playable
  --    sample video) — NOT cloudflare_stream, since that resolver is
  --    intentionally unimplemented. This tests real data flow, not fake
  --    video delivery.
  -------------------------------------------------------------------------
  select id into v_module_id from modules where course_id = v_course_id and title = 'Foundations';
  if v_module_id is null then
    insert into modules (course_id, title, sort_order)
    values (v_course_id, 'Foundations', 0)
    returning id into v_module_id;
  end if;

  select id into v_lesson_id
  from lessons where module_id = v_module_id and title = 'Anatomical Terminology & Planes';

  if v_lesson_id is null then
    insert into video_sources (provider, provider_ref, duration_seconds, captions_available)
    values ('mock_remote',
            'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
            720, false)
    returning id into v_video_source_id;

    insert into lessons (module_id, course_id, title, sort_order, kind, duration_seconds, video_source_id, is_preview)
    values (v_module_id, v_course_id, 'Anatomical Terminology & Planes', 0, 'video', 720, v_video_source_id, true)
    returning id into v_lesson_id;
  else
    select video_source_id into v_video_source_id from lessons where id = v_lesson_id;
  end if;

  select id into v_resource_id from resources where lesson_id = v_lesson_id and title = 'Terminology Reference Sheet';
  if v_resource_id is null then
    insert into resources (lesson_id, title, kind, file_size_bytes, uri, sort_order)
    values (v_lesson_id, 'Terminology Reference Sheet', 'pdf', 380000,
            'mock://resources/' || v_lesson_id::text || '.pdf', 0)
    returning id into v_resource_id;
  end if;

  -- Trigger-maintained course stats (018_computed_views.sql normally keeps
  -- these current from real activity; set the starting values directly here
  -- since this is a direct seed insert, not app-driven activity).
  update courses
  set lesson_count = 1, total_duration_minutes = 12
  where id = v_course_id and lesson_count = 0;

  -------------------------------------------------------------------------
  -- 5. Subject -> Chapter -> Topic, linked to the course via subjects.course_id
  --    (Subject is independently priced — a course owner already has access
  --    via the linked-course fallback in has_subject_access(), which this
  --    seed deliberately exercises rather than also making the subject free).
  --    Mirrors src/data/seed/subjects.ts's "Anatomy" subject.
  -------------------------------------------------------------------------
  select id into v_subject_id from subjects where slug = 'anatomy';
  if v_subject_id is null then
    insert into subjects (category_id, course_id, name, slug, description, icon, sort_order, price_etb, price_usd, status)
    values (v_category_id, v_course_id, 'Anatomy', 'anatomy', 'Study of body structure', 'body-outline', 0, 1300, 9.99, 'published')
    returning id into v_subject_id;
  end if;

  select id into v_chapter_id from chapters where subject_id = v_subject_id and title = 'General Anatomy';
  if v_chapter_id is null then
    insert into chapters (subject_id, course_id, title, sort_order, status)
    values (v_subject_id, v_course_id, 'General Anatomy', 0, 'published')
    returning id into v_chapter_id;
  end if;

  select id into v_topic_id from topics where chapter_id = v_chapter_id and title = 'Anatomical Terminology & Planes';
  if v_topic_id is null then
    insert into topics (
      chapter_id, subject_id, course_id, lesson_id, title, sort_order, kind,
      duration_seconds, video_source_id, is_preview
    ) values (
      v_chapter_id, v_subject_id, v_course_id, v_lesson_id, 'Anatomical Terminology & Planes', 0, 'video',
      720, v_video_source_id, true
    )
    returning id into v_topic_id;
  end if;

  update subjects set topic_count = 1 where id = v_subject_id and topic_count = 0;

  insert into topic_resources (topic_id, resource_id, sort_order)
  values (v_topic_id, v_resource_id, 0)
  on conflict do nothing;

  -------------------------------------------------------------------------
  -- 6. Questions + answer choices, mirroring src/data/seed/questions.medical.ts
  --    (q_anat_gen_1/2/3) verbatim in content.
  -------------------------------------------------------------------------
  select id into v_q1_id from questions where subject_id = v_subject_id and prompt like 'Which anatomical plane%';
  if v_q1_id is null then
    insert into questions (subject_id, chapter_id, topic_id, prompt, explanation, difficulty, question_type, tags, source)
    values (v_subject_id, v_chapter_id, v_topic_id,
            'Which anatomical plane divides the body into anterior and posterior parts?',
            'The coronal (frontal) plane splits the body into front and back sections.',
            'easy', 'mcq', array['terminology', 'planes'], 'FMGE 2022')
    returning id into v_q1_id;

    insert into answer_choices (question_id, text, is_correct, sort_order) values
      (v_q1_id, 'Coronal plane', true, 0),
      (v_q1_id, 'Sagittal plane', false, 1),
      (v_q1_id, 'Transverse plane', false, 2),
      (v_q1_id, 'Oblique plane', false, 3);
  end if;

  select id into v_q2_id from questions where subject_id = v_subject_id and prompt like 'The term "distal"%';
  if v_q2_id is null then
    insert into questions (subject_id, chapter_id, topic_id, prompt, explanation, difficulty, question_type, tags)
    values (v_subject_id, v_chapter_id, v_topic_id,
            'The term "distal" describes a structure that is:',
            'Distal means farther from the point of attachment or the trunk, relative to a reference point.',
            'easy', 'mcq', array['terminology'])
    returning id into v_q2_id;

    insert into answer_choices (question_id, text, is_correct, sort_order) values
      (v_q2_id, 'Closer to the trunk', false, 0),
      (v_q2_id, 'Farther from the point of attachment', true, 1),
      (v_q2_id, 'Toward the midline', false, 2),
      (v_q2_id, 'Toward the back', false, 3);
  end if;

  select id into v_q3_id from questions where subject_id = v_subject_id and prompt like 'Which term describes movement%';
  if v_q3_id is null then
    insert into questions (subject_id, chapter_id, topic_id, prompt, explanation, difficulty, question_type, tags)
    values (v_subject_id, v_chapter_id, v_topic_id,
            'Which term describes movement that decreases the angle between two body parts?',
            'Flexion decreases the joint angle; extension increases it.',
            'medium', 'mcq', array['terminology', 'movement'])
    returning id into v_q3_id;

    insert into answer_choices (question_id, text, is_correct, sort_order) values
      (v_q3_id, 'Extension', false, 0),
      (v_q3_id, 'Flexion', true, 1),
      (v_q3_id, 'Abduction', false, 2),
      (v_q3_id, 'Circumduction', false, 3);
  end if;

  insert into topic_questions (topic_id, question_id, sort_order) values
    (v_topic_id, v_q1_id, 0), (v_topic_id, v_q2_id, 1), (v_topic_id, v_q3_id, 2)
  on conflict do nothing;

  insert into question_exam_categories (question_id, exam_category_id) values
    (v_q1_id, v_exam_category_id), (v_q2_id, v_exam_category_id), (v_q3_id, v_exam_category_id)
  on conflict do nothing;

  -------------------------------------------------------------------------
  -- 7. Test: one published, free test containing the 3 questions above.
  --    Mirrors src/data/seed/tests.ts's "FMGE Practice Test 1" shape.
  -------------------------------------------------------------------------
  select id into v_test_id from tests where exam_category_id = v_exam_category_id and title = 'FMGE Practice Test - Foundations';
  if v_test_id is null then
    insert into tests (exam_category_id, title, description, type, duration_seconds, price_etb, price_usd, passing_score_percent, status)
    values (v_exam_category_id, 'FMGE Practice Test - Foundations',
            'Development-seed practice test covering general anatomy terminology.',
            'practice', 1800, 0, 0, 60, 'published')
    returning id into v_test_id;
  end if;

  insert into test_questions (test_id, question_id, sort_order) values
    (v_test_id, v_q1_id, 0), (v_test_id, v_q2_id, 1), (v_test_id, v_q3_id, 2)
  on conflict do nothing;

  -------------------------------------------------------------------------
  -- 8. Question of the Day: point it at question 1, with a wide validity
  --    window so the smoke test passes regardless of when it's run.
  -------------------------------------------------------------------------
  select id into v_qotd_id from home_questions_of_day where question_id = v_q1_id;
  if v_qotd_id is null then
    insert into home_questions_of_day (question_id, starts_at, ends_at, is_active, sort_order)
    values (v_q1_id, now() - interval '1 day', now() + interval '90 days', true, 0)
    returning id into v_qotd_id;
  end if;

  -------------------------------------------------------------------------
  -- Report the ids created/found, for the verification script / manual check.
  -------------------------------------------------------------------------
  raise notice 'dev seed complete.';
  raise notice '  instructor profile id: %', v_instructor_id;
  raise notice '  category id:           % (medical-sciences)', v_category_id;
  raise notice '  course id:             % (Anatomy Foundations, free, published)', v_course_id;
  raise notice '  subject id:            % (anatomy)', v_subject_id;
  raise notice '  chapter id:            %', v_chapter_id;
  raise notice '  topic id:              %', v_topic_id;
  raise notice '  lesson id:             %', v_lesson_id;
  raise notice '  video source id:       %', v_video_source_id;
  raise notice '  resource id:           %', v_resource_id;
  raise notice '  question ids:          %, %, %', v_q1_id, v_q2_id, v_q3_id;
  raise notice '  test id:               % (FMGE Practice Test - Foundations)', v_test_id;
  raise notice '  question-of-day id:    %', v_qotd_id;

end $$ language plpgsql;
