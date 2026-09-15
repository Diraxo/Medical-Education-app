import type { QBankAttempt, UUID } from '@/types/entities';
import type { QBankAttemptRepository } from '@/services/api/repositories';
import { mockDb, withLatency } from './db';

export const qbankAttemptRepository: QBankAttemptRepository = {
  async submitAttempt(attempt: QBankAttempt) {
    await mockDb.mutate('qbankAttempts', (current) => [...current, attempt]);
    return withLatency(attempt, 150);
  },

  async listAttempts(userId: UUID) {
    await mockDb.ready();
    return withLatency(mockDb.get('qbankAttempts').filter((a) => a.userId === userId));
  },
};
