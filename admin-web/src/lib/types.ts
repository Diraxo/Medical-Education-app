import type { Database } from './database.types';

type Tables = Database['public']['Tables'];

export type Row<T extends keyof Tables> = Tables[T]['Row'];
export type Insert<T extends keyof Tables> = Tables[T]['Insert'];
export type Update<T extends keyof Tables> = Tables[T]['Update'];

export type Category = Row<'categories'>;
export type Subcategory = Row<'subcategories'>;
export type Course = Row<'courses'>;
export type Module = Row<'modules'>;
export type Lesson = Row<'lessons'>;
export type Resource = Row<'resources'>;
export type VideoSource = Row<'video_sources'>;
export type Subject = Row<'subjects'>;
export type Chapter = Row<'chapters'>;
export type Topic = Row<'topics'>;
export type Question = Row<'questions'>;
export type AnswerChoice = Row<'answer_choices'>;
export type ExamCategory = Row<'exam_categories'>;
export type Test = Row<'tests'>;
export type TestQuestion = Row<'test_questions'>;
export type Quiz = Row<'quizzes'>;
export type QuizQuestion = Row<'quiz_questions'>;
export type Achievement = Row<'achievements'>;
export type CourseBundle = Row<'course_bundles'>;
export type HomePromotion = Row<'home_promotions'>;
export type Discount = Row<'discounts'>;
export type HomeQuestionOfDay = Row<'home_questions_of_day'>;
export type Profile = Row<'profiles'>;
export type InstructorProfile = Row<'instructor_profiles'>;
export type Enrollment = Row<'enrollments'>;
export type Purchase = Row<'purchases'>;

export function formatDualPrice(etb: number, usd: number): string {
  return `${etb.toLocaleString()} ETB / $${usd.toLocaleString()}`;
}

export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export function toDateTimeInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
