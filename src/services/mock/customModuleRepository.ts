import type { CustomModule, TestAttempt, UUID } from '@/types/entities';
import type { CustomModuleRepository } from '@/services/api/repositories';
import { mockDb, withLatency } from './db';

export const customModuleRepository: CustomModuleRepository = {
  async listCustomModules(userId: UUID) {
    await mockDb.ready();
    const modules = mockDb.get('customModules') || [];
    return withLatency(modules.filter((m: CustomModule) => m.userId === userId));
  },

  async getCustomModule(id: UUID) {
    await mockDb.ready();
    const modules = mockDb.get('customModules') || [];
    return withLatency(modules.find((m: CustomModule) => m.id === id));
  },

  async createCustomModule(module: CustomModule) {
    await mockDb.mutate('customModules', (current) => {
      const mutable = (current as unknown as any[]) || [];
      return [...mutable, module];
    });
    return withLatency(module, 100);
  },

  async deleteCustomModule(id: UUID) {
    await mockDb.mutate('customModules', (current) => {
      const mutable = (current as unknown as any[]) || [];
      return mutable.filter((m: CustomModule) => m.id !== id);
    });
    return withLatency(undefined, 100);
  },

  async submitCustomModuleAttempt(userId: UUID, customModuleId: UUID, attempt: TestAttempt) {
    await mockDb.mutate('testAttempts', (current) => {
      const mutable = (current as unknown as any[]) || [];
      return [...mutable, attempt];
    });
    return withLatency(attempt, 150);
  },
};
