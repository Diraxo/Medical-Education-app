import type { Student } from '@/types/entities';

const now = new Date().toISOString();

/**
 * Mock/demo credentials only — never wired to a real authentication service.
 * See services/mock/authRepository.ts for the (mock) credential check.
 */
export const DEMO_STUDENT_EMAIL = 'student@example.com';
export const DEMO_STUDENT_PASSWORD = 'password';

/**
 * A genuine blank-slate demo account — zero enrollments/purchases/progress/
 * attempts anywhere in the seed data — so the Home screen's New/no-purchase
 * state can be verified against real (empty) data instead of a UI toggle.
 */
export const DEMO_NEW_STUDENT_EMAIL = 'newlearner@example.com';
export const DEMO_NEW_STUDENT_PASSWORD = 'password';

export const students: Student[] = [
  {
    id: 'student_mohamed_hassan',
    role: 'student',
    name: 'Mohamed Hassan',
    email: DEMO_STUDENT_EMAIL,
    avatarUrl: 'https://i.pravatar.cc/300?img=68',
    country: 'Somaliland',
    city: 'Hargeisa',
    languages: ['en', 'so'],
    bio: 'Learning web development and business skills to start a small tech shop in Hargeisa.',
    streak: { currentStreakDays: 7, longestStreakDays: 12, lastActiveDate: now },
    xp: 1280,
    level: 4,
    onboardingCompletedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'student_ayaan_cabdi',
    role: 'student',
    name: 'Ayaan Cabdi',
    email: 'ayaan.cabdi@example.com',
    avatarUrl: 'https://i.pravatar.cc/300?img=47',
    country: 'Somalia',
    city: 'Mogadishu',
    languages: ['en', 'so'],
    bio: 'Preparing for university while building English and study skills.',
    streak: { currentStreakDays: 2, longestStreakDays: 5, lastActiveDate: now },
    xp: 340,
    level: 1,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'student_hana_yusuf',
    role: 'student',
    name: 'Hana Yusuf',
    email: DEMO_NEW_STUDENT_EMAIL,
    avatarUrl: 'https://i.pravatar.cc/300?img=32',
    country: 'Somalia',
    city: 'Garowe',
    languages: ['en', 'so'],
    bio: 'Just getting started on Learnora.',
    streak: { currentStreakDays: 0, longestStreakDays: 0 },
    xp: 0,
    level: 1,
    onboardingCompletedAt: now,
    createdAt: now,
    updatedAt: now,
  },
];
