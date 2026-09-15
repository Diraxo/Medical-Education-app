import type { CourseProgressSummary, LessonProgress, UUID } from '@/types/entities';
import type { ProgressRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';

function orderedLessonIdsForCourse(courseId: UUID): UUID[] {
  const courseModules = catalog.modules.filter((m) => m.courseId === courseId).sort((a, b) => a.order - b.order);
  const ids: UUID[] = [];
  courseModules.forEach((m) => {
    catalog.lessons
      .filter((l) => l.moduleId === m.id)
      .sort((a, b) => a.order - b.order)
      .forEach((l) => ids.push(l.id));
  });
  return ids;
}

function summarize(userId: UUID, courseId: UUID, allProgress: LessonProgress[]): CourseProgressSummary {
  const lessonIds = orderedLessonIdsForCourse(courseId);
  const byLesson = new Map(
    allProgress.filter((p) => p.userId === userId && p.courseId === courseId).map((p) => [p.lessonId, p]),
  );
  const completedLessonCount = lessonIds.filter((id) => byLesson.get(id)?.completed).length;
  const lastLessonId =
    [...lessonIds].reverse().find((id) => byLesson.has(id)) ?? lessonIds[0];

  const remainingLessons = catalog.lessons.filter(
    (l) => l.courseId === courseId && !byLesson.get(l.id)?.completed,
  );
  const estimatedRemainingMinutes = Math.round(
    remainingLessons.reduce((sum, l) => sum + l.durationSeconds, 0) / 60,
  );

  return {
    courseId,
    completedLessonCount,
    totalLessonCount: lessonIds.length,
    percentComplete: lessonIds.length === 0 ? 0 : Math.round((completedLessonCount / lessonIds.length) * 100),
    lastLessonId,
    estimatedRemainingMinutes,
  };
}

export const progressRepository: ProgressRepository = {
  async getLessonProgress(userId: UUID, lessonId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb.get('lessonProgress').find((p) => p.userId === userId && p.lessonId === lessonId),
      100,
    );
  },
  async upsertLessonProgress(progress: LessonProgress) {
    await mockDb.mutate('lessonProgress', (current) => {
      const idx = current.findIndex((p) => p.userId === progress.userId && p.lessonId === progress.lessonId);
      if (idx === -1) return [...current, progress];
      const next = [...current];
      next[idx] = progress;
      return next;
    });
    return withLatency(progress, 100);
  },
  async getCourseProgressSummary(userId: UUID, courseId: UUID) {
    await mockDb.ready();
    return withLatency(summarize(userId, courseId, mockDb.get('lessonProgress')), 100);
  },
  async listInProgressCourses(userId: UUID) {
    await mockDb.ready();
    const enrolledCourseIds = mockDb
      .get('enrollments')
      .filter((e) => e.userId === userId && e.status === 'active')
      .map((e) => e.courseId);
    const summaries = enrolledCourseIds.map((courseId) =>
      summarize(userId, courseId, mockDb.get('lessonProgress')),
    );
    return withLatency(summaries.filter((s) => s.completedLessonCount < s.totalLessonCount));
  },
  
  // Phase 3: Topic progress. A Topic derived from a Lesson (Topic.lessonId
  // set) shares that Lesson's LessonProgress row — otherwise a student who
  // studies via Subject/Chapter/Topic and one who studies via the linked
  // Course/Module/Lesson would silently write to two different rows for what
  // the entity model calls "the same content," and neither the course's
  // aggregate progress nor the topic's own completion badge would ever see
  // the other path's activity. Topics with no linked lesson keep using their
  // own id as the key, same as before.
  async getTopicProgress(userId: UUID, topicId: UUID) {
    await mockDb.ready();
    const topic = catalog.topics?.find((t) => t.id === topicId);
    const key = topic?.lessonId ?? topicId;
    return withLatency(
      mockDb.get('lessonProgress').find((p) => p.userId === userId && p.lessonId === key),
      100,
    );
  },

  async upsertTopicProgress(progress: LessonProgress) {
    const topic = catalog.topics?.find((t) => t.id === progress.lessonId);
    const resolved: LessonProgress = topic?.lessonId
      ? { ...progress, lessonId: topic.lessonId, courseId: topic.courseId ?? progress.courseId }
      : progress;
    await mockDb.mutate('lessonProgress', (current) => {
      const idx = current.findIndex((p) => p.userId === resolved.userId && p.lessonId === resolved.lessonId);
      if (idx === -1) return [...current, resolved];
      const next = [...current];
      next[idx] = resolved;
      return next;
    });
    return withLatency(resolved, 100);
  },
  
  async getSubjectProgressSummary(userId: UUID, subjectId: UUID) {
    await mockDb.ready();
    // For Phase 3: aggregate progress across topics in subject
    // This is a placeholder implementation; real version would sum topic progress
    return withLatency(
      {
        courseId: subjectId, // repurposed for subject tracking
        completedLessonCount: 0,
        totalLessonCount: 0,
        percentComplete: 0,
        estimatedRemainingMinutes: 0,
      },
      100,
    );
  },
};
