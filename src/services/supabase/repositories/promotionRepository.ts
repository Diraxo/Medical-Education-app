import type { UUID } from '@/types/entities';
import type { PromotionRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { mapDiscount, mapHomePromotion, type DiscountRow, type HomePromotionRow } from '../mappers/promotion';

const DISCOUNT_SELECT = '*, discount_courses(course_id), discount_tests(test_id)';
// `!inner` on discount_courses so filtering by `discount_courses.course_id`
// restricts which *discounts* rows come back, not just which embedded rows —
// a plain (non-inner) embed filter only narrows the nested array and still
// returns every discount.
const DISCOUNT_SELECT_FOR_COURSE = '*, discount_courses!inner(course_id), discount_tests(test_id)';

// `discounts_select`/`home_promotions_select` (014_promotions_discounts.sql)
// are both `using (true)` — public, read-only tables, no session required.
export const promotionRepository: PromotionRepository = {
  async listHomePromotions() {
    const client = getSupabaseClient();
    const now = new Date().toISOString();
    const { data, error } = await client
      .from('home_promotions')
      .select('*')
      .eq('is_active', true)
      .lte('start_date', now)
      .gte('end_date', now)
      .order('priority', { ascending: true });
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map((row) => mapHomePromotion(row as HomePromotionRow));
  },

  async listActiveDiscounts() {
    const client = getSupabaseClient();
    const now = new Date().toISOString();
    const { data, error } = await client
      .from('discounts')
      .select(DISCOUNT_SELECT)
      .eq('is_active', true)
      .lte('start_date', now)
      .gte('end_date', now);
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map((row) => mapDiscount(row as unknown as DiscountRow));
  },

  async getDiscountForCourse(courseId: UUID) {
    const client = getSupabaseClient();
    const now = new Date().toISOString();
    const { data, error } = await client
      .from('discounts')
      .select(DISCOUNT_SELECT_FOR_COURSE)
      .eq('is_active', true)
      .lte('start_date', now)
      .gte('end_date', now)
      .eq('discount_courses.course_id', courseId)
      .limit(1);
    if (error) throw mapPostgrestError(error);
    const rows = (data ?? []) as unknown as DiscountRow[];
    return rows.length > 0 ? mapDiscount(rows[0]) : undefined;
  },
};
