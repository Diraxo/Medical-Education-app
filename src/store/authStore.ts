import { create } from 'zustand';
import type { Student } from '@/types/entities';
import { services } from '@/services';

interface AuthState {
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
  user?: Student;
  error?: string;
  bootstrap: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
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
    await services.auth.signOut();
    set({ status: 'unauthenticated', user: undefined });
  },
}));
