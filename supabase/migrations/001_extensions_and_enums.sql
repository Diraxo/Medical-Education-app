-- Learnora Phase 3A backend foundation.
-- Extensions and enum types shared across every later migration.
-- See src/types/entities.ts and src/types/video.ts for the TS contract these mirror.

create extension if not exists pgcrypto;

-- Identity
create type user_role as enum ('student', 'instructor', 'admin', 'super_admin');
create type instructor_status as enum ('active', 'suspended', 'pending');

-- Course hierarchy
create type course_level as enum ('beginner', 'intermediate', 'advanced', 'all_levels');
create type course_language as enum ('en', 'so', 'am');
create type course_status as enum ('draft', 'published', 'archived');
create type lesson_kind as enum ('video', 'article', 'assignment');
create type resource_kind as enum ('pdf', 'slides', 'worksheet', 'link', 'doc');

-- Subject / medical taxonomy hierarchy
create type subject_status as enum ('draft', 'published', 'archived');
create type chapter_status as enum ('draft', 'published');
create type topic_kind as enum ('video', 'article', 'interactive');

-- Exams / tests
create type exam_category_status as enum ('active', 'archived');
create type test_type as enum ('video_based', 'predictive', 'practice', 'mock', 'live');
create type test_status as enum ('draft', 'published', 'archived');
create type test_attempt_status as enum ('in_progress', 'submitted', 'reviewed');

-- Quizzes / questions
create type quiz_scope as enum ('lesson', 'module', 'course');
create type quiz_kind as enum ('lesson_check', 'practice_test');
create type question_difficulty as enum ('easy', 'medium', 'hard');
create type question_type as enum ('mcq', 'maq', 'truefalse');

-- Purchases / entitlements
create type purchasable_item_type as enum ('course', 'subject', 'quiz', 'test');
create type purchase_status as enum ('active', 'refunded');
create type bundle_mode as enum ('specific', 'any_count');

-- Enrollment
create type enrollment_status as enum ('active', 'expired', 'refunded');
create type enrollment_source as enum ('mock_free_enroll', 'mock_purchase');

-- Bookmarks / discounts / promotions
create type bookmark_target_type as enum ('lesson', 'resource', 'question', 'course');
create type discount_kind as enum ('percentage', 'fixed');
create type home_promotion_type as enum (
  'featured_course', 'promotional_banner', 'discount_campaign',
  'new_course_announcement', 'featured_instructor', 'learning_recommendation',
  'announcement', 'special_offer'
);
create type promotion_target_type as enum ('course', 'subject', 'quiz', 'test', 'instructor', 'bundle', 'none');

-- Notifications / gamification
create type notification_kind as enum (
  'course_update', 'promotion', 'streak_reminder', 'achievement',
  'certificate_ready', 'quiz_reminder'
);
create type achievement_kind as enum (
  'streak_milestone', 'course_completion', 'quiz_mastery', 'weekly_goal',
  'first_course', 'note_taker'
);

-- Video / downloads
create type video_provider as enum ('mock_local', 'mock_remote', 'cloudflare_stream');
create type download_target_type as enum ('lesson_video', 'resource');
create type download_status as enum ('queued', 'downloading', 'paused', 'completed', 'failed', 'cancelled');

-- Shared helper: keeps `updated_at` current on any table that has the column.
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
