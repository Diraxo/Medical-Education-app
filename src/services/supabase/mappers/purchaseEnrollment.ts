import type { Enrollment, Purchase } from '@/types/entities';

export interface PurchaseRow {
  id: string;
  user_id: string;
  item_type: Purchase['itemType'];
  item_id: string;
  price_etb_at_purchase: number | string;
  price_usd_at_purchase: number | string;
  purchased_at: string;
  status: Purchase['status'];
  source: string;
}

export function mapPurchase(row: PurchaseRow): Purchase {
  return {
    id: row.id,
    studentId: row.user_id,
    itemType: row.item_type,
    itemId: row.item_id,
    priceAtPurchase: { etb: Number(row.price_etb_at_purchase), usd: Number(row.price_usd_at_purchase) },
    purchasedAt: row.purchased_at,
    status: row.status,
    // DB column is free-form text (future real payment providers); the TS
    // contract only names the mock literal today, so this cast is a known,
    // intentional widening spot — behaviorally inert (display/history only).
    source: row.source as Purchase['source'],
  };
}

export interface EnrollmentRow {
  id: string;
  user_id: string;
  course_id: string;
  purchase_id: string | null;
  status: Enrollment['status'];
  enrolled_at: string;
  expires_at: string | null;
  source: Enrollment['source'];
}

export function mapEnrollment(row: EnrollmentRow): Enrollment {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    purchaseId: row.purchase_id ?? undefined,
    status: row.status,
    enrolledAt: row.enrolled_at,
    expiresAt: row.expires_at ?? undefined,
    source: row.source,
  };
}
