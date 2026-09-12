import type { Achievement, UserAchievement } from '@/types/entities';

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export const achievements: Achievement[] = [
  { id: 'ach_first_course', kind: 'first_course', title: 'First Step', description: 'Enrolled in your first course', icon: 'flag-outline' },
  { id: 'ach_streak_7', kind: 'streak_milestone', title: '7 Day Streak', description: 'Learned 7 days in a row', icon: 'flame-outline' },
  { id: 'ach_quiz_master', kind: 'quiz_mastery', title: 'Quiz Master', description: 'Scored 100% on a quiz', icon: 'ribbon-outline' },
  { id: 'ach_note_taker', kind: 'note_taker', title: 'Note Taker', description: 'Wrote 5 notes while learning', icon: 'create-outline' },
  { id: 'ach_weekly_goal', kind: 'weekly_goal', title: 'Weekly Goal Hit', description: 'Completed your learning goal for the week', icon: 'checkmark-circle-outline' },
  { id: 'ach_course_complete', kind: 'course_completion', title: 'Course Graduate', description: 'Completed an entire course', icon: 'school-outline' },
];

export const userAchievements: UserAchievement[] = [
  { id: 'ua_1', userId: 'student_mohamed_hassan', achievementId: 'ach_first_course', earnedAt: daysAgoISO(40) },
  { id: 'ua_2', userId: 'student_mohamed_hassan', achievementId: 'ach_streak_7', earnedAt: daysAgoISO(0) },
  { id: 'ua_3', userId: 'student_mohamed_hassan', achievementId: 'ach_quiz_master', earnedAt: daysAgoISO(6) },
  { id: 'ua_4', userId: 'student_ayaan_cabdi', achievementId: 'ach_first_course', earnedAt: daysAgoISO(3) },
];
