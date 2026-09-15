import type { UUID } from '@/types/entities';
import type { SubjectRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError } from '../errors';
import { mapChapter, mapSubject, mapTopic } from '../mappers/subject';

const SUBJECT_SELECT = '*, chapters(id, sort_order)';
const CHAPTER_SELECT = '*, topics(id, sort_order)';
const TOPIC_SELECT = '*, topic_resources(resource_id, sort_order), topic_questions(question_id, sort_order)';

export const subjectRepository: SubjectRepository = {
  async listSubjects(categoryId?: UUID) {
    const client = getSupabaseClient();
    let query = client.from('subjects').select(SUBJECT_SELECT).order('sort_order');
    if (categoryId) query = query.eq('category_id', categoryId);
    const { data, error } = await query;
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapSubject);
  },

  async getSubject(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('subjects').select(SUBJECT_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapSubject(data) : undefined;
  },

  async listSubjectsForCourse(courseId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('subjects').select(SUBJECT_SELECT).eq('course_id', courseId).order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapSubject);
  },

  async listChapters(subjectId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('chapters')
      .select(CHAPTER_SELECT)
      .eq('subject_id', subjectId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapChapter);
  },

  async getChapter(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('chapters').select(CHAPTER_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapChapter(data) : undefined;
  },

  async listTopics(chapterId: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('topics')
      .select(TOPIC_SELECT)
      .eq('chapter_id', chapterId)
      .order('sort_order');
    if (error) throw mapPostgrestError(error);
    return (data ?? []).map(mapTopic);
  },

  async getTopic(id: UUID) {
    const client = getSupabaseClient();
    const { data, error } = await client.from('topics').select(TOPIC_SELECT).eq('id', id).maybeSingle();
    if (error) throw mapPostgrestError(error);
    return data ? mapTopic(data) : undefined;
  },
};
