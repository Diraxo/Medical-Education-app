import type { DownloadRecord, DownloadStatus, DownloadTargetType } from '@/types/entities';

export interface DownloadRecordRow {
  id: string;
  user_id: string;
  course_id: string;
  target_type: DownloadTargetType;
  target_id: string;
  status: DownloadStatus;
  total_bytes: number;
  bytes_downloaded: number;
  failure_reason: string | null;
  queued_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface DownloadStorageUsageTotalsRow {
  user_id: string;
  used_bytes: number;
  completed_count: number;
}

export interface DownloadStorageUsageByCourseRow {
  user_id: string;
  course_id: string;
  used_bytes: number;
}

/**
 * `local_uri` has no column on `download_records` by design (017_downloads_metadata.sql):
 * a device filesystem path never leaves the device. Callers pass it in
 * separately, read from the AsyncStorage side-channel in downloadRepository.ts.
 */
export function mapDownloadRecord(row: DownloadRecordRow, localUri: string | undefined): DownloadRecord {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    targetType: row.target_type,
    targetId: row.target_id,
    status: row.status,
    totalBytes: row.total_bytes,
    bytesDownloaded: row.bytes_downloaded,
    localUri,
    failureReason: row.failure_reason ?? undefined,
    queuedAt: row.queued_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at ?? undefined,
  };
}
