/**
 * Single composition-boundary flag deciding mock vs. Supabase repositories.
 * Read ONLY by services/index.ts — feature screens must never branch on this
 * themselves (see the composition-root doc comment there).
 */
export const isSupabaseModeRequested = process.env.EXPO_PUBLIC_USE_SUPABASE === 'true';
