import type { HomeQuestionOfDay, QuestionOfDayAttempt } from '@/types/entities';

/** Row shape of `home_questions_of_day` (015_question_of_day.sql). */
export interface HomeQuestionOfDayRow {
  id: string;
  question_id: string;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  sort_order: number;
}

export function mapHomeQuestionOfDay(row: HomeQuestionOfDayRow): HomeQuestionOfDay {
  return {
    id: row.id,
    questionId: row.question_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    isActive: row.is_active,
    sortOrder: row.sort_order,
  };
}

/** Row shape of `question_of_day_attempts` (015_question_of_day.sql). */
export interface QuestionOfDayAttemptRow {
  id: string;
  user_id: string;
  question_of_day_id: string;
  question_id: string;
  selected_choice_id: string;
  is_correct: boolean;
  answered_at: string;
}

export function mapQuestionOfDayAttempt(row: QuestionOfDayAttemptRow): QuestionOfDayAttempt {
  return {
    id: row.id,
    userId: row.user_id,
    questionOfDayId: row.question_of_day_id,
    questionId: row.question_id,
    selectedChoiceId: row.selected_choice_id,
    isCorrect: row.is_correct,
    answeredAt: row.answered_at,
  };
}
