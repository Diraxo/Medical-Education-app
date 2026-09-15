-- Final gated SELECT policies for every Pattern-C table, deferred until now
-- because they depend on the has_course_access()/has_subject_access()/
-- has_test_access()/question_is_visible() helpers defined in 010. Every one
-- of these tables already had RLS enabled (default-deny) since its own
-- creation migration, so there has been no gap.

-- lessons: preview lessons are always visible; everything else requires
-- course access (free, enrolled, admin, or the course's own instructor —
-- all baked into has_course_access()).
create policy lessons_select on lessons
  for select
  using (is_preview or has_course_access(course_id));

-- resources: gated through the owning lesson.
create policy resources_select on resources
  for select
  using (
    exists (
      select 1 from lessons l
      where l.id = resources.lesson_id and (l.is_preview or has_course_access(l.course_id))
    )
  );

create policy topic_resources_select on topic_resources
  for select
  using (
    exists (
      select 1 from topics t
      where t.id = topic_resources.topic_id and (t.is_preview or has_subject_access(t.subject_id))
    )
  );

-- subjects/chapters/topics: gated through the subject-access rule (which
-- itself ORs in the linked-course fallback).
create policy subjects_select on subjects
  for select
  using (has_subject_access(id));

create policy chapters_select on chapters
  for select
  using (has_subject_access(subject_id));

create policy topics_select on topics
  for select
  using (is_preview or has_subject_access(subject_id));

-- tests: gated through the test-access rule (free or direct purchase, no
-- linked-course fallback).
create policy tests_select on tests
  for select
  using (has_test_access(id));

-- quizzes: entirely course-scoped, no standalone free/preview concept.
create policy quizzes_select on quizzes
  for select
  using (has_course_access(course_id));

-- questions/answer_choices: public QBank content is visible to everyone;
-- everything else inherits the visibility of whichever parent reaches it.
create policy questions_select on questions
  for select
  using (question_is_visible(id));

create policy answer_choices_select on answer_choices
  for select
  using (question_is_visible(question_id));

create policy quiz_questions_select on quiz_questions
  for select
  using (exists (select 1 from quizzes qz where qz.id = quiz_questions.quiz_id and has_course_access(qz.course_id)));

create policy topic_questions_select on topic_questions
  for select
  using (exists (select 1 from topics t where t.id = topic_questions.topic_id and has_subject_access(t.subject_id)));

create policy test_questions_select on test_questions
  for select
  using (has_test_access(test_id));

create policy question_exam_categories_select on question_exam_categories
  for select
  using (question_is_visible(question_id));
