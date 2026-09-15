import type { Course, UUID } from '@/types/entities';
import type { CourseFilters, CourseRepository, TaxonomyRepository } from '@/services/api/repositories';
import { catalog, withLatency } from './db';

function applyFilters(courses: Course[], filters?: CourseFilters): Course[] {
  let result = courses.filter((c) => c.status === 'published');

  if (filters?.categoryId) result = result.filter((c) => c.categoryId === filters.categoryId);
  if (filters?.subcategoryId) result = result.filter((c) => c.subcategoryId === filters.subcategoryId);
  if (filters?.level) result = result.filter((c) => c.level === filters.level);
  if (filters?.language) result = result.filter((c) => c.language === filters.language);
  if (filters?.minRating) result = result.filter((c) => c.stats.rating >= filters.minRating!);
  if (filters?.maxPrice != null) result = result.filter((c) => c.pricing.price.usd <= filters.maxPrice!);

  if (filters?.query) {
    const q = filters.query.trim().toLowerCase();
    if (q.length > 0) {
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.subtitle.toLowerCase().includes(q) ||
          c.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
  }

  switch (filters?.sort) {
    case 'newest':
      result = [...result].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      break;
    case 'rating':
      result = [...result].sort((a, b) => b.stats.rating - a.stats.rating);
      break;
    case 'price_low':
      result = [...result].sort((a, b) => a.pricing.price.usd - b.pricing.price.usd);
      break;
    case 'price_high':
      result = [...result].sort((a, b) => b.pricing.price.usd - a.pricing.price.usd);
      break;
    case 'popular':
    default:
      result = [...result].sort((a, b) => b.stats.studentCount - a.stats.studentCount);
      break;
  }

  return result;
}

export const courseRepository: CourseRepository = {
  async listCourses(filters) {
    return withLatency(applyFilters(catalog.courses, filters));
  },
  async getCourse(id: UUID) {
    return withLatency(catalog.courses.find((c) => c.id === id));
  },
  async listModules(courseId: UUID) {
    return withLatency(
      catalog.modules.filter((m) => m.courseId === courseId).sort((a, b) => a.order - b.order),
    );
  },
  async listLessons(moduleId: UUID) {
    return withLatency(
      catalog.lessons.filter((l) => l.moduleId === moduleId).sort((a, b) => a.order - b.order),
    );
  },
  async getLesson(id: UUID) {
    return withLatency(catalog.lessons.find((l) => l.id === id));
  },
  async listResources(lessonId: UUID) {
    return withLatency(catalog.resources.filter((r) => r.lessonId === lessonId));
  },
  async listReviews(courseId: UUID) {
    return withLatency(catalog.reviews.filter((r) => r.courseId === courseId));
  },
  async listRelatedCourses(courseId: UUID) {
    const course = catalog.courses.find((c) => c.id === courseId);
    if (!course) return withLatency([]);
    const related = catalog.courses
      .filter((c) => c.id !== courseId && c.status === 'published' && c.categoryId === course.categoryId)
      .slice(0, 6);
    return withLatency(related);
  },
  
  // Phase 3: Medical education links.
  // Subject.courseId is the authoritative Course<->Subject relationship
  // (see entities.ts), so a subject maps to at most one course.
  async listCoursesForSubject(subjectId: UUID) {
    const subject = catalog.subjects?.find((s) => s.id === subjectId);
    if (!subject?.courseId) return withLatency([]);
    const course = catalog.courses.find((c) => c.id === subject.courseId && c.status === 'published');
    return withLatency(course ? [course] : []);
  },
  
  async listCoursesForExam(examCategoryId: UUID) {
    return withLatency(
      catalog.courses.filter((c) => c.examCategoryIds?.includes(examCategoryId) && c.status === 'published')
    );
  },

  async getVideoSource(id: UUID) {
    return withLatency(catalog.videoSources.find((v) => v.id === id));
  },
};

export const taxonomyRepository: TaxonomyRepository = {
  async listCategories() {
    return withLatency(catalog.categories);
  },
  async listSubcategories(categoryId: UUID) {
    return withLatency(catalog.subcategories.filter((s) => s.categoryId === categoryId));
  },
};
