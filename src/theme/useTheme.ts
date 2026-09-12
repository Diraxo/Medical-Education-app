import { useColorScheme } from 'react-native';
import { useThemeStore } from '@/store/themeStore';
import { darkColors, lightColors, radius, shadow, spacing, typography, motion, type ThemeColors, type ThemeMode } from './tokens';

export interface Theme {
  mode: ThemeMode;
  resolvedScheme: 'light' | 'dark';
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadow: typeof shadow;
  motion: typeof motion;
  setMode: (mode: ThemeMode) => void;
}

/**
 * No React Context wrapper is needed here — Zustand already gives every
 * component a subscribed, reactive read of theme mode, and `useColorScheme`
 * gives the live OS scheme. Combining them here keeps "system" mode correct
 * even if the OS theme changes while the app is open.
 */
export function useTheme(): Theme {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const rawSystemScheme = useColorScheme();
  const systemScheme: 'light' | 'dark' = rawSystemScheme === 'dark' ? 'dark' : 'light';

  const resolvedScheme = mode === 'system' ? systemScheme : mode;
  const colors = resolvedScheme === 'dark' ? darkColors : lightColors;

  return { mode, resolvedScheme, colors, spacing, radius, typography, shadow, motion, setMode };
}
