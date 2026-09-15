import type { UUID } from '@/types/entities';
import type { QuestionFilters, QuestionRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { mapAnswerChoice, mapQuestion, type QuestionRow } from '../mappers/question';

const QUESTION_SELECT = '*, answer_choices(id, sort_order), question_exam_categories(exam_category_id)';

/**
 * The caller's own bookmarked question ids, or `undefined` when there is no
 * authenticated session. `bookmarks.target_id` is a polymorphic column (see
 * 013_social.sql) with no real FK Postgrest can embed through, so this is a
 * deliberate second query merged in-memory rather than a join — the same
 * shape of composition progressRepository.ts uses to resolve a Topic's
 * lesson link. This never widens what Postgres RLS otherwise allows: a
 * signed-in user's `bookmarks` rows are already restricted to their own by
 * RLS (013_social.sql bookmarks_owner), so this is strictly narrower/equal
 * to what the DB would return anyway.
 */
async function getOwnBookmarkedQuestionIds(client: ReturnType<typeof getSupabaseClient>): Promise<Set<UUID> | undefined> {
  const { data: userData } = await client.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return undefined;
  const { data, error } = await client
    .from('bookmarks')
    .select('target_id')
    .eq('user_id', userId)
    .eq('target_type', 'question');
  if (error) throw mapPostgrestError(error);
  return new Set((data ?? []).map((r) => r.target_id as string));
}

export const questionRepository: QuestionRepository = {
  async listQuestions(filters?: QuestionFilters) {
    const client = getSupabaseClient();
    const bookmarkedIds = await getOwnBookmarkedQuestionIds(client);

    if (filters?.isBookmarked && (!bookmarkedIds || bookmarkedIds.size === 0)) {
      return [];
    }

    // topicIds/examCategoryIds are genuine many-to-many relationships
    // (topic_questions / question_exam_categories) — a Question does not
    // carry an array of topic ids itself (only the single `topic_id` column,
    // mapped straight through above), so filtering on them embeds the join
    // table with `!inner` and filters through it, rather than assuming a
    // single questions.topic_id column captures every membership. Using
    // `!inner` here also narrows the embedded rows themselves to the
    // matching ids, which only affects the (UI-unconsumed) `examCategoryIds`
    // field's completeness when that filter is active — never a security
    // boundary, so that's an acceptable trade for a single, simple query.
    const selectParts = [
      '*',
      'answer_choices(id, sort_order)',
      filters?.examCategoryIds?.length
        ? 'question_exam_categories!inner(exam_category_id)'
        : 'question_exam_categories(exam_category_id)',
    ];
    if (filters?.topicIds?.length) selectParts.push('topic_questions!inner(topic_id)');

    let query = client.from('questions').select(selectParts.join(', '));

    if (filters?.subjectIds?.length) query = query.in('subject_id', filters.subjectIds);
    if (filters?.chapterIds?.length) query = query.in('chapter_id', filters.chapterIds);
    if (filters?.courseIds?.length) query = query.in('course_id', filters.courseIds);
    if (filters?.difficulty) query = query.eq('difficulty', filters.difficulty);
    if (filters?.tags?.length) query = query.overlaps('tags', filters.tags);
    if (filters?.topicIds?.length) query = query.in('topic_questions.topic_id', filters.topicIds);
    if (filters?.examCategoryIds?.length) {
      query = query.in('question_exam_categories.exam_category_id', filters.examCategoryIds);
    }
    if (filters?.isBookmarked && bookmarkedIds) query = query.in('id', Array.from(bookmarkedIds));

    const offset = filters?.offset ?? 0;
    if (filters?.limit !== undefined) {
      query = query.range(offset, offset + filters.limit - 1);
    } else if (offset > 0) {
      // No page size given alongside an offset — mirror the mock's
      // "slice(offset)" (everything from offset onward) with a generous
      // upper bound rather than leaving `to` unset, which supabase-js
      // requires for `.range()`.
      query = query.range(offset, offset + 100_000);
    }

    const { data, error } = await query;
    if (error) throw mapPostgrestError(error);
    return (data as unknown as QuestionRow[] ?? []).map((row) => mapQuestion(row, bookmarkedIds));
  },

  async getQuestion(id: UUID) {
    const client = getSupabaseClient();
    const bookmarkedIds = await getOwnBookmarkedQuestionIds(client);
    const { data, error } = await client.from('questions').select(QUESTION_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapQuestion(data as unknown as QuestionRow, bookmarkedIds) : undefined;
  },

  async listQuestionsForQuiz(quizId: UUID) {
    const client = getSupabaseClient();
    const bookmarkedIds = await getOwnBookmarkedQuestionIds(client);
    const { data, error } = await client
      .from('quiz_questions')
      .select(`sort_order, questions(${QUESTION_SELECT})`)
      .eq('quiz_id', quizId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return ((data ?? []) as unknown as { questions: QuestionRow | null }[])
      .map((row) => row.questions)
      .filter((row): row is QuestionRow => !!row)
      .map((row) => mapQuestion(row, bookmarkedIds));
  },

  async listQuestionsForTest(testId: UUID) {
    const client = getSupabaseClient();
    const bookmarkedIds = await getOwnBookmarkedQuestionIds(client);
    const { data, error } = await client
      .from('test_questions')
      .select(`sort_order, questions(${QUESTION_SELECT})`)
      .eq('test_id', testId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return ((data ?? []) as unknown as { questions: QuestionRow | null }[])
      .map((row) => row.questions)
      .filter((row): row is QuestionRow => !!row)
      .map((row) => mapQuestion(row, bookmarkedIds));
  },

  async listQuestionsForTopic(topicId: UUID) {
    const client = getSupabaseClient();
    const bookmarkedIds = await getOwnBookmarkedQuestionIds(client);
    const { data, error } = await client
      .from('topic_questions')
      .select(`sort_order, questions(${QUESTION_SELECT})`)
      .eq('topic_id', topicId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return ((data ?? []) as unknown as { questions: QuestionRow | null }[])
      .map((row) => row.questions)
      .filter((row): row is QuestionRow => !!row)
      .map((row) => mapQuestion(row, bookmarkedIds));
  },

  async listQuestionsForExam(examCategoryId: UUID) {
    const client = getSupabaseClient();
    const bookmarkedIds = await getOwnBookmarkedQuestionIds(client);
    const { data, error } = await client
      .from('question_exam_categories')
      .select(`questions(${QUESTION_SELECT})`)
      .eq('exam_category_id', examCategoryId);
    if (error) throw mapPostgrestError(error);
    return ((data ?? []) as unknown as { questions: QuestionRow | null }[])
      .map((row) => row.questions)
      .filter((row): row is QuestionRow => !!row)
      .map((row) => mapQuestion(row, bookmarkedIds));
  },

  async listChoicesForQuestion(questionId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('answer_choices')
      .select('*')
      .eq('question_id', questionId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapAnswerChoice);
  },
};
