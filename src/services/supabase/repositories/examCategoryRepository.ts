import type { UUID } from '@/types/entities';
import type { ExamCategoryRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { mapExamCategory } from '../mappers/examCategory';

export const examCategoryRepository: ExamCategoryRepository = {
  async listExamCategories() {
    const client = getSupabaseClient();
    const [{ data: categories, error: categoriesError }, { data: tests, error: testsError }] = await Promise.all([
      client.from('exam_categories').select('*').order('sort_order'),
      client.from('tests').select('id, exam_category_id'),
    ]);
    if (categoriesError) throw mapPostgrestError(categoriesError);
    if (testsError) throw mapPostgrestError(testsError);

    return (categories ?? []).map((category) =>
      mapExamCategory(
        category,
        (tests ?? []).filter((t) => t.exam_category_id === category.id).map((t) => t.id),
      ),
    );
  },

  async getExamCategory(id: UUID) {
    const client = getSupabaseClient();
    const [{ data: category, error: categoryError }, { data: tests, error: testsError }] = await Promise.all([
      client.from('exam_categories').select('*').eq('id', id).maybeSingle(),
      client.from('tests').select('id').eq('exam_category_id', id),
    ]);
    if (categoryError) throw mapPostgrestError(categoryError);
    if (testsError) throw mapPostgrestError(testsError);
    return category ? mapExamCategory(category, (tests ?? []).map((t) => t.id)) : undefined;
  },
};
