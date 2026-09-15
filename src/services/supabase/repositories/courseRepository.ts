import type { UUID } from '@/types/entities';
import type { CourseFilters, CourseRepository, TaxonomyRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { mapCourse, mapLesson, mapModule, mapResource, mapReview, mapVideoSource, type CourseRow, type VideoSourceRow } from '../mappers/course';
import { mapCategory, mapSubcategory } from '../mappers/taxonomy';

const COURSE_SELECT = '*, modules(id), course_exam_categories(exam_category_id)';

function applySort(query: any, sort: CourseFilters['sort']) {
  switch (sort) {
    case 'newest':
      return query.order('created_at', { ascending: false });
    case 'rating':
      return query.order('rating', { ascending: false });
    case 'price_low':
      return query.order('price_usd', { ascending: true });
    case 'price_high':
      return query.order('price_usd', { ascending: false });
    case 'popular':
    default:
      return query.order('student_count', { ascending: false });
  }
}

export const courseRepository: CourseRepository = {
  async listCourses(filters) {
    const client = getSupabaseClient();
    let query = client.from('courses').select(COURSE_SELECT).eq('status', 'published');

    if (filters?.categoryId) query = query.eq('category_id', filters.categoryId);
    if (filters?.subcategoryId) query = query.eq('subcategory_id', filters.subcategoryId);
    if (filters?.level) query = query.eq('level', filters.level);
    if (filters?.language) query = query.eq('language', filters.language);
    if (filters?.minRating != null) query = query.gte('rating', filters.minRating);
    if (filters?.maxPrice != null) query = query.lte('price_usd', filters.maxPrice);
    if (filters?.query?.trim()) {
      const q = filters.query.trim().replace(/[%,]/g, '');
      query = query.or(`title.ilike.%${q}%,subtitle.ilike.%${q}%`);
    }
    query = applySort(query, filters?.sort);

    const { data, error } = await query;
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapCourse);
  },

  async getCourse(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('courses').select(COURSE_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapCourse(data) : undefined;
  },

  async listModules(courseId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('modules')
      .select('*, lessons(id, sort_order)')
      .eq('course_id', courseId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapModule);
  },

  async listLessons(moduleId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('lessons')
      .select('*, resources(id, sort_order)')
      .eq('module_id', moduleId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapLesson);
  },

  async getLesson(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('lessons')
      .select('*, resources(id, sort_order)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapLesson(data) : undefined;
  },

  async listResources(lessonId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('resources')
      .select('*')
      .eq('lesson_id', lessonId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapResource);
  },

  async listReviews(courseId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('reviews')
      .select('*')
      .eq('course_id', courseId)
      .order('created_at', { ascending: false });
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapReview);
  },

  async listRelatedCourses(courseId: UUID) {
    const client = getSupabaseClient();
    const { data: courseRow, error: courseError } = await client
      .from('courses')
      .select('category_id')
      .eq('id', courseId)
      .maybeSingle();
    if (courseError) throw mapPostgrestError(courseError);
    if (!courseRow) return [];

    const { data, error } = await client
      .from('courses')
      .select(COURSE_SELECT)
      .eq('status', 'published')
      .eq('category_id', courseRow.category_id)
      .neq('id', courseId)
      .limit(6);
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapCourse);
  },

  async listCoursesForSubject(subjectId: UUID) {
    // Subject.courseId is the authoritative Course<->Subject relationship
    // (see entities.ts) — the full SubjectRepository is a later integration
    // phase, but CourseRepository's own interface still needs this single
    // lookup, mirroring the equivalent narrow read in the mock implementation.
    const client = getSupabaseClient();
    const { data: subjectRow, error: subjectError } = await client
      .from('subjects')
      .select('course_id')
      .eq('id', subjectId)
      .maybeSingle();
    if (subjectError) throw mapPostgrestError(subjectError);
    if (!subjectRow?.course_id) return [];

    const { data, error } = await client
      .from('courses')
      .select(COURSE_SELECT)
      .eq('id', subjectRow.course_id)
      .eq('status', 'published')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? [mapCourse(data)] : [];
  },

  async listCoursesForExam(examCategoryId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('course_exam_categories')
      .select('course_id, courses!inner(' + COURSE_SELECT + ')')
      .eq('exam_category_id', examCategoryId)
      .eq('courses.status', 'published');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map((row: any) => mapCourse(row.courses as CourseRow));
  },

  async getVideoSource(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('video_sources').select('*').eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapVideoSource(data as VideoSourceRow) : undefined;
  },
};

export const taxonomyRepository: TaxonomyRepository = {
  async listCategories() {
    const client = getSupabaseClient();
    const [{ data: categories, error: categoriesError }, { data: subcategories, error: subcategoriesError }] =
      await Promise.all([
        client.from('categories').select('*').order('sort_order'),
        client.from('subcategories').select('id, category_id').order('sort_order'),
      ]);
    if (categoriesError) throw mapPostgrestError(categoriesError);
    if (subcategoriesError) throw mapPostgrestError(subcategoriesError);

    return (categories ?? []).map((category) =>
      mapCategory(
        category,
        (subcategories ?? []).filter((s) => s.category_id === category.id).map((s) => s.id),
      ),
    );
  },

  async listSubcategories(categoryId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('subcategories')
      .select('*')
      .eq('category_id', categoryId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapSubcategory);
  },
};
