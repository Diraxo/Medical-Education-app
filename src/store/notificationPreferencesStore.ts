import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface NotificationPreferencesState {
  allNotifications: boolean;
  emailNotifications: boolean;
  setAllNotifications: (value: boolean) => void;
  setEmailNotifications: (value: boolean) => void;
  /** Restores defaults on sign-out — this store is keyed device-wide, not per-student, so leaving a signed-out student's toggles in place would hand them to the next account on this device. */
  reset: () => void;
}

/**
 * Minimal persistence for the two Profile notification toggles, following
 * the same pattern as useThemeStore. This does not stand up push delivery
 * or a notification-preferences service — it only makes the toggles survive
 * app restarts instead of silently resetting.
 */
export const useNotificationPreferencesStore = create<NotificationPreferencesState>()(
  persist(
    (set) => ({
      allNotifications: true,
      emailNotifications: true,
      setAllNotifications: (value) => set({ allNotifications: value }),
      setEmailNotifications: (value) => set({ emailNotifications: value }),
      reset: () => set({ allNotifications: true, emailNotifications: true }),
    }),
    {
      name: 'learnora:notificationPreferences:v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
