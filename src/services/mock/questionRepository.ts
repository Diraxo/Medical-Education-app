import type { Question, UUID } from '@/types/entities';
import type { QuestionFilters, QuestionRepository } from '@/services/api/repositories';
import { catalog, withLatency } from './db';

export const questionRepository: QuestionRepository = {
  async listQuestions(filters?: QuestionFilters) {
    let questions = catalog.questions ?? [];

    if (filters?.subjectIds) {
      questions = questions.filter((q) => filters.subjectIds?.includes(q.subjectId!));
    }
    if (filters?.chapterIds) {
      questions = questions.filter((q) => filters.chapterIds?.includes(q.chapterId!));
    }
    if (filters?.topicIds) {
      questions = questions.filter((q) => filters.topicIds?.includes(q.topicId!));
    }
    if (filters?.courseIds) {
      questions = questions.filter((q) => filters.courseIds?.includes(q.courseId!));
    }
    if (filters?.examCategoryIds) {
      questions = questions.filter((q) =>
        q.examCategoryIds?.some((id) => filters.examCategoryIds?.includes(id))
      );
    }
    if (filters?.difficulty) {
      questions = questions.filter((q) => q.difficulty === filters.difficulty);
    }
    if (filters?.tags) {
      questions = questions.filter((q) =>
        filters.tags?.some((tag) => q.tags?.includes(tag))
      );
    }
    if (filters?.isBookmarked) {
      questions = questions.filter((q) => q.isBookmarked === filters.isBookmarked);
    }

    if (filters?.offset) {
      questions = questions.slice(filters.offset);
    }
    if (filters?.limit) {
      questions = questions.slice(0, filters.limit);
    }

    return withLatency(questions);
  },

  async getQuestion(id: UUID) {
    return withLatency((catalog.questions ?? []).find((q) => q.id === id));
  },

  async listQuestionsForQuiz(quizId: UUID) {
    return withLatency(
      (catalog.questions ?? [])
        .filter((q) => q.quizId === quizId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    );
  },

  async listQuestionsForTest(testId: UUID) {
    const test = (catalog.tests ?? []).find((t) => t.id === testId);
    if (!test) return withLatency([]);
    return withLatency(
      (catalog.questions ?? []).filter((q) => test.questionIds.includes(q.id))
    );
  },

  async listQuestionsForTopic(topicId: UUID) {
    return withLatency(
      (catalog.questions ?? []).filter((q) => q.topicId === topicId)
    );
  },

  async listQuestionsForExam(examCategoryId: UUID) {
    return withLatency(
      (catalog.questions ?? []).filter((q) =>
        q.examCategoryIds?.includes(examCategoryId)
      )
    );
  },

  async listChoicesForQuestion(questionId: UUID) {
    return withLatency((catalog.choices ?? []).filter((c) => c.questionId === questionId));
  },
};
