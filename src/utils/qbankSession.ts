import type { Question, UUID } from '@/types/entities';

/**
 * Picks up to `sessionLength` questions for a QBank practice session,
 * preferring questions the caller has never seen in a prior qbank_attempts
 * row and only repeating once the eligible pool is exhausted. Mirrors
 * get_qbank_session_questions() (024_qbank_products.sql), which applies the
 * same unseen-first/seen-fallback rule server-side for QBank Products —
 * kept here as a client-side equivalent since the live QBank screen selects
 * questions from ad-hoc Subject/Chapter/Topic filters, not a QBank Product.
 */
export function selectQbankSessionQuestions(
  questions: Question[],
  seenQuestionIds: ReadonlySet<UUID>,
  sessionLength: number,
): Question[] {
  const unseen = shuffle(questions.filter((q) => !seenQuestionIds.has(q.id)));
  const seen = shuffle(questions.filter((q) => seenQuestionIds.has(q.id)));
  return [...unseen, ...seen].slice(0, sessionLength);
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
