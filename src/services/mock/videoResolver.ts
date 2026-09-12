import type { UUID } from '@/types/entities';
import type { ResolvedPlayback, VideoResolver, VideoSource } from '@/types/video';
import { withLatency } from './db';

/**
 * Today this just returns the mock/remote sample uri directly. When
 * `provider` becomes 'cloudflare_stream', this same function signature will
 * instead call a Supabase edge function that checks the caller's Enrollment
 * and mints a short-lived signed manifest URL — the player never changes.
 */
export const videoResolver: VideoResolver = {
  async resolvePlaybackUri(source: VideoSource, _userId: UUID): Promise<ResolvedPlayback> {
    if (source.provider === 'cloudflare_stream') {
      throw new Error('Cloudflare Stream is not implemented in Phase 1 — mock providers only.');
    }
    return withLatency({ uri: source.providerRef }, 150);
  },
};
