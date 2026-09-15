import 'react-native-url-polyfill/auto';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SupabaseConfigError } from './errors';

/**
 * Mobile-client Supabase configuration. This is the ONLY place that may read
 * these two variables. Both are the public anon key pair — never a
 * service-role key, which must never ship inside the mobile app since it
 * bypasses RLS entirely.
 */
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | undefined;
let autoRefreshWired = false;

/**
 * Lazily creates the singleton Supabase client on first use. Throws
 * SupabaseConfigError rather than constructing a client against an empty
 * URL/key — screens must see a clear configuration error, never a client
 * that silently fails every request.
 */
export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new SupabaseConfigError(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and ' +
        'EXPO_PUBLIC_SUPABASE_ANON_KEY (see .env.example) before enabling ' +
        'EXPO_PUBLIC_USE_SUPABASE.',
    );
  }

  if (!client) {
    client = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });

    // Supabase's auto token refresh only ticks while something calls it —
    // pause it when the app is backgrounded and resume on foreground so a
    // returning user doesn't hit an expired-session error.
    if (!autoRefreshWired) {
      autoRefreshWired = true;
      AppState.addEventListener('change', (state) => {
        if (!client) return;
        if (state === 'active') client.auth.startAutoRefresh();
        else client.auth.stopAutoRefresh();
      });
    }
  }

  return client;
}
