import type { HomeQuestionOfDay } from '@/types/entities';
import { nextId } from './builder';

function hoursFromNowISO(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}
function daysFromNowISO(days: number): string {
  return hoursFromNowISO(days * 24);
}

/**
 * One HomeQuestionOfDay window per day, today back through 6 days ago. This
 * is also what backs the demo streak: the primary demo student (Mohamed)
 * has a real QuestionOfDayAttempt against each of these 7 windows (see
 * data/seed/index.ts), so his streak is a genuinely computed result rather
 * than a hardcoded number. Question ids reference the existing unified
 * Question model (questions.medical.ts) — never a separate entity.
 */
const DAILY_QUESTIONS: { dayOffset: number; questionId: string }[] = [
  { dayOffset: 0, questionId: 'q_path_inflam_1' },
  { dayOffset: -1, questionId: 'q_pharm_gen_3' },
  { dayOffset: -2, questionId: 'q_phys_blood_3' },
  { dayOffset: -3, questionId: 'q_phys_heart_1' },
  { dayOffset: -4, questionId: 'q_anat_lower_bones_3' },
  { dayOffset: -5, questionId: 'q_anat_upper_bones_3' },
  { dayOffset: -6, questionId: 'q_anat_gen_2' },
];

export const homeQuestionsOfDay: HomeQuestionOfDay[] = DAILY_QUESTIONS.map(({ dayOffset, questionId }, index) => ({
  id: nextId('qotd'),
  questionId,
  startsAt: daysFromNowISO(dayOffset),
  endsAt: daysFromNowISO(dayOffset + 1),
  isActive: true,
  sortOrder: index,
}));
