import type { Bookmark, Certificate, Note, UUID } from '@/types/entities';
import type { BookmarkRepository, CertificateRepository, NoteRepository } from '@/services/api/repositories';
import { catalog, mockDb, withLatency } from './db';
import { nextId } from '@/data/seed/builder';

export const noteRepository: NoteRepository = {
  async listNotes(userId: UUID, courseId?: UUID) {
    await mockDb.ready();
    const all = mockDb.get('notes').filter((n) => n.userId === userId);
    return withLatency(courseId ? all.filter((n) => n.courseId === courseId) : all);
  },
  async addNote(note: Note) {
    await mockDb.mutate('notes', (current) => [...current, note]);
    return withLatency(note, 120);
  },
  async deleteNote(id: UUID) {
    await mockDb.mutate('notes', (current) => current.filter((n) => n.id !== id));
    return withLatency(undefined, 80);
  },
};

export const bookmarkRepository: BookmarkRepository = {
  async listBookmarks(userId: UUID) {
    await mockDb.ready();
    return withLatency(mockDb.get('bookmarks').filter((b) => b.userId === userId));
  },
  async toggleBookmark(bookmark: Bookmark) {
    let bookmarked = true;
    await mockDb.mutate('bookmarks', (current) => {
      const existing = current.find(
        (b) => b.userId === bookmark.userId && b.targetType === bookmark.targetType && b.targetId === bookmark.targetId,
      );
      if (existing) {
        bookmarked = false;
        return current.filter((b) => b.id !== existing.id);
      }
      return [...current, bookmark];
    });
    return withLatency({ bookmarked }, 80);
  },
};

export const certificateRepository: CertificateRepository = {
  async listCertificates(userId: UUID) {
    await mockDb.ready();
    return withLatency(mockDb.get('certificates').filter((c) => c.userId === userId));
  },
  async issueCertificate(userId: UUID, courseId: UUID) {
    await mockDb.ready();
    // Idempotency guard: a re-fired completion callback (e.g. replaying the
    // last lesson's video) must not mint a second certificate for a course
    // already certified.
    const existing = mockDb.get('certificates').find((c) => c.userId === userId && c.courseId === courseId);
    if (existing) return withLatency(existing, 100);

    const course = catalog.courses.find((c) => c.id === courseId);
    const certificate: Certificate = {
      id: nextId('cert'),
      userId,
      courseId,
      instructorId: course?.instructorId ?? '',
      certificateNumber: `LRN-${new Date().getFullYear()}-${Math.floor(Math.random() * 900000 + 100000)}`,
      issuedAt: new Date().toISOString(),
      verificationUrl: `https://learnora.mock/verify/${nextId('verify')}`,
    };
    await mockDb.mutate('certificates', (current) => [...current, certificate]);
    return withLatency(certificate, 200);
  },
};
