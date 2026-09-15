import type { CourseProgressSummary, LessonProgress } from '@/types/entities';

export interface LessonProgressRow {
  id: string;
  user_id: string;
  lesson_id: string;
  course_id: string;
  completed: boolean;
  last_position_seconds: number;
  completed_at: string | null;
  updated_at: string;
}

export function mapLessonProgress(row: LessonProgressRow): LessonProgress {
  return {
    id: row.id,
    userId: row.user_id,
    lessonId: row.lesson_id,
    courseId: row.course_id,
    completed: row.completed,
    lastPositionSeconds: row.last_position_seconds,
    completedAt: row.completed_at ?? undefined,
    updatedAt: row.updated_at,
  };
}

export interface TopicProgressRow {
  id: string;
  user_id: string;
  topic_id: string;
  completed: boolean;
  last_position_seconds: number;
  completed_at: string | null;
  updated_at: string;
}

/**
 * Maps a standalone-topic `topic_progress` row onto the same `LessonProgress`
 * shape `lesson_progress` rows use — the ProgressRepository interface has no
 * separate type for it. `lessonId` carries the topic id (mirrors the
 * caller convention in app/topic/[id].tsx / resolveTopicLesson) and
 * `courseId` is `''`, matching how that screen already builds the record for
 * a topic with no `courseId` (`topic.courseId ?? ''`) — there is no course
 * for a standalone topic to round-trip.
 */
export function mapTopicProgress(row: TopicProgressRow): LessonProgress {
  return {
    id: row.id,
    userId: row.user_id,
    lessonId: row.topic_id,
    courseId: '',
    completed: row.completed,
    lastPositionSeconds: row.last_position_seconds,
    completedAt: row.completed_at ?? undefined,
    updatedAt: row.updated_at,
  };
}

/** Row shape of the `course_progress_summary` view (018_computed_views.sql). */
export interface CourseProgressSummaryRow {
  user_id: string;
  course_id: string;
  completed_lesson_count: number;
  total_lesson_count: number;
  percent_complete: number | string;
  last_lesson_id: string | null;
  estimated_remaining_minutes: number;
}

export function mapCourseProgressSummary(row: CourseProgressSummaryRow): CourseProgressSummary {
  return {
    courseId: row.course_id,
    completedLessonCount: row.completed_lesson_count,
    totalLessonCount: row.total_lesson_count,
    percentComplete: Number(row.percent_complete),
    lastLessonId: row.last_lesson_id ?? undefined,
    estimatedRemainingMinutes: row.estimated_remaining_minutes,
  };
}
