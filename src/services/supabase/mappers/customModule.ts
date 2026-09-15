import type { CustomModule } from '@/types/entities';

export interface CustomModuleRow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  filters: CustomModule['filters'] | null;
  created_at: string;
  updated_at: string;
  last_attempted_at: string | null;
  // Embedded via Postgrest `select('*, custom_module_questions(question_id, sort_order)')`.
  custom_module_questions?: { question_id: string; sort_order: number }[] | null;
}

export function mapCustomModule(row: CustomModuleRow): CustomModule {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description ?? undefined,
    questionIds: (row.custom_module_questions ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((q) => q.question_id),
    filters: row.filters ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastAttemptedAt: row.last_attempted_at ?? undefined,
  };
}
