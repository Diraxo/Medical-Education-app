import type { DualPrice, Purchase, PurchasableItemType, UUID } from '@/types/entities';
import type { PurchaseRepository } from '@/services/api/repositories';
import { mockDb, withLatency } from './db';
import { nextId } from '@/data/seed/builder';

export const purchaseRepository: PurchaseRepository = {
  async listPurchases(studentId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb.get('purchases').filter((p) => p.studentId === studentId && p.status === 'active'),
    );
  },

  async hasPurchased(studentId: UUID, itemType: PurchasableItemType, itemId: UUID) {
    await mockDb.ready();
    const found = mockDb
      .get('purchases')
      .some((p) => p.studentId === studentId && p.itemType === itemType && p.itemId === itemId && p.status === 'active');
    return withLatency(found, 80);
  },

  async getPurchase(studentId: UUID, itemType: PurchasableItemType, itemId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb
        .get('purchases')
        .find((p) => p.studentId === studentId && p.itemType === itemType && p.itemId === itemId && p.status === 'active'),
      80,
    );
  },

  async purchase(studentId: UUID, itemType: PurchasableItemType, itemId: UUID, priceAtPurchase: DualPrice) {
    const purchase: Purchase = {
      id: nextId('purchase'),
      studentId,
      itemType,
      itemId,
      priceAtPurchase,
      purchasedAt: new Date().toISOString(),
      status: 'active',
      source: 'mock_purchase',
    };
    await mockDb.mutate('purchases', (current) => [...current, purchase]);
    return withLatency(purchase, 300);
  },
};
