import type { Review } from '@/types/entities';
import { featuredCourseIds } from './courses.featured';
import { nextId } from './builder';

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

const reviewers = ['Ayaan Cabdi', 'Khalid Nur', 'Fartun Aden', 'Bashir Elmi', 'Sahra Warsame', 'Mustafe Ali', 'Nasteha Jama', 'Cabdirisaq Diriye'];

function makeReview(courseId: string, rating: Review['rating'], body: string, daysAgo: number, userIndex: number): Review {
  return {
    id: nextId('review'),
    userId: `mock_reviewer_${userIndex}`,
    courseId,
    rating,
    body,
    isVerifiedEnrollment: true,
    createdAt: daysAgoISO(daysAgo),
  };
}

export const reviews: Review[] = [
  makeReview(featuredCourseIds.webDev, 5, 'Clear explanations and the weather dashboard project finally made JavaScript click for me.', 12, 0),
  makeReview(featuredCourseIds.webDev, 4, 'Great for beginners. I wish there were a couple more CSS layout examples.', 30, 1),
  makeReview(featuredCourseIds.business, 5, "Ahmed's story in the first lesson felt exactly like my own situation. Very practical.", 5, 2),
  makeReview(featuredCourseIds.business, 5, 'The pricing worksheet alone was worth the course.', 20, 3),
  makeReview(featuredCourseIds.english, 5, 'Helped me pass my scholarship interview. Thank you!', 8, 4),
  makeReview(featuredCourseIds.english, 4, 'Good pace, clear audio, useful email templates.', 45, 5),
  makeReview(featuredCourseIds.communication, 4, 'Practical tips I used in my very next team meeting.', 3, 6),
  makeReview(featuredCourseIds.health, 5, 'Explained clearly without being overly technical.', 18, 7),
];

export const reviewerNames: Record<string, string> = reviewers.reduce(
  (acc, name, i) => ({ ...acc, [`mock_reviewer_${i}`]: name }),
  {},
);
