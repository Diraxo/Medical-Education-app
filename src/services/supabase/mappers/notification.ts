import type { Achievement, AchievementKind, AppNotification, NotificationKind, UserAchievement } from '@/types/entities';

export interface NotificationRow {
  id: string;
  user_id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
  deep_link: string | null;
}

export interface AchievementRow {
  id: string;
  kind: AchievementKind;
  title: string;
  description: string;
  icon: string;
  created_at: string;
}

export interface UserAchievementRow {
  id: string;
  user_id: string;
  achievement_id: string;
  earned_at: string;
}

export function mapNotification(row: NotificationRow): AppNotification {
  return {
    id: row.id,
    userId: row.user_id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    isRead: row.is_read,
    createdAt: row.created_at,
    deepLink: row.deep_link ?? undefined,
  };
}

export function mapAchievement(row: AchievementRow): Achievement {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    icon: row.icon,
  };
}

export function mapUserAchievement(row: UserAchievementRow): UserAchievement {
  return {
    id: row.id,
    userId: row.user_id,
    achievementId: row.achievement_id,
    earnedAt: row.earned_at,
  };
}
