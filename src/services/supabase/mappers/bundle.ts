import type { BundleMode, BundlePurchase, CourseBundle, PurchaseStatus } from '@/types/entities';

export interface CourseBundleRow {
  id: string;
  title: string;
  description: string | null;
  mode: BundleMode;
  course_count: number;
  bundle_price_etb: number | string;
  bundle_price_usd: number | string;
  is_active: boolean;
  starts_at: string;
  expires_at: string | null;
  created_at: string;
  // Embedded via `select('*, bundle_courses(course_id), bundle_eligible_courses(course_id)')`
  // (009_purchases_enrollments.sql) — both public-read, admin-write tables.
  bundle_courses?: { course_id: string }[] | null;
  bundle_eligible_courses?: { course_id: string }[] | null;
}

export function mapCourseBundle(row: CourseBundleRow): CourseBundle {
  const courseIds = (row.bundle_courses ?? []).map((c) => c.course_id);
  const eligibleCourseIds = (row.bundle_eligible_courses ?? []).map((c) => c.course_id);
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    mode: row.mode,
    courseIds: row.mode === 'specific' ? courseIds : undefined,
    eligibleCourseIds: eligibleCourseIds.length > 0 ? eligibleCourseIds : undefined,
    courseCount: row.course_count,
    bundlePrice: { etb: Number(row.bundle_price_etb), usd: Number(row.bundle_price_usd) },
    isActive: row.is_active,
    startsAt: row.starts_at,
    expiresAt: row.expires_at ?? undefined,
    createdAt: row.created_at,
  };
}

export interface BundlePurchaseRow {
  id: string;
  user_id: string;
  bundle_id: string;
  total_price_paid_etb: number | string;
  total_price_paid_usd: number | string;
  purchased_at: string;
  status: PurchaseStatus;
  // Embedded via `select('*, bundle_purchase_courses(course_id)')` — the
  // immutable snapshot of which courses this specific purchase granted.
  bundle_purchase_courses?: { course_id: string }[] | null;
}

export function mapBundlePurchase(row: BundlePurchaseRow): BundlePurchase {
  return {
    id: row.id,
    studentId: row.user_id,
    bundleId: row.bundle_id,
    courseIds: (row.bundle_purchase_courses ?? []).map((c) => c.course_id),
    totalPricePaid: { etb: Number(row.total_price_paid_etb), usd: Number(row.total_price_paid_usd) },
    purchasedAt: row.purchased_at,
    status: row.status,
  };
}
