/**
 * Composition root.
 *
 * Every screen/store imports repositories from HERE, never from
 * `services/mock/*` directly. This keeps screens dependent on the stable
 * interfaces in `services/api/repositories.ts`, not on how those interfaces
 * happen to be implemented today.
 *
 * Real Supabase-backed implementations live under `services/supabase/*` and
 * are wired in below, gated by the single `EXPO_PUBLIC_USE_SUPABASE` flag
 * (services/config.ts) — screens/features never branch on that flag
 * themselves, and never talk to Supabase, AsyncStorage, or mock arrays
 * directly. Only twenty-one domains (auth/profile, course/taxonomy,
 * instructor, enrollment, purchase, subject/chapter/topic, progress,
 * question/QBank catalog, QBank attempts, tests/test attempts, streak,
 * weekly learning summary, question-of-the-day, downloads,
 * promotions/discounts, social (notes/bookmarks/certificates),
 * notifications/achievements (Phase D), exam categories, course bundles,
 * custom modules, quiz, and recommendation) have a Supabase implementation
 * so far — see the Phase 1 Supabase integration report for
 * what's still mock-only under this same flag, and PHASE 6 there for why
 * purchase/enrollment/test/bundle *purchase writes* still throw even in
 * Supabase mode — certificate issuance throws for the identical reason (see
 * socialRepository.ts). Notification creation and achievement awarding are
 * server/admin-only writes with no client-callable path (see
 * notificationRepository.ts) — same shape as certificate issuance.
 */
import { isSupabaseConfigured } from './supabase/client';
import { SupabaseConfigError } from './supabase/errors';
import { isSupabaseModeRequested } from './config';
import { courseRepository as supabaseCourseRepository, taxonomyRepository as supabaseTaxonomyRepository } from './supabase/repositories/courseRepository';
import { instructorRepository as supabaseInstructorRepository } from './supabase/repositories/instructorRepository';
import { authRepository as supabaseAuthRepository } from './supabase/repositories/authRepository';
import { enrollmentRepository as supabaseEnrollmentRepository } from './supabase/repositories/enrollmentRepository';
import { purchaseRepository as supabasePurchaseRepository } from './supabase/repositories/purchaseRepository';
import { subjectRepository as supabaseSubjectRepository } from './supabase/repositories/subjectRepository';
import { progressRepository as supabaseProgressRepository } from './supabase/repositories/progressRepository';
import { questionRepository as supabaseQuestionRepository } from './supabase/repositories/questionRepository';
import { qbankAttemptRepository as supabaseQbankAttemptRepository } from './supabase/repositories/qbankAttemptRepository';
import { testRepository as supabaseTestRepository } from './supabase/repositories/testRepository';
import { examCategoryRepository as supabaseExamCategoryRepository } from './supabase/repositories/examCategoryRepository';
import { streakRepository as supabaseStreakRepository, learningSummaryRepository as supabaseLearningSummaryRepository } from './supabase/repositories/homeInsightsRepository';
import { questionOfDayRepository as supabaseQuestionOfDayRepository } from './supabase/repositories/questionOfDayRepository';
import { downloadRepository as supabaseDownloadRepository } from './supabase/repositories/downloadRepository';
import { bundleRepository as supabaseBundleRepository } from './supabase/repositories/bundleRepository';
import { customModuleRepository as supabaseCustomModuleRepository } from './supabase/repositories/customModuleRepository';
import { quizRepository as supabaseQuizRepository } from './supabase/repositories/quizRepository';
import { recommendationEngine as supabaseRecommendationEngine } from './supabase/repositories/recommendationRepository';
import { promotionRepository as supabasePromotionRepository } from './supabase/repositories/promotionRepository';
import {
  noteRepository as supabaseNoteRepository,
  bookmarkRepository as supabaseBookmarkRepository,
  certificateRepository as supabaseCertificateRepository,
} from './supabase/repositories/socialRepository';
import {
  notificationRepository as supabaseNotificationRepository,
  achievementRepository as supabaseAchievementRepository,
} from './supabase/repositories/notificationRepository';
import { courseRepository as mockCourseRepository, taxonomyRepository as mockTaxonomyRepository } from './mock/courseRepository';
import { instructorRepository as mockInstructorRepository } from './mock/instructorRepository';
import { quizRepository } from './mock/quizRepository';
import { enrollmentRepository as mockEnrollmentRepository } from './mock/enrollmentRepository';
import { progressRepository as mockProgressRepository } from './mock/progressRepository';
import { noteRepository, bookmarkRepository, certificateRepository } from './mock/contentInteractionRepositories';
import { promotionRepository, recommendationEngine } from './mock/promotionAndRecommendation';
import { notificationRepository, achievementRepository } from './mock/notificationAndAchievementRepositories';
import { authRepository as mockAuthRepository } from './mock/authRepository';
import { createVideoResolver } from './mock/videoResolver';
import { createResourceResolver } from './mock/resourceResolver';
import { downloadRepository } from './mock/downloadRepository';
import { mockDb } from './mock/db';
import { subjectRepository as mockSubjectRepository } from './mock/subjectRepository';
import { questionRepository } from './mock/questionRepository';
import { examCategoryRepository } from './mock/examCategoryRepository';
import { testRepository as mockTestRepository } from './mock/testRepository';
import { customModuleRepository } from './mock/customModuleRepository';
import { qbankAttemptRepository } from './mock/qbankAttemptRepository';
import { purchaseRepository as mockPurchaseRepository } from './mock/purchaseRepository';
import { bundleRepository } from './mock/bundleRepository';
import { streakRepository, learningSummaryRepository } from './mock/homeInsights';
import { questionOfDayRepository } from './mock/questionOfDayRepository';

