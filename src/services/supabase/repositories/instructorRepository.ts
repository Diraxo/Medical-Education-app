import type { UUID } from '@/types/entities';
import type { InstructorRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { mapCourse } from '../mappers/course';
import { mapInstructor, type InstructorProfileRow } from '../mappers/instructor';

const INSTRUCTOR_SELECT = '*, profiles(*)';

async function courseIdsByInstructor(
  client: ReturnType<typeof getSupabaseClient>,
  instructorIds: string[],
): Promise<Map<string, string[]>> {
  if (instructorIds.length === 0) return new Map();
  const { data, error } = await client.from('courses').select('id, instructor_id').in('instructor_id', instructorIds);
  if (error) throw mapPostgrestError(error);
  const byInstructor = new Map<string, string[]>();
  for (const row of data ?? []) {
    const list = byInstructor.get(row.instructor_id) ?? [];
    list.push(row.id);
    byInstructor.set(row.instructor_id, list);
  }
  return byInstructor;
}

export const instructorRepository: InstructorRepository = {
  async listInstructors() {
    const client = getSupabaseClient();
    const { data, error } = await client.from('instructor_profiles').select(INSTRUCTOR_SELECT);
    if (error) throw mapPostgrestError(error);
    const rows = (data ?? []) as InstructorProfileRow[];
    const courseIds = await courseIdsByInstructor(
      client,
      rows.map((r) => r.id),
    );
    return rows.map((row) => mapInstructor(row, courseIds.get(row.id) ?? []));
  },

  async getInstructor(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('instructor_profiles')
      .select(INSTRUCTOR_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    if (!data) return undefined;
    const courseIds = await courseIdsByInstructor(client, [id]);
    return mapInstructor(data as InstructorProfileRow, courseIds.get(id) ?? []);
  },

  async listCoursesByInstructor(instructorId: UUID) {
    // No manual status filter: RLS already scopes drafts to their own
    // instructor/admin, so this naturally returns published-only for every
    // other caller without duplicating that rule here.
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('courses')
      .select('*, modules(id), course_exam_categories(exam_category_id)')
      .eq('instructor_id', instructorId);
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapCourse);
  },
};
