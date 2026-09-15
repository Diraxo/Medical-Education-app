import type { Bookmark, Note, UUID } from '@/types/entities';
import type { BookmarkRepository, CertificateRepository, NoteRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, NotImplementedInSupabaseModeError } from '../errors';
import { assertOwnUserId } from '../session';
import { mapBookmark, mapCertificate, mapNote, type BookmarkRow, type CertificateRow, type NoteRow } from '../mappers/social';

export const noteRepository: NoteRepository = {
  async listNotes(userId: UUID, courseId?: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    let query = client.from('notes').select('*').eq('user_id', userId);
    if (courseId) query = query.eq('course_id', courseId);
    const { data, error } = await query;
    if (error) throw mapPostgrestError(error);
    return (data as NoteRow[] ?? []).map(mapNote);
  },

  // `note.id` is client-generated (e.g. `note_${Date.now()}`, not a uuid) and
  // discarded here — `notes.id` is DB-generated, same convention as
  // qbankAttemptRepository.submitAttempt's client-generated attempt id.
  async addNote(note: Note) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, note.userId);
    const { data, error } = await client
      .from('notes')
      .insert({
        user_id: note.userId,
        course_id: note.courseId,
        module_id: note.moduleId,
        lesson_id: note.lessonId,
        timestamp_seconds: note.timestampSeconds,
        body: note.body,
      })
      .select('*')
      .single();
    if (error) throw mapPostgrestError(error);
    return mapNote(data as NoteRow);
  },

  // No `userId` param, matching the interface exactly — ownership is
  // enforced by RLS alone (notes_owner), same convention as
  // downloadRepository's per-id mutators: a delete against a row that isn't
  // the caller's just matches zero rows.
  async deleteNote(id: UUID) {
    const client = getSupabaseClient();
    const { error } = await client.from('notes').delete().eq('id', id);
    if (error) throw mapPostgrestError(error);
  },
};

export const bookmarkRepository: BookmarkRepository = {
  async listBookmarks(userId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client.from('bookmarks').select('*').eq('user_id', userId);
    if (error) throw mapPostgrestError(error);
    return (data as BookmarkRow[] ?? []).map(mapBookmark);
  },

  // Mirrors services/mock/contentInteractionRepositories.ts: toggling means
  // delete-if-present, else insert. `bookmark.id` is client-generated and
  // discarded, same as `addNote` above.
  async toggleBookmark(bookmark: Bookmark) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, bookmark.userId);

    const { data: existing, error: existingError } = await client
      .from('bookmarks')
      .select('id')
      .eq('user_id', bookmark.userId)
      .eq('target_type', bookmark.targetType)
      .eq('target_id', bookmark.targetId)
      .maybeSingle();
    if (existingError) throw mapPostgrestError(existingError);

    if (existing) {
      const { error } = await client.from('bookmarks').delete().eq('id', existing.id);
      if (error) throw mapPostgrestError(error);
      return { bookmarked: false };
    }

    const { error: insertError } = await client.from('bookmarks').insert({
      user_id: bookmark.userId,
      target_type: bookmark.targetType,
      target_id: bookmark.targetId,
      course_id: bookmark.courseId ?? null,
    });
    if (insertError) throw mapPostgrestError(insertError);
    return { bookmarked: true };
  },
};

export const certificateRepository: CertificateRepository = {
  async listCertificates(userId: UUID) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client.from('certificates').select('*').eq('user_id', userId);
    if (error) throw mapPostgrestError(error);
    return (data as CertificateRow[] ?? []).map(mapCertificate);
  },

  async issueCertificate() {
    // 013_social.sql intentionally has no client-facing INSERT policy on
    // `certificates` (`certificates_admin_write` requires `is_admin()`) —
    // only an admin/service_role can mint one. app/learn/[lessonId].tsx
    // calls this as a normal signed-in user on course completion, so there
    // is no client-callable path today. Same shape and same fix deferred as
    // PurchaseRepository.purchase() / EnrollmentRepository / TestRepository's
    // NotImplementedInSupabaseModeError throws — not solved by loosening RLS.
    throw new NotImplementedInSupabaseModeError(
      'Certificate issuance is not available yet: the database has no client-callable path to create a ' +
        'certificate (by design — see 013_social.sql). This will be implemented alongside the other ' +
        'service_role/RPC-backed writes (purchases, enrollment).',
    );
  },
};
