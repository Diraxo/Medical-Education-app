/**
 * Composition root.
 *
 * Every screen/store imports repositories from HERE, never from
 * `services/mock/*` directly. This keeps screens dependent on the stable
 * interfaces in `services/api/repositories.ts`, not on how those interfaces
 * happen to be implemented today.
 *
 * When the real backend arrives, this file's assignments get replaced with
 * `services/api/supabase*.ts` implementations — but that is unlikely to be
 * the *only* change. A real backend typically also needs: session/auth
 * lifecycle (token refresh, RLS-aware requests), pagination/cursor support
 * on list methods, signed file/video URLs, realtime subscriptions for
 * live updates, and server-enforced authorization. Some of those may
 * require small additions to the interfaces themselves. The guarantee this
 * architecture makes is narrower and more honest: screens/features never
 * talk to Supabase, AsyncStorage, or mock arrays directly — they only ever
 * call these interfaces — so that work stays isolated to `services/api/*`
 * and this composition root instead of rippling through the UI.
 */
import { courseRepository, taxonomyRepository } from './mock/courseRepository';
import { instructorRepository } from './mock/instructorRepository';
import { quizRepository } from './mock/quizRepository';
import { enrollmentRepository } from './mock/enrollmentRepository';
import { progressRepository } from './mock/progressRepository';
import { noteRepository, bookmarkRepository, certificateRepository } from './mock/contentInteractionRepositories';
import { promotionRepository, recommendationEngine } from './mock/promotionAndRecommendation';
import { notificationRepository, achievementRepository } from './mock/notificationAndAchievementRepositories';
import { authRepository } from './mock/authRepository';
import { videoResolver } from './mock/videoResolver';
import { mockDb } from './mock/db';
import { subjectRepository } from './mock/subjectRepository';
import { questionRepository } from './mock/questionRepository';
import { examCategoryRepository } from './mock/examCategoryRepository';
import { testRepository } from './mock/testRepository';
import { customModuleRepository } from './mock/customModuleRepository';
import { purchaseRepository } from './mock/purchaseRepository';
import { bundleRepository } from './mock/bundleRepository';

export const services = {
  course: courseRepository,
  taxonomy: taxonomyRepository,
  instructor: instructorRepository,
  quiz: quizRepository,
  enrollment: enrollmentRepository,
  progress: progressRepository,
  note: noteRepository,
  bookmark: bookmarkRepository,
  certificate: certificateRepository,
  promotion: promotionRepository,
  recommendation: recommendationEngine,
  notification: notificationRepository,
  achievement: achievementRepository,
  auth: authRepository,
  video: videoResolver,
  
  // Phase 3: Medical education
  subject: subjectRepository,
  question: questionRepository,
  examCategory: examCategoryRepository,
  test: testRepository,
  customModule: customModuleRepository,
  purchase: purchaseRepository,
  bundle: bundleRepository,
};

/** Call once at app startup so the first repository call isn't the one paying for hydration. */
export async function initServices(): Promise<void> {
  await mockDb.ready();
}
