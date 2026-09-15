import type { UUID } from '@/types/entities';
import type { ResolvedPlayback, VideoResolver, VideoSource } from '@/types/video';
import type { DownloadRepository } from '@/services/api/repositories';
import { withLatency } from './db';

/**
 * Prefers a completed offline download (Phase A DownloadRepository) over the
 * network source when one exists for this user+video — this is the only
 * place that decision gets made, so the player never needs to know whether
 * it's playing a local file or a stream. Nothing populates a real local
 * download yet, so this branch is dormant until Phase C exists.
 *
 * Otherwise returns the mock/remote sample uri directly. When `provider`
 * becomes 'cloudflare_stream', this same function signature will instead
 * call a Supabase edge function that checks the caller's Enrollment and
 * mints a short-lived signed manifest URL — the player never changes.
 *
 * Takes the active `DownloadRepository` as a dependency rather than
 * importing one directly: the composition root (services/index.ts) is the
 * only place that knows whether mock or Supabase downloads are active, and
 * this resolver must see whichever one is actually in use — importing
 * services/index.ts back from here would be circular.
 */
export function createVideoResolver(downloadRepository: DownloadRepository): VideoResolver {
  return {
    async resolvePlaybackUri(source: VideoSource, userId: UUID): Promise<ResolvedPlayback> {
      const download = await downloadRepository.getDownload(userId, 'lesson_video', source.id);
      if (download?.status === 'completed' && download.localUri) {
        return withLatency({ uri: download.localUri }, 30);
      }

      if (source.provider === 'cloudflare_stream') {
        throw new Error('Cloudflare Stream is not implemented in Phase 1 — mock providers only.');
      }
      return withLatency({ uri: source.providerRef }, 150);
    },
  };
}
