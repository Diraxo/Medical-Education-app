import type { Course, Lesson, Module, Resource, Review } from '@/types/entities';
import type { VideoSource } from '@/types/video';

export interface CourseRow {
  id: string;
  instructor_id: string;
  category_id: string;
  subcategory_id: string | null;
  title: string;
  subtitle: string;
  description: string;
  learning_outcomes: string[] | null;
  requirements: string[] | null;
  thumbnail_url: string;
  level: Course['level'];
  language: Course['language'];
  status: Course['status'];
  price_etb: number | string;
  price_usd: number | string;
  active_discount_id: string | null;
  student_count: number;
  rating: number | string;
  rating_count: number;
  total_duration_minutes: number;
  lesson_count: number;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, modules(id), course_exam_categories(exam_category_id)')`
  modules?: { id: string }[] | null;
  course_exam_categories?: { exam_category_id: string }[] | null;
}

export function mapCourse(row: CourseRow): Course {
  return {
    id: row.id,
    instructorId: row.instructor_id,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id ?? undefined,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    learningOutcomes: row.learning_outcomes ?? [],
    requirements: row.requirements ?? [],
    thumbnailUrl: row.thumbnail_url,
    level: row.level,
    language: row.language,
    status: row.status,
    pricing: {
      price: { etb: Number(row.price_etb), usd: Number(row.price_usd) },
      activeDiscountId: row.active_discount_id ?? undefined,
    },
    stats: {
      studentCount: row.student_count,
      rating: Number(row.rating),
      ratingCount: row.rating_count,
      totalDurationMinutes: row.total_duration_minutes,
      lessonCount: row.lesson_count,
    },
    moduleIds: (row.modules ?? []).map((m) => m.id),
    tags: row.tags ?? [],
    examCategoryIds: row.course_exam_categories?.map((c) => c.exam_category_id),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface ModuleRow {
  id: string;
  course_id: string;
  title: string;
  sort_order: number;
  lessons?: { id: string; sort_order: number }[] | null;
}

export function mapModule(row: ModuleRow): Module {
  return {
    id: row.id,
    courseId: row.course_id,
    title: row.title,
    order: row.sort_order,
    lessonIds: (row.lessons ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((l) => l.id),
  };
}

export interface LessonRow {
  id: string;
  module_id: string;
  course_id: string;
  title: string;
  sort_order: number;
  kind: Lesson['kind'];
  duration_seconds: number;
  video_source_id: string | null;
  article_body: string | null;
  quiz_id: string | null;
  is_preview: boolean;
  resources?: { id: string; sort_order: number }[] | null;
}

export function mapLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    moduleId: row.module_id,
    courseId: row.course_id,
    title: row.title,
    order: row.sort_order,
    kind: row.kind,
    durationSeconds: row.duration_seconds,
    videoSourceId: row.video_source_id ?? undefined,
    articleBody: row.article_body ?? undefined,
    resourceIds: (row.resources ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((r) => r.id),
    quizId: row.quiz_id ?? undefined,
    isPreview: row.is_preview,
  };
}

export interface ResourceRow {
  id: string;
  lesson_id: string;
  title: string;
  kind: Resource['kind'];
  file_size_bytes: number | null;
  uri: string;
}

export function mapResource(row: ResourceRow): Resource {
  return {
    id: row.id,
    lessonId: row.lesson_id,
    title: row.title,
    kind: row.kind,
    fileSizeBytes: row.file_size_bytes ?? undefined,
    uri: row.uri,
  };
}

export interface ReviewRow {
  id: string;
  user_id: string;
  course_id: string;
  rating: number;
  body: string;
  is_verified_enrollment: boolean;
  created_at: string;
}

export interface VideoSourceRow {
  id: string;
  provider: VideoSource['provider'];
  provider_ref: string;
  duration_seconds: number;
  poster_url: string | null;
  captions_available: boolean;
}

export function mapVideoSource(row: VideoSourceRow): VideoSource {
  return {
    id: row.id,
    provider: row.provider,
    providerRef: row.provider_ref,
    durationSeconds: row.duration_seconds,
    posterUrl: row.poster_url ?? undefined,
    captionsAvailable: row.captions_available,
  };
}

export function mapReview(row: ReviewRow): Review {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    rating: row.rating as Review['rating'],
    body: row.body,
    isVerifiedEnrollment: row.is_verified_enrollment,
    createdAt: row.created_at,
  };
}
