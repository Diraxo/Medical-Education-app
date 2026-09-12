import type { AppNotification } from '@/types/entities';
import { featuredCourseIds } from './courses.featured';

function hoursAgoISO(hours: number): string {
  const d = new Date();
  d.setHours(d.getHours() - hours);
  return d.toISOString();
}

export const notifications: AppNotification[] = [
  {
    id: 'notif_1',
    userId: 'student_mohamed_hassan',
    kind: 'streak_reminder',
    title: "Don't lose your streak 🔥",
    body: "You're on a 7-day streak. Complete one lesson today to keep it going.",
    isRead: false,
    createdAt: hoursAgoISO(2),
  },
  {
    id: 'notif_2',
    userId: 'student_mohamed_hassan',
    kind: 'achievement',
    title: 'Achievement unlocked: Quiz Master',
    body: 'You scored 100% on a lesson quiz in Modern JavaScript & Web Fundamentals.',
    isRead: false,
    createdAt: hoursAgoISO(30),
  },
  {
    id: 'notif_3',
    userId: 'student_mohamed_hassan',
    kind: 'promotion',
    title: 'English for Global Opportunities — 30% off',
    body: 'Limited time discount on one of our top-rated courses.',
    isRead: true,
    createdAt: hoursAgoISO(60),
    deepLink: `/course/${featuredCourseIds.english}`,
  },
  {
    id: 'notif_4',
    userId: 'student_mohamed_hassan',
    kind: 'course_update',
    title: 'New lesson added',
    body: 'Start Your Small Business: From Idea to Launch has a new lesson on marketing.',
    isRead: true,
    createdAt: hoursAgoISO(96),
    deepLink: `/course/${featuredCourseIds.business}`,
  },
  {
    id: 'notif_5',
    userId: 'student_ayaan_cabdi',
    kind: 'quiz_reminder',
    title: 'Finish your quiz',
    body: 'You started a lesson quiz in English for Global Opportunities. Finish it to track your progress.',
    isRead: false,
    createdAt: hoursAgoISO(5),
  },
];
