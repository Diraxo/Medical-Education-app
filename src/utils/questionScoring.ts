import type { AnswerChoice } from '@/types/entities';

/**
 * Shared correctness/scoring rules for every question-taking surface (lesson
 * quiz, QBank, tests, custom modules). All three operate on the same unified
 * Question + AnswerChoice entities — this module is the one place that knows
 * how to grade them, so no screen re-implements its own evaluation logic.
 *
 * `AnswerChoice.isCorrect` is always populated and is the source of truth.
 * `Question.correctAnswerId` is a denormalized fast-path that some seed data
 * (lesson quizzes) never set, so it's only used as a fallback when the
 * choices themselves aren't available.
 */
export interface ScorableQuestion {
  id: string;
  correctAnswerId?: string;
  choices: AnswerChoice[];
}

export function isAnswerCorrect(question: ScorableQuestion, selectedChoiceId: string | undefined): boolean {
  if (!selectedChoiceId) return false;
  const selectedChoice = question.choices.find((c) => c.id === selectedChoiceId);
  if (selectedChoice) return selectedChoice.isCorrect;
  return !!question.correctAnswerId && question.correctAnswerId === selectedChoiceId;
}

export function getCorrectChoice(question: ScorableQuestion): AnswerChoice | undefined {
  return question.choices.find((c) => c.isCorrect) ?? question.choices.find((c) => c.id === question.correctAnswerId);
}

export interface ScoreResult {
  correctCount: number;
  totalCount: number;
  scorePercent: number;
}

export function scoreQuestionSet(questions: ScorableQuestion[], answered: Record<string, string>): ScoreResult {
  let correctCount = 0;
  questions.forEach((q) => {
    if (isAnswerCorrect(q, answered[q.id])) correctCount += 1;
  });
  const totalCount = questions.length;
  const scorePercent = totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 100);
  return { correctCount, totalCount, scorePercent };
}
