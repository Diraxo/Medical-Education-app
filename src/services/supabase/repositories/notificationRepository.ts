import type { UUID } from '@/types/entities';
import type { AchievementRepository, NotificationRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { assertOwnUserId } from '../session';
import {
  mapAchievement,
  mapNotification,
  mapUserAchievement,
  type AchievementRow,
  type NotificationRow,
  type UserAchievementRow,
} from '../mappers/notification';

export const notificationRepository: NotificationRepository = {
  async listNotifications(userId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('app_notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw mapPostgrestError(error);
    return (data as NotificationRow[] ?? []).map(mapNotification);
  },

  // No `userId` param, matching the interface exactly — ownership is enforced
  // by RLS alone (app_notifications_update requires user_id = auth.uid()),
  // same convention as socialRepository's deleteNote(id).
  async markRead(id: UUID) {
    const client = getSupabaseClient();
    const { error } = await client.from('app_notifications').update({ is_read: true }).eq('id', id);
    if (error) throw mapPostgrestError(error);
  },
};

export const achievementRepository: AchievementRepository = {
  // Public catalog read (achievements_select allows `true`) — no ownership check needed.
  async listAchievements() {
    const client = getSupabaseClient();
    const { data, error } = await client.from('achievements').select('*').order('created_at');
    if (error) throw mapPostgrestError(error);
    return (data as AchievementRow[] ?? []).map(mapAchievement);
  },

  async listUserAchievements(userId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('user_achievements')
      .select('*')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });
    if (error) throw mapPostgrestError(error);
    return (data as UserAchievementRow[] ?? []).map(mapUserAchievement);
  },
};
