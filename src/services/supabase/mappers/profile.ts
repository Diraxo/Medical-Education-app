import type { Student } from '@/types/entities';

export interface StudentProfileRow {
  id: string;
  role: string;
  full_name: string;
  avatar_url: string | null;
  email: string | null;
  country: string | null;
  city: string | null;
  languages: string[] | null;
  bio: string | null;
  streak_days: number;
  xp: number;
  level: number;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * `streak_days` is a trigger-free snapshot column, not the canonical streak
 * (see profiles.streak_days comment in 002_identity.sql) — real streak
 * computation is StreakRepository, out of scope for this phase. Mirrored
 * into both fields here only because Student.streak (deprecated) still
 * requires a StreakSummary shape.
 */
export function mapProfileToStudent(row: StudentProfileRow): Student {
  return {
    id: row.id,
    role: 'student',
    name: row.full_name,
    email: row.email ?? '',
    avatarUrl: row.avatar_url ?? undefined,
    country: row.country ?? undefined,
    city: row.city ?? undefined,
    languages: row.languages ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    bio: row.bio ?? undefined,
    streak: {
      currentStreakDays: row.streak_days,
      longestStreakDays: row.streak_days,
      lastActiveDate: undefined,
    },
    xp: row.xp,
    level: row.level,
    onboardingCompletedAt: row.onboarding_completed_at ?? undefined,
  };
}
