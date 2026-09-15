import type { Instructor } from '@/types/entities';

export interface ProfileRow {
  id: string;
  full_name: string;
  avatar_url: string | null;
  email: string | null;
  country: string | null;
  city: string | null;
  languages: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface InstructorProfileRow {
  id: string;
  bio: string;
  expertise: string[] | null;
  qualifications: string[] | null;
  social_links: Record<string, string> | null;
  rating: number | string;
  student_count: number;
  status: Instructor['status'];
  // Embedded via Postgrest `select('*, profiles(*)')`
  profiles?: ProfileRow | null;
}

export function mapInstructor(row: InstructorProfileRow, courseIds: string[]): Instructor {
  const profile = row.profiles;
  if (!profile) {
    throw new Error(`instructor_profiles row ${row.id} has no matching profiles row`);
  }
  return {
    id: profile.id,
    role: 'instructor',
    name: profile.full_name,
    email: profile.email ?? '',
    avatarUrl: profile.avatar_url ?? undefined,
    country: profile.country ?? undefined,
    city: profile.city ?? undefined,
    languages: profile.languages ?? undefined,
    createdAt: profile.created_at,
    updatedAt: profile.updated_at,
    bio: row.bio,
    expertise: row.expertise ?? [],
    qualifications: row.qualifications ?? [],
    socialLinks: (row.social_links as Instructor['socialLinks']) ?? undefined,
    rating: Number(row.rating),
    studentCount: row.student_count,
    courseIds,
    status: row.status,
  };
}
