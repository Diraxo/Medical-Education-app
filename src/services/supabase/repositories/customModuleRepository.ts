import type { CustomModule, TestAttempt, UUID } from '@/types/entities';
import type { CustomModuleRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, RepositoryNetworkError } from '../errors';
import { assertOwnUserId } from '../session';
import { mapCustomModule, type CustomModuleRow } from '../mappers/customModule';

const CUSTOM_MODULE_SELECT = '*, custom_module_questions(question_id, sort_order)';

// custom_modules/custom_module_questions (012_progress_attempts.sql) are both
// `for all using (user_id = auth.uid() or is_admin())` — full owner CRUD, no
// migration needed for list/get/create/delete.
export const customModuleRepository: CustomModuleRepository = {
  async listCustomModules(userId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('custom_modules')
      .select(CUSTOM_MODULE_SELECT)
      .eq('user_id', userId);
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map((row) => mapCustomModule(row as unknown as CustomModuleRow));
  },

  async getCustomModule(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('custom_modules').select(CUSTOM_MODULE_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapCustomModule(data as unknown as CustomModuleRow) : undefined;
  },

  async createCustomModule(module: CustomModule) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, module.userId);
    // Let Postgres assign the real id — the caller's `module.id` (e.g.
    // `module_${Date.now()}`) is not a valid uuid for this column, and every
    // call site only ever uses the id this method returns, never the one it
    // was given (see app/custom-module/create.tsx).
    const { data: inserted, error: insertError } = await client
      .from('custom_modules')
      .insert({
        user_id: module.userId,
        name: module.name,
        description: module.description ?? null,
        filters: module.filters ?? null,
      })
      .select('*')
      .single();
    if (insertError) throw mapPostgrestError(insertError);
    if (!inserted) throw new RepositoryNetworkError('createCustomModule: insert returned no row.');
    const row = inserted as unknown as CustomModuleRow;

    if (module.questionIds.length > 0) {
      const { error: questionsError } = await client.from('custom_module_questions').insert(
        module.questionIds.map((questionId, index) => ({
          custom_module_id: row.id,
          question_id: questionId,
          sort_order: index,
        })),
      );
      if (questionsError) throw mapPostgrestError(questionsError);
    }

    return mapCustomModule({ ...row, custom_module_questions: module.questionIds.map((question_id, sort_order) => ({ question_id, sort_order })) });
  },

  async deleteCustomModule(id: UUID) {
    const client = getSupabaseClient();
    // custom_module_questions references custom_modules(id) on delete cascade,
    // so deleting the parent row is enough. RLS scopes this to rows the
    // caller owns (or admin); deleting a non-owned/nonexistent id is a no-op,
    // matching the mock repository's behavior.
    const { error } = await client.from('custom_modules').delete().eq('id', id);
    if (error) throw mapPostgrestError(error);
  },

  /**
   * Backed by custom_module_attempts/custom_module_attempt_questions
   * (025_custom_module_attempts.sql), which mirror qbank_attempts /
   * qbank_attempt_questions exactly — see qbankAttemptRepository.ts for the
   * same pattern. The caller (app/qbank/session.tsx) passes a
   * TestAttempt-shaped object with `testId` standing in for the custom
   * module id and `examCategoryId: ''`, but neither of those (nor the
   * return value) is read back afterward — the result screen is built from
   * locally-computed scorePercent/correctCount/totalCount — so this only
   * needs to persist correctly and satisfy the interface's return type.
   */
  async submitCustomModuleAttempt(userId: UUID, customModuleId: UUID, attempt: TestAttempt): Promise<TestAttempt> {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);

    const { data: moduleRow, error: moduleError } = await client
      .from('custom_modules')
      .select('custom_module_questions(question_id, sort_order)')
      .eq('id', customModuleId)
      .single();
    if (moduleError) throw mapPostgrestError(moduleError);
    const orderedQuestionIds = (moduleRow.custom_module_questions ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => q.question_id);
    const questionIds = orderedQuestionIds.length > 0 ? orderedQuestionIds : Object.keys(attempt.answeredChoiceIdByQuestionId);

    const answeredChoiceIds = Object.values(attempt.answeredChoiceIdByQuestionId);
    const correctByChoiceId = new Map<UUID, boolean>();
    if (answeredChoiceIds.length > 0) {
      const { data: choiceRows, error: choiceError } = await client
        .from('answer_choices')
        .select('id, is_correct')
        .in('id', answeredChoiceIds);
      if (choiceError) throw mapPostgrestError(choiceError);
      (choiceRows ?? []).forEach((row) => correctByChoiceId.set(row.id, row.is_correct));
    }

    const { data: attemptRow, error: attemptError } = await client
      .from('custom_module_attempts')
      .insert({
        user_id: userId,
        custom_module_id: customModuleId,
        score_percent: attempt.scorePercent,
        correct_count: attempt.correctCount,
        total_count: attempt.totalCount,
        started_at: attempt.startedAt,
        completed_at: attempt.completedAt ?? null,
      })
      .select('*')
      .single();
    if (attemptError) throw mapPostgrestError(attemptError);
    if (!attemptRow) throw new RepositoryNetworkError('submitCustomModuleAttempt: insert returned no row.');

    if (questionIds.length > 0) {
      const { error: linkError } = await client.from('custom_module_attempt_questions').insert(
        questionIds.map((questionId, index) => {
          const answeredChoiceId = attempt.answeredChoiceIdByQuestionId[questionId] ?? null;
          return {
            custom_module_attempt_id: attemptRow.id,
            question_id: questionId,
            sort_order: index,
            answered_choice_id: answeredChoiceId,
            is_correct: answeredChoiceId ? correctByChoiceId.get(answeredChoiceId) ?? false : false,
          };
        }),
      );
      if (linkError) throw mapPostgrestError(linkError);
    }

    return {
      ...attempt,
      id: attemptRow.id,
      userId: attemptRow.user_id,
      startedAt: attemptRow.started_at,
      completedAt: attemptRow.completed_at ?? undefined,
      createdAt: attemptRow.created_at,
      updatedAt: attemptRow.updated_at,
    };
  },
};