// Fail loudly at startup if Supabase mode is explicitly requested but
// unconfigured — never silently fall back to mock data (PHASE 10).
if (isSupabaseModeRequested && !isSupabaseConfigured) {
  throw new SupabaseConfigError(
    'EXPO_PUBLIC_USE_SUPABASE=true but EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY are missing. ' +
      'Set both in your .env (see .env.example), or unset EXPO_PUBLIC_USE_SUPABASE to keep using mock data.',
  );
}
const useSupabase = isSupabaseModeRequested;

// videoResolver/resourceResolver need whichever DownloadRepository is
// actually active (mock or Supabase) to know about a completed offline
// download — resolved here, once, rather than each resolver importing a
// hardcoded repository or reaching back into this module itself.
const activeDownloadRepository = useSupabase ? supabaseDownloadRepository : downloadRepository;

export const services = {
  course: useSupabase ? supabaseCourseRepository : mockCourseRepository,
  taxonomy: useSupabase ? supabaseTaxonomyRepository : mockTaxonomyRepository,
  instructor: useSupabase ? supabaseInstructorRepository : mockInstructorRepository,
  quiz: useSupabase ? supabaseQuizRepository : quizRepository,
  enrollment: useSupabase ? supabaseEnrollmentRepository : mockEnrollmentRepository,
  progress: useSupabase ? supabaseProgressRepository : mockProgressRepository,
  note: useSupabase ? supabaseNoteRepository : noteRepository,
  bookmark: useSupabase ? supabaseBookmarkRepository : bookmarkRepository,
  certificate: useSupabase ? supabaseCertificateRepository : certificateRepository,
  promotion: useSupabase ? supabasePromotionRepository : promotionRepository,
  recommendation: useSupabase ? supabaseRecommendationEngine : recommendationEngine,
  notification: useSupabase ? supabaseNotificationRepository : notificationRepository,
  achievement: useSupabase ? supabaseAchievementRepository : achievementRepository,
  auth: useSupabase ? supabaseAuthRepository : mockAuthRepository,
  video: createVideoResolver(activeDownloadRepository),
  resource: createResourceResolver(activeDownloadRepository),

  // Phase 3: Medical education
  subject: useSupabase ? supabaseSubjectRepository : mockSubjectRepository,
  question: useSupabase ? supabaseQuestionRepository : questionRepository,
  examCategory: useSupabase ? supabaseExamCategoryRepository : examCategoryRepository,
  test: useSupabase ? supabaseTestRepository : mockTestRepository,
  customModule: useSupabase ? supabaseCustomModuleRepository : customModuleRepository,
  qbankAttempt: useSupabase ? supabaseQbankAttemptRepository : qbankAttemptRepository,
  purchase: useSupabase ? supabasePurchaseRepository : mockPurchaseRepository,
  bundle: useSupabase ? supabaseBundleRepository : bundleRepository,

  // Phase 3C-3: Home real-data engines
  streak: useSupabase ? supabaseStreakRepository : streakRepository,
  learningSummary: useSupabase ? supabaseLearningSummaryRepository : learningSummaryRepository,
  questionOfDay: useSupabase ? supabaseQuestionOfDayRepository : questionOfDayRepository,

  // Phase A: Offline downloads foundation (metadata + lifecycle only — see DownloadRepository doc)
  download: activeDownloadRepository,
};

/** Call once at app startup so the first repository call isn't the one paying for hydration. */
export async function initServices(): Promise<void> {
  if (!useSupabase) await mockDb.ready();
}
