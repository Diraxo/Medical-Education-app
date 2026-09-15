import type { ExamCategory, UUID } from '@/types/entities';

export interface ExamCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  year: number | null;
  institution: string | null;
  sort_order: number;
  status: ExamCategory['status'];
  created_at: string;
  updated_at: string;
}

export function mapExamCategory(row: ExamCategoryRow, testIds: UUID[]): ExamCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? undefined,
    icon: row.icon ?? undefined,
    year: row.year ?? undefined,
    institution: row.institution ?? undefined,
    testIds,
    order: row.sort_order,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
