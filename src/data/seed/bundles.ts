import type { CourseBundle } from '@/types/entities';
import { featuredCourseIds } from './courses.featured';
import { medicalCourseIds } from './courses.medical';
import { nextId } from './builder';

function daysFromNowISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}
function daysAgoISO(days: number): string {
  return daysFromNowISO(-days);
}

export const courseBundles: CourseBundle[] = [
  {
    id: nextId('bundle'),
    title: 'Medical Foundations Bundle',
    description: 'Anatomy Mastery + Clinical Pharmacology Essentials, together for less.',
    mode: 'specific',
    courseIds: [medicalCourseIds.anatomyMastery, medicalCourseIds.clinicalPharmacology],
    courseCount: 2,
    bundlePrice: { etb: 8200, usd: 63 },
    isActive: true,
    startsAt: daysAgoISO(5),
    expiresAt: daysFromNowISO(60),
    createdAt: daysAgoISO(5),
  },
  {
    id: nextId('bundle'),
    title: 'Any 2 Courses Bundle',
    description: 'Pick any 2 standard courses from the catalog and save.',
    mode: 'any_count',
    courseCount: 2,
    // Flat "any N" pricing only makes sense within a similar price tier —
    // scoped to the standard-tier featured courses so the discount is
    // always a genuine saving regardless of which 2 the student picks.
    eligibleCourseIds: [
      featuredCourseIds.webDev,
      featuredCourseIds.business,
      featuredCourseIds.english,
      featuredCourseIds.communication,
      featuredCourseIds.health,
      featuredCourseIds.livestock,
    ],
    bundlePrice: { etb: 3600, usd: 28 },
    isActive: true,
    startsAt: daysAgoISO(10),
    expiresAt: daysFromNowISO(90),
    createdAt: daysAgoISO(10),
  },
  {
    id: nextId('bundle'),
    title: 'Web & Business Starter Pack',
    description: 'Modern JavaScript & Web Fundamentals + Start Your Small Business.',
    mode: 'specific',
    courseIds: [featuredCourseIds.webDev, featuredCourseIds.business],
    courseCount: 2,
    bundlePrice: { etb: 4800, usd: 38 },
    isActive: true,
    startsAt: daysAgoISO(30),
    expiresAt: daysAgoISO(1),
    createdAt: daysAgoISO(30),
  },
];
