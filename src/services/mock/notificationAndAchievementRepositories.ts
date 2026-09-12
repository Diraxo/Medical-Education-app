import type { UUID } from '@/types/entities';
import type { AchievementRepository, NotificationRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';

export const notificationRepository: NotificationRepository = {
  async listNotifications(userId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb
        .get('notifications')
        .filter((n) => n.userId === userId)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    );
  },
  async markRead(id: UUID) {
    await mockDb.mutate('notifications', (current) =>
      current.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
  },
};

export const achievementRepository: AchievementRepository = {
  async listAchievements() {
    return withLatency(catalog.achievements);
  },
  async listUserAchievements(userId: UUID) {
    await mockDb.ready();
    return withLatency(mockDb.get('userAchievements').filter((a) => a.userId === userId));
  },
};
