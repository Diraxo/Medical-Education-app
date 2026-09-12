import type { ExamCategory, UUID } from '@/types/entities';
import type { ExamCategoryRepository } from '@/services/api/repositories';
import { catalog, withLatency } from './db';

export const examCategoryRepository: ExamCategoryRepository = {
  async listExamCategories() {
    return withLatency((catalog.examCategories ?? []).sort((a, b) => a.order - b.order));
  },

  async getExamCategory(id: UUID) {
    return withLatency((catalog.examCategories ?? []).find((ec) => ec.id === id));
  },
};
