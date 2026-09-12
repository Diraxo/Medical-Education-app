import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import en, { type TranslationKey } from './en';
import so from './so';
import am from './am';

export type LocaleCode = 'en' | 'so' | 'am';

export const SUPPORTED_LOCALES: { code: LocaleCode; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'so', label: 'Somali', nativeLabel: 'Af-Soomaali' },
  { code: 'am', label: 'Amharic', nativeLabel: 'አማርኛ' },
];

const dictionaries: Record<LocaleCode, Partial<Record<TranslationKey, string>>> = { en, so, am };

interface LocaleState {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
}

/**
 * Default is always English per Section 17 of the spec — we deliberately do
 * NOT auto-select Somali/Amharic from the device locale, since those
 * dictionaries are partial placeholders in Phase 1 and silently switching a
 * user into a half-translated UI would be a worse experience than English.
 */
export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'en',
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: 'learnora:locale:v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
}

export function translate(locale: LocaleCode, key: TranslationKey, vars?: Record<string, string | number>): string {
  return interpolate(dictionaries[locale][key] ?? en[key] ?? key, vars);
}

export function useTranslation() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const t = (key: TranslationKey, vars?: Record<string, string | number>) => translate(locale, key, vars);
  return { t, locale, setLocale };
}
