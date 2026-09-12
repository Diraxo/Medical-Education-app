import type { QuizAttempt, UUID } from '@/types/entities';
import type { QuizRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';

export const quizRepository: QuizRepository = {
  async getQuiz(id: UUID) {
    return withLatency(catalog.quizzes.find((q) => q.id === id));
  },
  async listQuestions(quizId: UUID) {
    return withLatency(
      catalog.questions
        .filter((q) => q.quizId === quizId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    );
  },
  async submitAttempt(attempt: QuizAttempt) {
    await mockDb.mutate('quizAttempts', (current) => [...current, attempt]);
    return withLatency(attempt, 150);
  },
  async listAttempts(userId: UUID, quizId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb.get('quizAttempts').filter((a) => a.userId === userId && a.quizId === quizId),
    );
  },
};
