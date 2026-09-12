import type { TranslationKey } from './en';

/**
 * Phase 1: a real, working subset is translated to prove the mechanism end
 * to end. Remaining keys intentionally fall back to English — full
 * translation is future content work, not an architecture change.
 */
const am: Partial<Record<TranslationKey, string>> = {
  'nav.home': 'መነሻ',
  'nav.courses': 'ኮርሶች',
  'nav.quiz': 'ፈተና',
  'nav.explore': 'ያስሱ',
  'nav.myLearning': 'ትምህርቴ',
  'nav.library': 'ቤተ-መጽሐፍት',
  'nav.notifications': 'ማሳወቂያዎች',
  'nav.profile': 'መገለጫ',

  'common.loading': 'በመጫን ላይ…',
  'common.retry': 'እንደገና ይሞክሩ',
  'common.continue': 'ይቀጥሉ',
  'common.cancel': 'ይቅር',
  'common.save': 'አስቀምጥ',
  'common.done': 'ተጠናቅቋል',

  'auth.signIn': 'ግባ',
  'auth.email': 'ኢሜይል',
  'auth.password': 'የይለፍ ቃል',

  'home.continueLearning': 'ትምህርት ይቀጥሉ',
  'home.categories': 'ምድቦች',

  'course.enroll': 'ይመዝገቡ',
};

export default am;
