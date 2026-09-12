import type { TranslationKey } from './en';

/**
 * Phase 1: a real, working subset is translated to prove the mechanism end
 * to end. Remaining keys intentionally fall back to English (see
 * `localization/index.ts`) — full translation is future content work, not
 * an architecture change.
 */
const so: Partial<Record<TranslationKey, string>> = {
  'nav.home': 'Guriga',
  'nav.courses': 'Koorsooyinka',
  'nav.quiz': 'Imtixaan',
  'nav.explore': 'Sahmin',
  'nav.myLearning': 'Waxbarashadayda',
  'nav.library': 'Maktabadda',
  'nav.notifications': 'Ogeysiis',
  'nav.profile': 'Xisaabtayda',

  'common.loading': 'Waa la soo raraya…',
  'common.retry': 'Isku day mar kale',
  'common.seeAll': 'Dhammaan eeg',
  'common.continue': 'Sii wad',
  'common.cancel': 'Jooji',
  'common.save': 'Keydi',
  'common.done': 'Waa dhammaaday',

  'auth.welcomeBack': 'Soo dhawow mar kale',
  'auth.signIn': 'Gal',
  'auth.email': 'Iimaylka',
  'auth.password': 'Furaha sirta ah',

  'home.continueLearning': 'Sii wad Barashada',
  'home.categories': 'Qaybaha',

  'course.enroll': 'Isdiiwaangeli',
  'course.continue': 'Sii wad Barashada',

  'streak.days': 'maalmood oo isku xigta',
};

export default so;
