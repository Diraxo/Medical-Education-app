import type { SupabaseClient } from '@supabase/supabase-js';
import type { Test, TestAttempt, UUID } from '@/types/entities';
import type { TestRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, NotImplementedInSupabaseModeError, RepositoryNetworkError } from '../errors';
import { assertOwnUserId } from '../session';
import { mapTest, mapTestAttempt, type TestAttemptRow, type TestRow } from '../mappers/test';

const TEST_SELECT = '*, test_questions(question_id, sort_order)';

/**
 * `test_question_count()` (022_test_catalog_visibility.sql) mirrors
 * tests_select's own visibility boundary exactly, so it's only ever needed
 * when the embedded `test_questions` came back empty under RLS — a
 * catalog-visible-but-unpurchased paid test has real questions the caller
 * just can't see yet. When the embed already returned rows, that count IS
 * the true count (RLS granted access, so nothing is hidden), and calling the
 * RPC again would be redundant.
 */
async function resolveQuestionCount(client: SupabaseClient, row: TestRow): Promise<number> {
  const visible = row.test_questions ?? [];
  if (visible.length > 0) return visible.length;
  const { data, error } = await client.rpc('test_question_count', { target_test_id: row.id });
  if (error) throw mapPostgrestError(error);
  return data ?? 0;
}

async function mapTestRows(client: SupabaseClient, rows: TestRow[]): Promise<Test[]> {
  return Promise.all(rows.map(async (row) => mapTest(row, await resolveQuestionCount(client, row))));
}

export const testRepository: TestRepository = {
  async listTests(filters) {
    const client = getSupabaseClient();
    let query = client.from('tests').select(TEST_SELECT);
    if (filters?.examCategoryId) query = query.eq('exam_category_id', filters.examCategoryId);
    if (filters?.type) query = query.eq('type', filters.type);
    if (filters?.status) query = query.eq('status', filters.status);
    const { data, error } = await query;
    if (error) throw mapPostgrestError(error);
    return mapTestRows(client, (data ?? []) as unknown as TestRow[]);
  },

  async getTest(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('tests').select(TEST_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    if (!data) return undefined;
    const row = data as unknown as TestRow;
    return mapTest(row, await resolveQuestionCount(client, row));
  },

  async listUpcomingTests() {
    const client = getSupabaseClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await client.from('tests').select(TEST_SELECT).gt('scheduled_start_at', nowIso);
    if (error) throw mapPostgrestError(error);
    return mapTestRows(client, (data ?? []) as unknown as TestRow[]);
  },

  async listLiveTests() {
    const client = getSupabaseClient();
    const nowIso = new Date().toISOString();
    const { data, error } = await client
      .from('tests')
      .select(TEST_SELECT)
      .lte('scheduled_start_at', nowIso)
      .gte('scheduled_end_at', nowIso);
    if (error) throw mapPostgrestError(error);
    return mapTestRows(client, (data ?? []) as unknown as TestRow[]);
  },

  async submitTestAttempt(attempt: TestAttempt) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, attempt.userId);
    const { data, error } = await client
      .from('test_attempts')
      .upsert(
        {
          id: attempt.id,
          user_id: attempt.userId,
          test_id: attempt.testId,
          exam_category_id: attempt.examCategoryId,
          answered: attempt.answeredChoiceIdByQuestionId,
          score_percent: attempt.scorePercent,
          correct_count: attempt.correctCount,
          total_count: attempt.totalCount,
          started_at: attempt.startedAt,
          completed_at: attempt.completedAt ?? null,
          duration_seconds: attempt.durationSeconds ?? null,
          status: attempt.status,
        },
        { onConflict: 'id' },
      )
      .select('*')
      .single();
    if (error) throw mapPostgrestError(error);
    if (!data) throw new RepositoryNetworkError('submitTestAttempt: upsert returned no row.');
    return mapTestAttempt(data as unknown as TestAttemptRow);
  },

  async listAttempts(userId: UUID, testId?: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    let query = client.from('test_attempts').select('*').eq('user_id', userId);
    if (testId) query = query.eq('test_id', testId);
    const { data, error } = await query;
    if (error) throw mapPostgrestError(error);
    return ((data as unknown as TestAttemptRow[]) ?? []).map(mapTestAttempt);
  },

  async getAttempt(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('test_attempts').select('*').eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapTestAttempt(data as unknown as TestAttemptRow) : undefined;
  },

  async purchaseTest() {
    // 009_purchases_enrollments.sql intentionally has NO client-facing INSERT
    // policy on `purchases` — same PHASE 6 boundary as purchaseRepository.ts
    // and enrollmentRepository.ts. Left unimplemented until the real
    // billing/Edge Function architecture lands.
    throw new NotImplementedInSupabaseModeError(
      'Test purchase is not available yet: there is no real payment provider wired up, and the database has no ' +
        'client-callable path to create a purchase (by design — see 009_purchases_enrollments.sql). This will ' +
        'be implemented in the billing integration phase.',
    );
  },
};
