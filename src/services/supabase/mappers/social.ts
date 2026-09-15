import type { Bookmark, BookmarkTargetType, Certificate, Note } from '@/types/entities';

export interface NoteRow {
  id: string;
  user_id: string;
  course_id: string;
  module_id: string;
  lesson_id: string;
  timestamp_seconds: number;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface BookmarkRow {
  id: string;
  user_id: string;
  target_type: BookmarkTargetType;
  target_id: string;
  course_id: string | null;
  created_at: string;
}

export interface CertificateRow {
  id: string;
  user_id: string;
  course_id: string;
  instructor_id: string;
  certificate_number: string;
  issued_at: string;
  verification_url: string;
}

export function mapNote(row: NoteRow): Note {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    moduleId: row.module_id,
    lessonId: row.lesson_id,
    timestampSeconds: row.timestamp_seconds,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapBookmark(row: BookmarkRow): Bookmark {
  return {
    id: row.id,
    userId: row.user_id,
    targetType: row.target_type,
    targetId: row.target_id,
    courseId: row.course_id ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapCertificate(row: CertificateRow): Certificate {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    instructorId: row.instructor_id,
    certificateNumber: row.certificate_number,
    issuedAt: row.issued_at,
    verificationUrl: row.verification_url,
  };
}
