import type { AnswerChoice, Question } from '@/types/entities';

export interface AnswerChoiceRow {
  id: string;
  question_id: string;
  text: string;
  is_correct: boolean;
  sort_order: number;
  created_at?: string;
}

export function mapAnswerChoice(row: AnswerChoiceRow): AnswerChoice {
  return {
    id: row.id,
    questionId: row.question_id,
    text: row.text,
    isCorrect: row.is_correct,
  };
}

export interface QuestionRow {
  id: string;
  quiz_id: string | null;
  sort_order: number | null;
  subject_id: string | null;
  chapter_id: string | null;
  topic_id: string | null;
  course_id: string | null;
  prompt: string;
  explanation: string;
  image_url: string | null;
  correct_answer_id: string | null;
  difficulty: Question['difficulty'] | null;
  question_type: Question['questionType'] | null;
  tags: string[] | null;
  source: string | null;
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, answer_choices(...))')`
  answer_choices?: { id: string; sort_order: number }[] | null;
  // Embedded via Postgrest `select('*, question_exam_categories(exam_category_id)')`
  question_exam_categories?: { exam_category_id: string }[] | null;
}

/**
 * `bookmarkedQuestionIds` is resolved separately (bookmarks.target_id is a
 * polymorphic column with no real FK Postgrest can embed through — see
 * questionRepository.ts) and merged in here. Undefined means "not resolved
 * for this call" (e.g. no authenticated session), which maps to `undefined`
 * rather than a false denormalized claim of "not bookmarked."
 */
export function mapQuestion(row: QuestionRow, bookmarkedQuestionIds?: Set<string>): Question {
  return {
    id: row.id,
    quizId: row.quiz_id ?? undefined,
    order: row.sort_order ?? undefined,
    subjectId: row.subject_id ?? undefined,
    chapterId: row.chapter_id ?? undefined,
    topicId: row.topic_id ?? undefined,
    courseId: row.course_id ?? undefined,
    prompt: row.prompt,
    explanation: row.explanation,
    imageUrl: row.image_url ?? undefined,
    choiceIds: (row.answer_choices ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => c.id),
    correctAnswerId: row.correct_answer_id ?? undefined,
    difficulty: row.difficulty ?? undefined,
    questionType: row.question_type ?? undefined,
    tags: row.tags ?? undefined,
    source: row.source ?? undefined,
    examCategoryIds: row.question_exam_categories?.length
      ? row.question_exam_categories.map((e) => e.exam_category_id)
      : undefined,
    isBookmarked: bookmarkedQuestionIds ? bookmarkedQuestionIds.has(row.id) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
