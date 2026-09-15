import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UUID } from '@/types/entities';
import type { DownloadRepository } from '@/services/api/repositories';
import { getSupabaseClient } from '../client';
import { mapPostgrestError, RepositoryNetworkError } from '../errors';
import { assertOwnUserId } from '../session';
import {
  mapDownloadRecord,
  type DownloadRecordRow,
  type DownloadStorageUsageByCourseRow,
  type DownloadStorageUsageTotalsRow,
} from '../mappers/download';

/**
 * Device-local side-channel for `DownloadRecord.localUri`, which deliberately
 * has no column on `download_records` (017_downloads_metadata.sql) — a
 * filesystem path has no business leaving the device. One small JSON map
 * (download id -> localUri) is enough; this phase never downloads a real
 * file (see entities.ts's DownloadRecord.localUri doc), so this map stays
 * effectively empty in practice today.
 */
const LOCAL_URI_STORAGE_KEY = 'learnora:download-local-uris:v1';

async function readLocalUriMap(): Promise<Record<UUID, string>> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_URI_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function writeLocalUriMap(map: Record<UUID, string>): Promise<void> {
  try {
    await AsyncStorage.setItem(LOCAL_URI_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Best-effort, matching mockDb's own persistence failure handling.
  }
}

async function getLocalUri(id: UUID): Promise<string | undefined> {
  const map = await readLocalUriMap();
  return map[id];
}

async function setLocalUri(id: UUID, localUri: string): Promise<void> {
  const map = await readLocalUriMap();
  map[id] = localUri;
  await writeLocalUriMap(map);
}

async function clearLocalUri(id: UUID): Promise<void> {
  const map = await readLocalUriMap();
  if (id in map) {
    delete map[id];
    await writeLocalUriMap(map);
  }
}

/**
 * The per-id mutators below (markDownloading, updateProgress, markCompleted,
 * markFailed, pauseDownload, resumeDownload, cancelDownload, removeDownload)
 * take no `userId` — matching the DownloadRepository interface exactly — so
 * there's nothing to run assertOwnUserId against. Ownership is enforced by
 * RLS alone (download_records_owner, 017_downloads_metadata.sql): an
 * `.eq('id', id)` update/delete against a row that isn't the caller's
 * matches zero rows rather than erroring, which is indistinguishable here
 * from the id simply not existing — surfaced uniformly as "not found" below,
 * same as the mock's own findById.
 */
async function requireRow(id: UUID, data: DownloadRecordRow | null): Promise<DownloadRecordRow> {
  if (!data) throw new RepositoryNetworkError(`Download record not found: ${id}`);
  return data;
}

export const downloadRepository: DownloadRepository = {
  async listDownloads(userId, filters) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    let query = client.from('download_records').select('*').eq('user_id', userId);
    if (filters?.courseId) query = query.eq('course_id', filters.courseId);
    if (filters?.status) query = query.eq('status', filters.status);
    const { data, error } = await query;
    if (error) throw mapPostgrestError(error);
    const rows = (data ?? []) as DownloadRecordRow[];
    const localUris = await readLocalUriMap();
    return rows.map((row) => mapDownloadRecord(row, localUris[row.id]));
  },

  async getDownload(userId, targetType, targetId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { data, error } = await client
      .from('download_records')
      .select('*')
      .eq('user_id', userId)
      .eq('target_type', targetType)
      .eq('target_id', targetId)
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    if (!data) return undefined;
    const row = data as DownloadRecordRow;
    return mapDownloadRecord(row, await getLocalUri(row.id));
  },

  /**
   * Creates a `queued` row, or resets an existing `failed`/`cancelled` one
   * back to `queued` — a no-op returning the existing row if it's already
   * queued/downloading/completed. Mirrors services/mock/downloadRepository.ts
   * exactly. A concurrent double-call racing the unique(user_id, target_type,
   * target_id) constraint on insert is handled the same way
   * questionOfDayRepository.submitAttempt handles its own insert race:
   * the losing call returns whatever row the winner created.
   */
  async queueDownload(params) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, params.userId);

    const { data: existingData, error: existingError } = await client
      .from('download_records')
      .select('*')
      .eq('user_id', params.userId)
      .eq('target_type', params.targetType)
      .eq('target_id', params.targetId)
      .maybeSingle();
    if (existingError) throw mapPostgrestError(existingError);
    const existing = existingData as DownloadRecordRow | null;

    if (existing && existing.status !== 'failed' && existing.status !== 'cancelled') {
      return mapDownloadRecord(existing, await getLocalUri(existing.id));
    }

    if (existing) {
      const { data, error } = await client
        .from('download_records')
        .update({
          status: 'queued',
          total_bytes: params.totalBytes,
          bytes_downloaded: 0,
          failure_reason: null,
          completed_at: null,
        })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) throw mapPostgrestError(error);
      await clearLocalUri(existing.id);
      return mapDownloadRecord(data as DownloadRecordRow, undefined);
    }

    const { data, error } = await client
      .from('download_records')
      .insert({
        user_id: params.userId,
        course_id: params.courseId,
        target_type: params.targetType,
        target_id: params.targetId,
        status: 'queued',
        total_bytes: params.totalBytes,
        bytes_downloaded: 0,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        const raced = await downloadRepository.getDownload(params.userId, params.targetType, params.targetId);
        if (raced) return raced;
      }
      throw mapPostgrestError(error);
    }
    return mapDownloadRecord(data as DownloadRecordRow, undefined);
  },

  async markDownloading(id) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('download_records')
      .update({ status: 'downloading' })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    const row = await requireRow(id, data as DownloadRecordRow | null);
    return mapDownloadRecord(row, await getLocalUri(id));
  },

  async updateProgress(id, bytesDownloaded) {
    const client = getSupabaseClient();
    const { data: current, error: readError } = await client
      .from('download_records')
      .select('total_bytes')
      .eq('id', id)
      .maybeSingle();
    if (readError) throw mapPostgrestError(readError);
    if (!current) throw new RepositoryNetworkError(`Download record not found: ${id}`);
    const clamped = Math.max(0, Math.min(bytesDownloaded, current.total_bytes));
    const { data, error } = await client
      .from('download_records')
      .update({ status: 'downloading', bytes_downloaded: clamped })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw mapPostgrestError(error);
    return mapDownloadRecord(data as DownloadRecordRow, await getLocalUri(id));
  },

  /**
   * Never sends `localUri` to Supabase — it's written only to the
   * AsyncStorage side-channel above, after the server row updates
   * successfully.
   */
  async markCompleted(id, localUri) {
    const client = getSupabaseClient();
    const { data: current, error: readError } = await client
      .from('download_records')
      .select('total_bytes')
      .eq('id', id)
      .maybeSingle();
    if (readError) throw mapPostgrestError(readError);
    if (!current) throw new RepositoryNetworkError(`Download record not found: ${id}`);
    const { data, error } = await client
      .from('download_records')
      .update({ status: 'completed', bytes_downloaded: current.total_bytes, completed_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw mapPostgrestError(error);
    await setLocalUri(id, localUri);
    return mapDownloadRecord(data as DownloadRecordRow, localUri);
  },

  async markFailed(id, reason) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('download_records')
      .update({ status: 'failed', failure_reason: reason })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    const row = await requireRow(id, data as DownloadRecordRow | null);
    return mapDownloadRecord(row, await getLocalUri(id));
  },

  async pauseDownload(id) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('download_records')
      .update({ status: 'paused' })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    const row = await requireRow(id, data as DownloadRecordRow | null);
    return mapDownloadRecord(row, await getLocalUri(id));
  },

  async resumeDownload(id) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('download_records')
      .update({ status: 'queued' })
      .eq('id', id)
      .select('*')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    const row = await requireRow(id, data as DownloadRecordRow | null);
    return mapDownloadRecord(row, await getLocalUri(id));
  },

  async cancelDownload(id) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('download_records')
      .update({ status: 'cancelled', bytes_downloaded: 0 })
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    await requireRow(id, data as DownloadRecordRow | null);
    await clearLocalUri(id);
  },

  async removeDownload(id) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('download_records')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw mapPostgrestError(error);
    await requireRow(id, data as DownloadRecordRow | null);
    await clearLocalUri(id);
  },

  async getStorageUsage(userId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const [totals, byCourse] = await Promise.all([
      client.from('download_storage_usage_totals').select('*').eq('user_id', userId).maybeSingle(),
      client.from('download_storage_usage_by_course').select('*').eq('user_id', userId),
    ]);
    if (totals.error) throw mapPostgrestError(totals.error);
    if (byCourse.error) throw mapPostgrestError(byCourse.error);

    const totalsRow = totals.data as DownloadStorageUsageTotalsRow | null;
    const byCourseRows = (byCourse.data ?? []) as DownloadStorageUsageByCourseRow[];
    const byCourseMap: Record<UUID, number> = {};
    byCourseRows.forEach((row) => {
      byCourseMap[row.course_id] = row.used_bytes;
    });

    return {
      userId,
      usedBytes: totalsRow?.used_bytes ?? 0,
      completedCount: totalsRow?.completed_count ?? 0,
      byCourse: byCourseMap,
    };
  },

  async pauseActiveDownloads(userId) {
    const client = getSupabaseClient();
    await assertOwnUserId(client, userId);
    const { error } = await client
      .from('download_records')
      .update({ status: 'paused' })
      .eq('user_id', userId)
      .in('status', ['queued', 'downloading']);
    if (error) throw mapPostgrestError(error);
  },
};
