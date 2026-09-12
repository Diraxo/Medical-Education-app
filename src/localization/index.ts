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

export function translate(locale: LocaleCode, key: TranslationKey): string {
  return dictionaries[locale][key] ?? en[key] ?? key;
}

export function useTranslation() {
  const locale = useLocaleStore((s) => s.locale);
  const setLocale = useLocaleStore((s) => s.setLocale);
  const t = (key: TranslationKey) => translate(locale, key);
  return { t, locale, setLocale };
}
