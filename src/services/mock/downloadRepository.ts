import type { DownloadRecord, DownloadStatus, DownloadStorageUsage, DownloadTargetType, UUID } from '@/types/entities';
import type { DownloadRepository } from '@/services/api/repositories';
import { nextId } from '@/data/seed/builder';
import { mockDb, withLatency } from './db';

function findById(records: DownloadRecord[], id: UUID): DownloadRecord {
  const record = records.find((d) => d.id === id);
  if (!record) throw new Error(`Download record not found: ${id}`);
  return record;
}

async function patch(id: UUID, patchFn: (record: DownloadRecord) => DownloadRecord): Promise<DownloadRecord> {
  let updated: DownloadRecord | undefined;
  await mockDb.mutate('downloads', (current) => {
    const idx = current.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error(`Download record not found: ${id}`);
    updated = patchFn(current[idx]);
    const next = [...current];
    next[idx] = updated;
    return next;
  });
  return updated as DownloadRecord;
}

export const downloadRepository: DownloadRepository = {
  async listDownloads(userId: UUID, filters?: { courseId?: UUID; status?: DownloadStatus }) {
    await mockDb.ready();
    let rows = mockDb.get('downloads').filter((d) => d.userId === userId);
    if (filters?.courseId) rows = rows.filter((d) => d.courseId === filters.courseId);
    if (filters?.status) rows = rows.filter((d) => d.status === filters.status);
    return withLatency(rows);
  },

  async getDownload(userId: UUID, targetType: DownloadTargetType, targetId: UUID) {
    await mockDb.ready();
    return withLatency(
      mockDb.get('downloads').find((d) => d.userId === userId && d.targetType === targetType && d.targetId === targetId),
      60,
    );
  },

  async queueDownload(params) {
    await mockDb.ready();
    const existing = mockDb
      .get('downloads')
      .find((d) => d.userId === params.userId && d.targetType === params.targetType && d.targetId === params.targetId);
    if (existing && existing.status !== 'failed' && existing.status !== 'cancelled') {
      return withLatency(existing, 60);
    }

    const now = new Date().toISOString();
    const record: DownloadRecord = existing
      ? {
          ...existing,
          status: 'queued',
          totalBytes: params.totalBytes,
          bytesDownloaded: 0,
          localUri: undefined,
          failureReason: undefined,
          completedAt: undefined,
          updatedAt: now,
        }
      : {
          id: nextId('download'),
          userId: params.userId,
          courseId: params.courseId,
          targetType: params.targetType,
          targetId: params.targetId,
          status: 'queued',
          totalBytes: params.totalBytes,
          bytesDownloaded: 0,
          queuedAt: now,
          updatedAt: now,
        };

    await mockDb.mutate('downloads', (current) => {
      const idx = current.findIndex((d) => d.id === record.id);
      if (idx === -1) return [...current, record];
      const next = [...current];
      next[idx] = record;
      return next;
    });
    return withLatency(record, 100);
  },

  async markDownloading(id: UUID) {
    return patch(id, (r) => ({ ...r, status: 'downloading', updatedAt: new Date().toISOString() }));
  },

  async updateProgress(id: UUID, bytesDownloaded: number) {
    return patch(id, (r) => ({
      ...r,
      status: 'downloading',
      bytesDownloaded: Math.max(0, Math.min(bytesDownloaded, r.totalBytes)),
      updatedAt: new Date().toISOString(),
    }));
  },

  async markCompleted(id: UUID, localUri: string) {
    const now = new Date().toISOString();
    return patch(id, (r) => ({
      ...r,
      status: 'completed',
      bytesDownloaded: r.totalBytes,
      localUri,
      completedAt: now,
      updatedAt: now,
    }));
  },

  async markFailed(id: UUID, reason: string) {
    return patch(id, (r) => ({ ...r, status: 'failed', failureReason: reason, updatedAt: new Date().toISOString() }));
  },

  async pauseDownload(id: UUID) {
    return patch(id, (r) => ({ ...r, status: 'paused', updatedAt: new Date().toISOString() }));
  },

  async resumeDownload(id: UUID) {
    return patch(id, (r) => ({ ...r, status: 'queued', updatedAt: new Date().toISOString() }));
  },

  async cancelDownload(id: UUID) {
    await patch(id, (r) => ({
      ...r,
      status: 'cancelled',
      bytesDownloaded: 0,
      localUri: undefined,
      updatedAt: new Date().toISOString(),
    }));
  },

  async removeDownload(id: UUID) {
    await mockDb.ready();
    findById(mockDb.get('downloads'), id); // surfaces a clear error for an unknown id, matching every other mutator here
    await mockDb.mutate('downloads', (current) => current.filter((d) => d.id !== id));
  },

  async getStorageUsage(userId: UUID) {
    await mockDb.ready();
    const rows = mockDb.get('downloads').filter((d) => d.userId === userId);
    const byCourse: Record<UUID, number> = {};
    let usedBytes = 0;
    let completedCount = 0;
    for (const d of rows) {
      const bytes = d.status === 'completed' ? d.totalBytes : d.status === 'downloading' || d.status === 'paused' ? d.bytesDownloaded : 0;
      usedBytes += bytes;
      if (bytes > 0) byCourse[d.courseId] = (byCourse[d.courseId] ?? 0) + bytes;
      if (d.status === 'completed') completedCount += 1;
    }
    const usage: DownloadStorageUsage = { userId, usedBytes, completedCount, byCourse };
    return withLatency(usage, 80);
  },

  async pauseActiveDownloads(userId: UUID) {
    await mockDb.ready();
    const now = new Date().toISOString();
    await mockDb.mutate('downloads', (current) =>
      current.map((d) =>
        d.userId === userId && (d.status === 'queued' || d.status === 'downloading')
          ? { ...d, status: 'paused' as DownloadStatus, updatedAt: now }
          : d,
      ),
    );
  },
};
