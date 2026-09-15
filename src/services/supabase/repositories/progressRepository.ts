import type { LessonProgress, UUID } from '@/types/entities';
import type { ProgressRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, RepositoryNetworkError } from '../errors';
import { assertOwnUserId } from '../session';
import {
  mapCourseProgressSummary,
  mapLessonProgress,
  mapTopicProgress,
  type LessonProgressRow,
  type TopicProgressRow,
} from '../mappers/progress';

async function getLessonProgressRow(userId: UUID, lessonId: UUID): Promise<LessonProgressRow | null> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('lesson_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('lesson_id', lessonId)
    .maybeSingle();
  if (error) throw mapPostgrestError(error);
  return data;
}

/** Upsert keyed by the `lesson_progress(user_id, lesson_id)` unique constraint — never trusts a client-supplied `id`/`updatedAt`, both are DB-owned. */
async function upsertLessonProgressRow(progress: LessonProgress): Promise<LessonProgressRow> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('lesson_progress')
    .upsert(
      {
        user_id: progress.userId,
        lesson_id: progress.lessonId,
        course_id: progress.courseId,
        completed: progress.completed,
        last_position_seconds: progress.lastPositionSeconds,
        completed_at: progress.completedAt ?? null,
      },
      { onConflict: 'user_id,lesson_id' },
    )
    .select('*')
    .single();
  if (error) throw mapPostgrestError(error);
  return data;
}

async function getTopicProgressRow(userId: UUID, topicId: UUID): Promise<TopicProgressRow | null> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('topic_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('topic_id', topicId)
    .maybeSingle();
  if (error) throw mapPostgrestError(error);
  return data;
}

/** Upsert keyed by the `topic_progress(user_id, topic_id)` unique constraint — never trusts a client-supplied `id`/`updatedAt`, both are DB-owned. */
async function upsertTopicProgressRow(userId: UUID, topicId: UUID, progress: LessonProgress): Promise<TopicProgressRow> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('topic_progress')
    .upsert(
      {
        user_id: userId,
        topic_id: topicId,
        completed: progress.completed,
        last_position_seconds: progress.lastPositionSeconds,
        completed_at: progress.completedAt ?? null,
      },
      { onConflict: 'user_id,topic_id' },
    )
    .select('*')
    .single();
  if (error) throw mapPostgrestError(error);
  return data;
}

interface TopicLessonLink {
  found: boolean;
  lessonId?: UUID;
  courseId?: UUID;
}

/**
 * Resolves a Topic id to the real Lesson id its progress must be stored
 * against. `topics.lesson_id` is provenance-only (005_subject_hierarchy.sql)
 * but is also the ONLY valid FK target `lesson_progress.lesson_id` accepts —
 * a standalone topic (no linked lesson, e.g. a QBank-only subject with no
 * `courseId`) has no row it can legally reference under the current schema.
 */
async function resolveTopicLesson(topicId: UUID): Promise<TopicLessonLink> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('topics')
    .select('lesson_id, course_id')
    .eq('id', topicId)
    .maybeSingle();
  if (error) throw mapPostgrestError(error);
  if (!data) return { found: false };
  return { found: true, lessonId: data.lesson_id ?? undefined, courseId: data.course_id ?? undefined };
}

export const progressRepository: ProgressRepository = {
  async getLessonProgress(userId, lessonId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const row = await getLessonProgressRow(userId, lessonId);
    return row ? mapLessonProgress(row) : undefined;
  },

  async upsertLessonProgress(progress) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, progress.userId);
    const row = await upsertLessonProgressRow(progress);
    return mapLessonProgress(row);
  },

  async getCourseProgressSummary(userId, courseId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('course_progress_summary')
      .select('*')
      .eq('user_id', userId)
      .eq('course_id', courseId)
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    if (data) return mapCourseProgressSummary(data);

    // The view is keyed off an active enrollment row (it joins FROM
    // enrollments) so a viewer who isn't enrolled yet gets no row at all —
    // the interface still promises a CourseProgressSummary, so fall back to
    // an honest zero-progress summary using the course's own
    // trigger-maintained stats (018_computed_views.sql / 004).
    const { data: course, error: courseError } = await client
      .from('courses')
      .select('lesson_count, total_duration_minutes')
      .eq('id', courseId)
      .maybeSingle();
    if (courseError) throw mapPostgrestError(courseError);
    return {
      courseId,
      completedLessonCount: 0,
      totalLessonCount: course?.lesson_count ?? 0,
      percentComplete: 0,
      lastLessonId: undefined,
      estimatedRemainingMinutes: course?.total_duration_minutes ?? 0,
    };
  },

  async listInProgressCourses(userId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client.from('course_progress_summary').select('*').eq('user_id', userId);
    if (error) throw mapPostgrestError(error);
    return (data ?? [])
      .map(mapCourseProgressSummary)
      .filter((s) => s.completedLessonCount < s.totalLessonCount);
  },

  // Phase 3B.1: Topic progress. A Topic derived from a Lesson (topic.lessonId
  // set) shares that Lesson's lesson_progress row — see resolveTopicLesson.
  // A standalone Topic (no linked lesson) gets its own topic_progress row
  // (021_topic_progress.sql) instead of a fabricated lesson_progress row.
  async getTopicProgress(userId, topicId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const link = await resolveTopicLesson(topicId);
    if (!link.found) return undefined;
    if (link.lessonId) {
      const row = await getLessonProgressRow(userId, link.lessonId);
      return row ? mapLessonProgress(row) : undefined;
    }
    const row = await getTopicProgressRow(userId, topicId);
    return row ? mapTopicProgress(row) : undefined;
  },

  async upsertTopicProgress(progress) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, progress.userId);
    // Callers pass the Topic id in `lessonId` (see app/topic/[id].tsx) — mirrors mock/progressRepository.ts's own resolution step.
    const topicId = progress.lessonId;
    const link = await resolveTopicLesson(topicId);
    if (!link.found) {
      throw new RepositoryNetworkError(`Topic ${topicId} was not found.`);
    }
    if (link.lessonId) {
      const resolved: LessonProgress = {
        ...progress,
        lessonId: link.lessonId,
        courseId: link.courseId ?? progress.courseId,
      };
      const row = await upsertLessonProgressRow(resolved);
      return mapLessonProgress(row);
    }
    const row = await upsertTopicProgressRow(progress.userId, topicId, progress);
    return mapTopicProgress(row);
  },

  async getSubjectProgressSummary(userId, subjectId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    // Placeholder, matching services/mock/progressRepository.ts exactly: no
    // UI currently consumes this method, and a real implementation needs
    // per-topic progress data that doesn't exist for standalone topics under
    // the current schema (see upsertTopicProgress above).
    return {
      courseId: subjectId,
      completedLessonCount: 0,
      totalLessonCount: 0,
      percentComplete: 0,
      estimatedRemainingMinutes: 0,
    };
  },
};
