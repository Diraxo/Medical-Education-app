import type { UUID } from '@/types/entities';
import type { InstructorRepository } from '@/services/api/repositories';
import { catalog, withLatency } from './db';

export const instructorRepository: InstructorRepository = {
  async listInstructors() {
    return withLatency(catalog.instructors);
  },
  async getInstructor(id: UUID) {
    return withLatency(catalog.instructors.find((i) => i.id === id));
  },
  async listCoursesByInstructor(instructorId: UUID) {
    return withLatency(catalog.courses.filter((c) => c.instructorId === instructorId));
  },
};
