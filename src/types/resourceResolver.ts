import type { Resource, UUID } from './entities';

export interface ResolvedResource {
  uri: string;
}

/**
 * Mirrors VideoResolver (src/types/video.ts) for non-video lesson resources
 * (PDFs, slides, worksheets, links). Kept as its own interface rather than a
 * CourseRepository method because *where the bytes come from* (a remote R2
 * object vs. a local downloaded copy) is a distinct, swappable concern from
 * *what resources exist* — Phase C wires a local-file-aware implementation
 * in here the same way VideoResolver eventually wires Cloudflare Stream,
 * without any call site changing.
 */
export interface ResourceResolver {
  resolveResourceUri(resource: Resource, userId: UUID): Promise<ResolvedResource>;
}
