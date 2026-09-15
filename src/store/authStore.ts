import { create } from 'zustand';
import type { Student } from '@/types/entities';
import { services } from '@/services';
import { useActiveTestSessionStore } from '@/store/activeTestSessionStore';
import { useQuizSessionStore } from '@/store/quizSessionStore';
import { useNotificationPreferencesStore } from '@/store/notificationPreferencesStore';

interface AuthState {
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
  user?: Student;
  error?: string;
  bootstrap: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'idle',
  user: undefined,
  error: undefined,

  bootstrap: async () => {
    set({ status: 'loading' });
    const user = await services.auth.getCurrentUser();
    set({ status: user ? 'authenticated' : 'unauthenticated', user });
  },

  signIn: async (email: string, password: string) => {
    set({ status: 'loading', error: undefined });
    try {
      const user = await services.auth.signIn(email, password);
      set({ status: 'authenticated', user });
    } catch (e) {
      set({ status: 'unauthenticated', error: e instanceof Error ? e.message : 'Sign in failed' });
      throw e;
    }
  },

  signOut: async () => {
    const signedOutUserId = get().user?.id;
    await services.auth.signOut();
    if (signedOutUserId) {
      // Downloaded metadata/files stay on the device — DownloadRepository
      // scopes every read by userId, so a different student signing in on
      // this device can't see them, and deleting hundreds of MB on every
      // logout would be wasteful. Only the in-flight `queued`/`downloading`
      // status is parked as `paused` here, since nothing on this device
      // actually keeps fetching bytes once the session ends.
      await services.download.pauseActiveDownloads(signedOutUserId);
    }
    // These three stores all persist device-wide (not scoped by userId), so
    // leaving them set would hand the next account signed in on this device
    // the previous student's state:
    // - activeTestSessionStore: a timed test's startedAt/attemptId anchors.
    useActiveTestSessionStore.getState().clear();
    // - quizSessionStore: which question session (test/QBank/custom module)
    //   is currently in flight — in-memory only, but a stale value could
    //   still be read if a navigation stack surfaces this screen again
    //   before the next account starts its own session.
    useQuizSessionStore.getState().clear();
    // - notificationPreferencesStore: per-account toggles with no userId key.
    useNotificationPreferencesStore.getState().reset();
    set({ status: 'unauthenticated', user: undefined });
  },
}));
