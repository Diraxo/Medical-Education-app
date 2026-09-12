import type { Chapter, Subject, Topic, UUID } from '@/types/entities';
import type { SubjectRepository } from '@/services/api/repositories';
import { catalog, withLatency } from './db';

export const subjectRepository: SubjectRepository = {
  async listSubjects(categoryId?: UUID) {
    const subjects = catalog.subjects ?? [];
    if (categoryId) {
      return withLatency(subjects.filter((s) => s.categoryId === categoryId));
    }
    return withLatency(subjects);
  },

  async getSubject(id: UUID) {
    return withLatency((catalog.subjects ?? []).find((s) => s.id === id));
  },

  async listSubjectsForCourse(courseId: UUID) {
    return withLatency((catalog.subjects ?? []).filter((s) => s.courseId === courseId));
  },

  async listChapters(subjectId: UUID) {
    const chapters = (catalog.chapters ?? []).filter((c) => c.subjectId === subjectId);
    return withLatency(chapters.sort((a, b) => a.order - b.order));
  },

  async getChapter(id: UUID) {
    return withLatency((catalog.chapters ?? []).find((c) => c.id === id));
  },

  async listTopics(chapterId: UUID) {
    const topics = (catalog.topics ?? []).filter((t) => t.chapterId === chapterId);
    return withLatency(topics.sort((a, b) => a.order - b.order));
  },

  async getTopic(id: UUID) {
    return withLatency((catalog.topics ?? []).find((t) => t.id === id));
  },
};
