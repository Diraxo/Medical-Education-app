import type { Discount, HomePromotion } from '@/types/entities';
import { featuredCourseIds } from './courses.featured';
import { medicalCourseIds } from './courses.medical';
import { courseBundles } from './bundles';
import { tests } from './tests';
import { nextId } from './builder';

const predictorGtTest = tests.find((t) => t.id === 'test_predictor_gt')!;

function daysFromNowISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
function daysAgoISO(days: number): string {
  return daysFromNowISO(-days);
}

export const discounts: Discount[] = [
  {
    id: 'discount_english_launch',
    kind: 'percentage',
    percentValue: 30,
    courseIds: [featuredCourseIds.english],
    startDate: daysAgoISO(3),
    endDate: daysFromNowISO(7),
    usageLimit: 500,
    usageCount: 128,
    isActive: true,
  },
  {
    id: 'discount_business_bundle',
    kind: 'fixed',
    fixedValue: { usd: 5, etb: 650 },
    courseIds: [featuredCourseIds.business],
    startDate: daysAgoISO(1),
    endDate: daysFromNowISO(14),
    usageCount: 40,
    isActive: true,
  },
  {
    id: 'discount_eid_anatomy',
    kind: 'percentage',
    percentValue: 40,
    courseIds: [medicalCourseIds.anatomyMastery],
    startDate: daysAgoISO(2),
    endDate: daysFromNowISO(10),
    usageCount: 15,
    isActive: true,
  },
  {
    id: 'discount_predictor_launch',
    kind: 'percentage',
    percentValue: 20,
    courseIds: [],
    testIds: [predictorGtTest.id],
    startDate: daysAgoISO(1),
    endDate: daysFromNowISO(14),
    usageCount: 6,
    isActive: true,
  },
];

export const homePromotions: HomePromotion[] = [
  {
    id: nextId('promo'),
    title: 'Eid Special',
    subtitle: '40% off Anatomy Mastery — valid for a limited time',
    imageUrl: 'https://images.unsplash.com/photo-1580281657702-257584239a55?w=800',
    type: 'discount_campaign',
    targetType: 'course',
    targetId: medicalCourseIds.anatomyMastery,
    discountId: 'discount_eid_anatomy',
    startDate: daysAgoISO(2),
    endDate: daysFromNowISO(10),
    isActive: true,
    priority: 1,
  },
  {
    id: nextId('promo'),
    title: 'New: English for Global Opportunities',
    subtitle: '30% off this week only',
    imageUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800',
    type: 'discount_campaign',
    targetType: 'course',
    targetId: featuredCourseIds.english,
    discountId: 'discount_english_launch',
    startDate: daysAgoISO(3),
    endDate: daysFromNowISO(7),
    isActive: true,
    priority: 2,
  },
  {
    id: nextId('promo'),
    title: 'Featured Instructor: Ahmed Warsame',
    subtitle: 'Top-rated courses in web & mobile development',
    imageUrl: 'https://i.pravatar.cc/600?img=12',
    type: 'featured_instructor',
    targetType: 'instructor',
    targetId: 'instr_ahmed_warsame',
    startDate: daysAgoISO(10),
    endDate: daysFromNowISO(20),
    isActive: true,
    priority: 3,
  },
  {
    id: nextId('promo'),
    title: 'Start Your Small Business',
    subtitle: '$5 off — from idea to launch',
    imageUrl: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?w=800',
    type: 'special_offer',
    targetType: 'course',
    targetId: featuredCourseIds.business,
    discountId: 'discount_business_bundle',
    startDate: daysAgoISO(1),
    endDate: daysFromNowISO(14),
    isActive: true,
    priority: 4,
  },
  {
    id: nextId('promo'),
    title: 'New Course: Modern Livestock Management',
    subtitle: 'Just launched for pastoralist communities',
    imageUrl: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=800',
    type: 'new_course_announcement',
    targetType: 'course',
    targetId: featuredCourseIds.livestock,
    startDate: daysAgoISO(5),
    endDate: daysFromNowISO(30),
    isActive: true,
    priority: 5,
  },
  {
    id: nextId('promo'),
    title: 'Keep your streak alive',
    subtitle: "You're 7 days in — one lesson today keeps it going",
    imageUrl: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800',
    type: 'learning_recommendation',
    targetType: 'none',
    startDate: daysAgoISO(1),
    endDate: daysFromNowISO(1),
    isActive: true,
    priority: 6,
  },
  {
    id: nextId('promo'),
    title: 'Medical Foundations Bundle',
    subtitle: 'Anatomy Mastery + Clinical Pharmacology — bundled and discounted',
    imageUrl: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800',
    type: 'special_offer',
    targetType: 'bundle',
    targetId: courseBundles[0].id,
    startDate: daysAgoISO(5),
    endDate: daysFromNowISO(60),
    isActive: true,
    priority: 7,
  },
  {
    id: nextId('promo'),
    title: 'Ramadan Learning Challenge',
    subtitle: 'This offer has ended — kept here to exercise expiry filtering',
    imageUrl: 'https://images.unsplash.com/photo-1519791883288-dc8bd696e667?w=800',
    type: 'special_offer',
    targetType: 'none',
    startDate: daysAgoISO(30),
    endDate: daysAgoISO(20),
    isActive: true,
    priority: 8,
  },
];
