/**
 * Centralized design tokens. Screens/components should never choose a raw
 * color or font size directly — they consume these tokens through
 * `useTheme()` (see ThemeProvider.tsx) so light/dark stays consistent and a
 * future rebrand only touches this file.
 */

/**
 * Centralized design tokens. Screens/components should never choose a raw
 * color, font size, or font family directly — they consume these tokens
 * through `useTheme()` (see useTheme.ts) so light/dark and brand identity
 * stay consistent, and a future rebrand only touches this file.
 *
 * ---------------------------------------------------------------------
 * Visual identity (Learnora)
 * ---------------------------------------------------------------------
 * Grounded in the product's actual audience: a serious education platform
 * for Somali-region learners, not a generic SaaS dashboard. Deliberately
 * avoids the two most common "AI-generated" palette tells (warm cream +
 * terracotta; near-black + acid accent) in favor of a cool paper
 * background with a deep emerald-teal brand color — a hue associated with
 * growth/learning without leaning on a stock SaaS blue. Gold is reserved
 * strictly for achievements/streaks so it keeps its meaning.
 *
 * Type pairing is deliberate, not the platform default: Fraunces (a warm,
 * characterful serif with real optical presence) carries headlines and
 * course titles; Inter handles UI text and anything read at small sizes.
 * The two are visually distinct enough to divide "editorial" content
 * (what a course is) from "interface" content (buttons, meta, labels).
 */

export const palette = {
  brand50: '#EAF3F1',
  brand100: '#CFE6E1',
  brand300: '#6FB3A6',
  brand500: '#1D6F63',
  brand600: '#175A50',
  brand700: '#12463E',

  brandDark300: '#4FC2AE',

  ink900: '#0F1F1B',
  ink800: '#16302B',
  ink700: '#1E3833',
  ink500: '#5B6E69',
  ink300: '#9AB0AA',
  ink100: '#E2E7E4',
  ink50: '#F4F6F5',

  white: '#FFFFFF',
  black: '#000000',

  success500: '#3F9142',
  warning500: '#C9791E',
  danger500: '#C4453B',

  gold500: '#C98A2C', // reserved for streaks/achievements/ratings, used sparingly
  goldDark300: '#E0A83E',
};

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceSunken: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textInverse: string;
  brand: string;
  brandOn: string;
  brandMuted: string;
  success: string;
  warning: string;
  danger: string;
  gold: string;
  tabInactive: string;
  overlay: string;
}

export const lightColors: ThemeColors = {
  background: palette.ink50,
  surface: palette.white,
  surfaceElevated: palette.white,
  surfaceSunken: palette.ink900,
  border: palette.ink100,
  textPrimary: palette.ink900,
  textSecondary: palette.ink500,
  textInverse: palette.white,
  brand: palette.brand500,
  brandOn: palette.white,
  brandMuted: palette.brand50,
  success: palette.success500,
  warning: palette.warning500,
  danger: palette.danger500,
  gold: palette.gold500,
  tabInactive: palette.ink300,
  overlay: 'rgba(15,31,27,0.5)',
};

export const darkColors: ThemeColors = {
  background: '#0B1614',
  surface: palette.ink800,
  surfaceElevated: palette.ink700,
  surfaceSunken: '#081210',
  border: palette.ink700,
  textPrimary: '#EAF2EF',
  textSecondary: palette.ink300,
  textInverse: palette.ink900,
  brand: palette.brandDark300,
  brandOn: palette.ink900,
  brandMuted: 'rgba(79,194,174,0.14)',
  success: palette.success500,
  warning: palette.warning500,
  danger: palette.danger500,
  gold: palette.goldDark300,
  tabInactive: palette.ink500,
  overlay: 'rgba(0,0,0,0.6)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

/**
 * Font family roles. The actual font files are loaded once at app startup
 * (see theme/useAppFonts.ts) via @expo-google-fonts; these string keys must
 * match the family names registered by expo-font exactly.
 */
export const fontFamily = {
  displayRegular: 'Fraunces_500Medium',
  displaySemibold: 'Fraunces_600SemiBold',
  displayBold: 'Fraunces_700Bold',
  displayItalic: 'Fraunces_500Medium_Italic',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
};

export const typography = {
  displayLg: { fontSize: 32, lineHeight: 38, fontFamily: fontFamily.displayBold },
  displayMd: { fontSize: 25, lineHeight: 31, fontFamily: fontFamily.displaySemibold },
  h1: { fontSize: 20, lineHeight: 26, fontFamily: fontFamily.displaySemibold },
  h2: { fontSize: 17, lineHeight: 22, fontFamily: fontFamily.bodySemibold },
  bodyLg: { fontSize: 16, lineHeight: 24, fontFamily: fontFamily.body },
  body: { fontSize: 14, lineHeight: 20, fontFamily: fontFamily.body },
  bodyStrong: { fontSize: 14, lineHeight: 20, fontFamily: fontFamily.bodySemibold },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.bodyMedium },
  overline: { fontSize: 12, lineHeight: 16, fontFamily: fontFamily.bodySemibold },
};

export const shadow = {
  card: {
    shadowColor: palette.black,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  floating: {
    shadowColor: palette.black,
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
};

/**
 * Motion tokens per Section 18: every duration/easing is named by intent
 * (feedback, celebration, transition) so animations stay purposeful and
 * consistent instead of ad hoc per screen.
 */
export const motion = {
  durationFast: 150,
  durationBase: 250,
  durationSlow: 400,
  durationCelebration: 700,
  easingStandard: [0.2, 0, 0, 1] as const,
  easingDecelerate: [0, 0, 0.2, 1] as const,
  easingSpringConfig: { damping: 16, stiffness: 180, mass: 0.9 },
};

export type ThemeMode = 'light' | 'dark' | 'system';
