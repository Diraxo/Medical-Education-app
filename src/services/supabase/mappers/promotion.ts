import type { Discount, DiscountKind, HomePromotion, HomePromotionType, PromotionTargetType } from '@/types/entities';

export interface HomePromotionRow {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  type: HomePromotionType;
  target_type: PromotionTargetType;
  target_id: string | null;
  discount_id: string | null;
  start_date: string;
  end_date: string;
  is_active: boolean;
  priority: number;
}

export interface DiscountRow {
  id: string;
  kind: DiscountKind;
  percent_value: number | null;
  fixed_value_etb: number | null;
  fixed_value_usd: number | null;
  start_date: string;
  end_date: string;
  usage_limit: number | null;
  usage_count: number;
  is_active: boolean;
  // Embedded via Postgrest `select('*, discount_courses(course_id), discount_tests(test_id)')`
  discount_courses?: { course_id: string }[] | null;
  discount_tests?: { test_id: string }[] | null;
}

export function mapHomePromotion(row: HomePromotionRow): HomePromotion {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    imageUrl: row.image_url,
    type: row.type,
    targetType: row.target_type,
    targetId: row.target_id ?? undefined,
    discountId: row.discount_id ?? undefined,
    startDate: row.start_date,
    endDate: row.end_date,
    isActive: row.is_active,
    priority: row.priority,
  };
}

export function mapDiscount(row: DiscountRow): Discount {
  return {
    id: row.id,
    kind: row.kind,
    percentValue: row.percent_value ?? undefined,
    fixedValue:
      row.fixed_value_etb != null && row.fixed_value_usd != null
        ? { etb: row.fixed_value_etb, usd: row.fixed_value_usd }
        : undefined,
    courseIds: row.discount_courses?.map((c) => c.course_id) ?? [],
    testIds: row.discount_tests?.map((t) => t.test_id),
    startDate: row.start_date,
    endDate: row.end_date,
    usageLimit: row.usage_limit ?? undefined,
    usageCount: row.usage_count,
    isActive: row.is_active,
  };
}
