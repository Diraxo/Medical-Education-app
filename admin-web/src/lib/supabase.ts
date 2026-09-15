import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

if (!isSupabaseConfigured) {
  // eslint-disable-next-line no-console
  console.error(
    'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing. Copy admin-web/.env.example to admin-web/.env and fill in the same project credentials the mobile app uses.',
  );
}

// Same anon key + RLS boundary as the mobile app — the Admin Web never uses
// a service_role key. Every write is authorized by Postgres RLS policies
// keyed off auth.uid()/is_admin()/is_instructor(), not by anything this
// client claims.
export const supabase = createClient<Database>(url ?? '', anonKey ?? '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
