import type { Chapter, Subject, Topic } from '@/types/entities';

export interface SubjectRow {
  id: string;
  category_id: string;
  course_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sort_order: number;
  topic_count: number;
  price_etb: number | string;
  price_usd: number | string;
  active_discount_id: string | null;
  status: Subject['status'];
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, chapters(id, sort_order)')`
  chapters?: { id: string; sort_order: number }[] | null;
}

export function mapSubject(row: SubjectRow): Subject {
  return {
    id: row.id,
    categoryId: row.category_id,
    courseId: row.course_id ?? undefined,
    name: row.name,
    slug: row.slug,
    description: row.description ?? undefined,
    icon: row.icon ?? undefined,
    order: row.sort_order,
    chapterIds: (row.chapters ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => c.id),
    topicCount: row.topic_count,
    pricing: {
      price: { etb: Number(row.price_etb), usd: Number(row.price_usd) },
      activeDiscountId: row.active_discount_id ?? undefined,
    },
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface ChapterRow {
  id: string;
  subject_id: string;
  course_id: string | null;
  title: string;
  sort_order: number;
  status: Chapter['status'];
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, topics(id, sort_order)')`
  topics?: { id: string; sort_order: number }[] | null;
}

export function mapChapter(row: ChapterRow): Chapter {
  return {
    id: row.id,
    subjectId: row.subject_id,
    courseId: row.course_id ?? undefined,
    title: row.title,
    order: row.sort_order,
    topicIds: (row.topics ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((t) => t.id),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface TopicRow {
  id: string;
  chapter_id: string;
  subject_id: string;
  course_id: string | null;
  lesson_id: string | null;
  title: string;
  sort_order: number;
  kind: Topic['kind'];
  duration_seconds: number;
  video_source_id: string | null;
  article_body: string | null;
  is_preview: boolean;
  created_at: string;
  updated_at: string;
  // Embedded via Postgrest `select('*, topic_resources(resource_id, sort_order), topic_questions(question_id, sort_order)')`
  topic_resources?: { resource_id: string; sort_order: number }[] | null;
  topic_questions?: { question_id: string; sort_order: number }[] | null;
}

export function mapTopic(row: TopicRow): Topic {
  return {
    id: row.id,
    chapterId: row.chapter_id,
    subjectId: row.subject_id,
    courseId: row.course_id ?? undefined,
    lessonId: row.lesson_id ?? undefined,
    title: row.title,
    order: row.sort_order,
    kind: row.kind,
    durationSeconds: row.duration_seconds,
    videoSourceId: row.video_source_id ?? undefined,
    articleBody: row.article_body ?? undefined,
    resourceIds: (row.topic_resources ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((r) => r.resource_id),
    questionIds: (row.topic_questions ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => q.question_id),
    isPreview: row.is_preview,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
