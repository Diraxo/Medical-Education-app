import type { Resource, UUID } from '@/types/entities';
import type { ResolvedResource, ResourceResolver } from '@/types/resourceResolver';
import type { DownloadRepository } from '@/services/api/repositories';
import { withLatency } from './db';

/**
 * Mirrors videoResolver: prefers a completed offline download over the
 * catalog's remote uri when one exists for this user+resource. Dormant
 * until Phase C actually writes a local file — see downloadRepository doc.
 *
 * Takes the active `DownloadRepository` as a dependency for the same reason
 * videoResolver does — see createVideoResolver's doc comment.
 */
export function createResourceResolver(downloadRepository: DownloadRepository): ResourceResolver {
  return {
    async resolveResourceUri(resource: Resource, userId: UUID): Promise<ResolvedResource> {
      const download = await downloadRepository.getDownload(userId, 'resource', resource.id);
      if (download?.status === 'completed' && download.localUri) {
        return withLatency({ uri: download.localUri }, 30);
      }
      return withLatency({ uri: resource.uri }, 120);
    },
  };
}
