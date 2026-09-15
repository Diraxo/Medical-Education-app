import type { ISODateString } from '@/types/entities';

/**
 * Pure learning-streak math — no I/O, no repository access. Callers (see
 * services/mock/homeInsights.ts) supply the actual qualifying activity
 * timestamps (lesson completions, quiz/test/QOTD attempts); this module
 * never fabricates a count.
 */

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 180, 365] as const;

export interface StreakCalculation {
  currentStreakDays: number;
  longestStreakDays: number;
  lastActiveDate?: ISODateString;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Local calendar-date key (not UTC) so "today" matches the device's day. */
function toDateKey(iso: ISODateString): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dateKeyToLocalMidnight(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function dateKeyToDayNumber(key: string): number {
  return Math.round(dateKeyToLocalMidnight(key).getTime() / MS_PER_DAY);
}

/**
 * Computes a real streak from a set of qualifying-activity timestamps.
 * - Normalizes to local calendar dates and dedupes (multiple activities on
 *   the same day count once).
 * - A streak counts as "alive" through today even before today's activity
 *   happens, as long as yesterday had activity — it only breaks once a full
 *   calendar day is skipped entirely.
 * - `longestStreakDays` scans the full history for the longest consecutive
 *   run, independent of whether that run reaches today.
 */
export function calculateLearningStreak(
  activityDates: ISODateString[],
  today: Date = new Date(),
): StreakCalculation {
  const uniqueKeys = Array.from(new Set(activityDates.map(toDateKey))).sort();
  if (uniqueKeys.length === 0) {
    return { currentStreakDays: 0, longestStreakDays: 0 };
  }

  const dayNumbers = uniqueKeys.map(dateKeyToDayNumber);
  const dayNumberSet = new Set(dayNumbers);
  const lastActiveDate = dateKeyToLocalMidnight(uniqueKeys[uniqueKeys.length - 1]).toISOString();

  let longestStreakDays = 1;
  let run = 1;
  for (let i = 1; i < dayNumbers.length; i += 1) {
    run = dayNumbers[i] === dayNumbers[i - 1] + 1 ? run + 1 : 1;
    longestStreakDays = Math.max(longestStreakDays, run);
  }

  const todayDayNumber = dateKeyToDayNumber(toDateKey(today.toISOString()));
  let cursor: number;
  if (dayNumberSet.has(todayDayNumber)) {
    cursor = todayDayNumber;
  } else if (dayNumberSet.has(todayDayNumber - 1)) {
    cursor = todayDayNumber - 1;
  } else {
    return { currentStreakDays: 0, longestStreakDays, lastActiveDate };
  }

  let currentStreakDays = 0;
  while (dayNumberSet.has(cursor)) {
    currentStreakDays += 1;
    cursor -= 1;
  }

  return { currentStreakDays, longestStreakDays, lastActiveDate };
}

/** Highest milestone tier reached — for badge styling only, never a fabricated count. */
export function getStreakMilestone(streakDays: number): number | undefined {
  let milestone: number | undefined;
  for (const tier of STREAK_MILESTONES) {
    if (streakDays >= tier) milestone = tier;
  }
  return milestone;
}
