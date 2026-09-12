import type { UUID } from './entities';

/**
 * The player must never assume a permanent, public video URL. Today it
 * resolves to a bundled/remote mock file. Later, `provider` becomes
 * 'cloudflare_stream' and `resolvePlaybackUri` exchanges a short-lived
 * signed token for a manifest URL, gated by the user's Enrollment.
 * No component outside `services/*VideoResolver` should know the difference.
 */
export type VideoProvider = 'mock_local' | 'mock_remote' | 'cloudflare_stream';

export interface VideoSource {
  id: UUID;
  provider: VideoProvider;
  /** Cloudflare Stream video UID in the future; a mock key today. */
  providerRef: string;
  durationSeconds: number;
  posterUrl?: string;
  captionsAvailable: boolean;
}

export interface ResolvedPlayback {
  uri: string;
  /** Present only for providers that issue short-lived tokens. */
  expiresAt?: string;
}

/**
 * Implemented by services/mock/videoResolver.ts today, and eventually by a
 * services/api/cloudflareVideoResolver.ts that calls a Supabase edge function
 * to mint a signed Cloudflare Stream playback URL after checking Enrollment.
 */
export interface VideoResolver {
  resolvePlaybackUri(source: VideoSource, userId: UUID): Promise<ResolvedPlayback>;
}
