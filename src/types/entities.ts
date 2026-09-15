/**
 * Core relational domain model.
 *
 * These types intentionally mirror the shape we expect the future Supabase
 * Postgres schema to take (snake_case columns become camelCase fields,
 * foreign keys become `xxxId` relationship fields). The mobile app never
 * embeds a parent's full object inside a child by value — it references by
 * id and resolves the relationship through a repository. This is what lets
 * the future web dashboard mutate one row and have every mobile screen that
 * depends on it stay correct without special-casing.
 */

export type ISODateString = string;
export type UUID = string;

// ---------------------------------------------------------------------------
// Users & roles
// ---------------------------------------------------------------------------

export type UserRole = 'student' | 'instructor' | 'admin' | 'super_admin';

export interface BaseUser {
  id: UUID;
  role: UserRole;
  name: string;
  email: string;
  avatarUrl?: string;
  country?: string;
  city?: string;
  languages?: string[];
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Student extends BaseUser {
  role: 'student';
  bio?: string;
  streak: StreakSummary;
  xp: number;
  level: number;
  onboardingCompletedAt?: ISODateString;
}

export interface Instructor extends BaseUser {
  role: 'instructor';
  bio: string;
  expertise: string[];
  qualifications: string[];
  socialLinks?: Partial<Record<'website' | 'linkedin' | 'twitter' | 'youtube', string>>;
  rating: number;
  studentCount: number;
  courseIds: UUID[];
  status: 'active' | 'suspended' | 'pending';
}

// ---------------------------------------------------------------------------
// Taxonomy
// ---------------------------------------------------------------------------

export interface Category {
  id: UUID;
  name: string;
  slug: string;
  icon: string; // name of an @expo/vector-icons glyph
  description?: string;
  subcategoryIds: UUID[];
}

export interface Subcategory {
  id: UUID;
  categoryId: UUID;
  name: string;
  slug: string;
}

// ---------------------------------------------------------------------------
// Course hierarchy: Course -> Module -> Lesson -> Resource / Quiz -> Question
// ---------------------------------------------------------------------------

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced' | 'all_levels';
export type CourseLanguage = 'en' | 'so' | 'am';
export type CourseStatus = 'draft' | 'published' | 'archived';

/**
 * Individual-purchase pricing model (Phase 3C-2 product-model correction):
 * every purchasable item (Course/Subject/Test) carries its own independently
 * authored ETB and USD price. The two currencies are NEVER derived from one
 * another — no exchange rate exists anywhere in this app. The future
 * owner/admin dashboard supplies both values directly.
 */
export interface DualPrice {
  etb: number;
  usd: number;
}

export interface PricingInfo {
  price: DualPrice;
  /** Resolved at read time by merging any active Discount records. */
  activeDiscountId?: UUID;
}

/** @deprecated use PricingInfo — kept as an alias to minimize churn at call sites. */
export type CoursePricing = PricingInfo;

export interface CourseStats {
  studentCount: number;
  rating: number;
  ratingCount: number;
  totalDurationMinutes: number;
  lessonCount: number;
}

export interface Course {
  id: UUID;
  instructorId: UUID;
  categoryId: UUID;
  subcategoryId?: UUID;
  title: string;
  subtitle: string;
  description: string;
  learningOutcomes: string[];
  requirements: string[];
  thumbnailUrl: string;
  level: CourseLevel;
  language: CourseLanguage;
  status: CourseStatus;
  pricing: CoursePricing;
  stats: CourseStats;
  moduleIds: UUID[];
  tags: string[];

  // Phase 3: Medical education hierarchy links.
  // NOTE: the authoritative Course<->Subject relationship is
  // `Subject.courseId` (a Subject belongs to at most one Course). There is
  // deliberately no `Course.subjectIds` here — it was a redundant second
  // relationship that could drift from Subject.courseId, so it was removed
  // in the Phase 3B architecture correction. To find a course's subjects,
  // call `subjectRepository.listSubjectsForCourse(courseId)`.
  examCategoryIds?: UUID[];            // Which exams this course prepares for

  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/**
 * Module/Chapter reconciliation decision (Phase 3B):
 *
 * `Module` (below) is the Phase 2 linear curriculum container used by every
 * course's learning player, and `Chapter` (further down) is the Phase 3
 * medical-taxonomy container used by Subject navigation. These used to be
 * two competing, independently-authored structural concepts describing the
 * same content (e.g. two separate records both titled "Bones of the Upper
 * Limb"). They are now reconciled by ownership rather than by merging the
 * types outright (renaming Module -> Chapter everywhere would have touched
 * the entire Phase 2 learning-player UI for no behavioral gain):
 *
 *   - For a course that has a linked Subject (`Subject.courseId`), the
 *     Subject's Chapter/Topic content is authored once and the matching
 *     Module/Lesson content is derived from it at seed time (title,
 *     duration, video source, preview flag are copied — never re-typed).
 *     `Topic.lessonId` records which Lesson a Topic was derived from.
 *   - Module keeps the linear "pacing" view a course author controls;
 *     Chapter keeps the topical "study by subject" view. Both are backed by
 *     the same underlying content, linked via `Chapter.courseId` /
 *     `Topic.courseId` (mirroring `Subject.courseId`) and `Topic.lessonId`,
 *     so there is exactly one authored source of truth instead of two.
 */
export interface Module {
  id: UUID;
  courseId: UUID;
  title: string;
  order: number;
  lessonIds: UUID[];
}

export type LessonKind = 'video' | 'article' | 'assignment';

export interface Lesson {
  id: UUID;
  moduleId: UUID;
  courseId: UUID;
  title: string;
  order: number;
  kind: LessonKind;
  durationSeconds: number;
  videoSourceId?: UUID; // resolves through the VideoSource abstraction
  articleBody?: string;
  resourceIds: UUID[];
  quizId?: UUID;
  isPreview: boolean; // viewable without enrollment (e.g. first lesson)
}

export type ResourceKind = 'pdf' | 'slides' | 'worksheet' | 'link' | 'doc';

export interface Resource {
  id: UUID;
  lessonId: UUID;
  title: string;
  kind: ResourceKind;
  fileSizeBytes?: number;
  /** Future: a Cloudflare R2 object key. For now, a mock local/remote uri. */
  uri: string;
}

// ---------------------------------------------------------------------------
// Medical Education Hierarchy (Phase 3)
// ---------------------------------------------------------------------------

export type SubjectStatus = 'draft' | 'published' | 'archived';

export interface Subject {
  id: UUID;
  categoryId: UUID;                    // Links to Category (Technology, Medical, etc.)
  /**
   * The authoritative Course<->Subject relationship: which Course this
   * subject's curriculum belongs to. Absent for subjects that exist purely
   * as a QBank/Test topic category with no full paid course yet (e.g.
   * Pathology may only back a question bank today). When present, this
   * subject's Chapter/Topic tree and that course's Module/Lesson tree
   * describe the SAME content — see the Module/Chapter reconciliation note
   * above `Module`.
   */
  courseId?: UUID;
  name: string;                        // e.g., "Anatomy", "Cardiology"
  slug: string;
  description?: string;
  icon?: string;                       // @expo/vector-icons name
  order: number;                       // Display order within category
  chapterIds: UUID[];                  // Ordered list of chapters
  topicCount?: number;                 // Denormalized for quick UI display
  /**
   * A Subject is independently purchasable. Access is granted by EITHER a
   * direct Subject purchase OR ownership of the linked Course (courseId
   * above), since a linked Subject's content is the same content as that
   * course's — see subjectAccess.getSubjectAccessInfo. A subject with no
   * linked course (a QBank-only category) is gated purely on its own price.
   */
  pricing: PricingInfo;
  status: SubjectStatus;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Chapter {
  id: UUID;
  subjectId: UUID;
  /** Mirrors `Subject.courseId` — present once the parent Subject is linked to a Course. */
  courseId?: UUID;
  title: string;
  order: number;
  topicIds: UUID[];                    // Topics within this chapter
  status: 'draft' | 'published';
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Topic {
  id: UUID;
  chapterId: UUID;
  subjectId: UUID;
  /** Mirrors `Subject.courseId` — present once the parent Subject is linked to a Course. */
  courseId?: UUID;
  /**
   * When this topic's content is shared with a course's Module/Lesson
   * curriculum (see the Module/Chapter reconciliation note above `Module`),
   * this points at the Lesson it was derived from. Content fields below
   * (title/kind/videoSourceId/durationSeconds/resourceIds/isPreview) are
   * copied from that Lesson at seed time, never re-authored separately, so
   * the two trees cannot drift apart.
   */
  lessonId?: UUID;
  title: string;
  order: number;
  kind: 'video' | 'article' | 'interactive';
  durationSeconds: number;
  videoSourceId?: UUID;                // For video content
  articleBody?: string;                // For article content
  resourceIds: UUID[];                 // Attached resources (PDFs, links, etc.)
  questionIds?: UUID[];                // Related questions from unified Question model
  isPreview: boolean;                  // Viewable without enrollment
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type ExamCategoryStatus = 'active' | 'archived';

export interface ExamCategory {
  id: UUID;
  name: string;                        // e.g., "FMGE", "NEET PG", "INI-CET"
  slug: string;
  description?: string;
  icon?: string;                       // @expo/vector-icons name
  year?: number;                       // e.g., 2024
  institution?: string;                // e.g., "Medical Council of India"
  testIds: UUID[];                     // Tests in this category
  order: number;                       // Display order
  status: ExamCategoryStatus;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type TestType = 'video_based' | 'predictive' | 'practice' | 'mock' | 'live';
export type TestStatus = 'draft' | 'published' | 'archived';

export interface Test {
  id: UUID;
  examCategoryId: UUID;                // Links to FMGE, NEET PG, etc.
  title: string;
  description?: string;
  type: TestType;                      // video_based, predictive, practice, mock, live
  questionIds: UUID[];                 // Direct references to Question entities (unified model);
                                        // RLS-gated — [] for a catalog-visible but unpurchased paid test.
                                        // Runner/scoring code must use this; display code should prefer questionCount.
  durationSeconds: number;
  pricing: PricingInfo;
  /**
   * Catalog-safe question count, distinct from `questionIds.length`. A
   * published-but-unpurchased paid test is catalog-visible, but its actual
   * question content stays access-gated (RLS: has_test_access) — so
   * `questionIds` for that test is legitimately `[]` while `questionCount`
   * still reflects the real "N questions" catalog metadata. For a test the
   * caller has full access to, the two should normally agree
   * (`questionCount === questionIds.length`). Backend-populated only
   * (Supabase repository via the `test_question_count` RPC — see
   * 022_test_catalog_visibility.sql); the mock repository leaves it
   * undefined and callers fall back to questionIds.length.
   */
  questionCount?: number;
  passingScorePercent?: number;
  scheduledStartAt?: ISODateString;    // For live/upcoming tests
  scheduledEndAt?: ISODateString;
  year?: number;                       // e.g., 2024
  institution?: string;                // e.g., "NEET"
  status: TestStatus;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type TestAttemptStatus = 'in_progress' | 'submitted' | 'reviewed';

export interface TestAttempt {
  id: UUID;
  userId: UUID;
  testId: UUID;
  examCategoryId: UUID;
  answeredChoiceIdByQuestionId: Record<UUID, UUID>;  // question ID → choice ID
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  startedAt: ISODateString;
  completedAt?: ISODateString;
  durationSeconds?: number;            // Actual time taken
  status: TestAttemptStatus;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/**
 * A QBank practice session's result. Deliberately separate from `TestAttempt`
 * (which requires `testId`/`examCategoryId`) — QBank practice has neither a
 * Test nor a guaranteed single ExamCategory behind it, so reusing TestAttempt
 * would mean faking those fields. Reuses the same unified `Question` model
 * and the same scoring engine (questionScoring.ts) as every other attempt
 * type; only the record shape differs.
 */
export interface QBankAttempt {
  id: UUID;
  userId: UUID;
  questionIds: UUID[];
  answeredChoiceIdByQuestionId: Record<UUID, UUID>;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  startedAt: ISODateString;
  completedAt?: ISODateString;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CustomModule {
  id: UUID;
  userId: UUID;
  name: string;                        // e.g., "Surgery Revision"
  description?: string;
  questionIds: UUID[];                 // References to Question entities (unified model)
  filters?: {
    subjectIds?: UUID[];
    chapterIds?: UUID[];
    topicIds?: UUID[];
    examCategoryIds?: UUID[];
    difficulty?: 'easy' | 'medium' | 'hard';
    limit?: number;
  };
  createdAt: ISODateString;
  updatedAt: ISODateString;
  lastAttemptedAt?: ISODateString;
}

// ---------------------------------------------------------------------------
// Purchases / entitlements (Phase 3C-2 product-model correction)
//
// Learnora is an individual content-purchase platform, not a subscription
// platform: there is no platform-wide plan/trial/entitlement. Each
// purchasable item (course/subject/quiz/test) has its own price, and a
// student's access to it is decided purely by: is it free, or does the
// student own a Purchase (or, for courses specifically, an Enrollment) row
// for that exact item. See src/utils/access.ts, courseAccess.ts,
// subjectAccess.ts, testAccess.ts for the resolution logic.
// ---------------------------------------------------------------------------

export type PurchasableItemType = 'course' | 'subject' | 'quiz' | 'test';
export type PurchaseStatus = 'active' | 'refunded';

/**
 * The generic cross-item purchase ledger. Course purchases also create a
 * matching Enrollment (below) since course ownership/progress/certificates
 * are already keyed off Enrollment — Purchase does not replace Enrollment,
 * it is the item-agnostic record that Enrollment (course-only) sits on top
 * of. Subject/Quiz/Test ownership is read directly from Purchase.
 */
export interface Purchase {
  id: UUID;
  studentId: UUID;
  itemType: PurchasableItemType;
  itemId: UUID;
  /** Snapshot of the price paid — purchase history must survive later catalog price changes. */
  priceAtPurchase: DualPrice;
  purchasedAt: ISODateString;
  status: PurchaseStatus;
  /** Future: 'apple_iap' | 'google_iap' | ... — only mock purchases exist in this phase. */
  source: 'mock_purchase';
}

// ---------------------------------------------------------------------------
// Course bundles (Phase 3C-2): admin-defined multi-course discounts. A
// bundle is not itself consumable content — buying one grants Enrollment in
// each included course through the existing single-course purchase path
// (see bundleRepository.purchaseBundle), so it needs no new access model.
// ---------------------------------------------------------------------------

export type BundleMode = 'specific' | 'any_count';

export interface CourseBundle {
  id: UUID;
  title: string;
  description?: string;
  mode: BundleMode;
  /** Required when mode === 'specific' — the exact fixed set of courses. */
  courseIds?: UUID[];
  /** Optional whitelist for mode === 'any_count'; absent means any published course qualifies. */
  eligibleCourseIds?: UUID[];
  /** For 'specific' this equals courseIds.length; for 'any_count' it's the required selection count. */
  courseCount: number;
  bundlePrice: DualPrice;
  isActive: boolean;
  startsAt: ISODateString;
  expiresAt?: ISODateString;
  createdAt: ISODateString;
}

/**
 * Parallel ledger to Purchase — a bundle purchase doesn't map to one
 * PurchasableItemType, so it's recorded once here for history/"My
 * Purchases" while each included course still gets a normal Enrollment.
 */
export interface BundlePurchase {
  id: UUID;
  studentId: UUID;
  bundleId: UUID;
  courseIds: UUID[];
  totalPricePaid: DualPrice;
  purchasedAt: ISODateString;
  status: PurchaseStatus;
}

// ---------------------------------------------------------------------------
// Quizzes, practice tests, questions
// ---------------------------------------------------------------------------

export type QuizScope = 'lesson' | 'module' | 'course';
export type QuizKind = 'lesson_check' | 'practice_test';

export interface AnswerChoice {
  id: UUID;
  questionId: UUID;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: UUID;
  
  // Original lesson quiz context (optional for backward compatibility)
  quizId?: UUID;
  order?: number;
  
  // Medical taxonomy (Phase 3: enables subject-based learning)
  subjectId?: UUID;                    // e.g., Anatomy, Cardiology
  chapterId?: UUID;                    // e.g., Upper Limb, Thorax
  topicId?: UUID;                      // e.g., Bones, Muscles, Nerves
  courseId?: UUID;                     // Optional course association
  
  // Question content
  prompt: string;
  explanation: string;
  imageUrl?: string;                   // Optional question image/diagram
  
  // Choices & answer
  choiceIds: UUID[];
  correctAnswerId?: UUID;              // Direct reference for faster lookup
  
  // Metadata (Phase 3: enables filtering, categorization)
  difficulty?: 'easy' | 'medium' | 'hard';
  questionType?: 'mcq' | 'maq' | 'truefalse'; // Extensible question types
  tags?: string[];                     // Searchable tags
  source?: string;                     // e.g., "NEET PG 2022", "FMGE 2023"
  examCategoryIds?: UUID[];            // Which exams feature this question
  
  // Usage (Phase 3: tracks where question appears)
  testIds?: UUID[];                    // Which tests include this question
  isBookmarked?: boolean;              // Denormalized; canonical stored in Bookmark table
  
  createdAt?: ISODateString;
  updatedAt?: ISODateString;
}

export interface Quiz {
  id: UUID;
  scope: QuizScope;
  kind: QuizKind;
  courseId: UUID;
  moduleId?: UUID;
  lessonId?: UUID;
  title: string;
  questionIds: UUID[];
  timeLimitSeconds?: number; // practice tests only
  passingScorePercent: number;
}

// ---------------------------------------------------------------------------
// Enrollment / entitlement (future signed-playback boundary)
// ---------------------------------------------------------------------------

export type EnrollmentStatus = 'active' | 'expired' | 'refunded';

export interface Enrollment {
  id: UUID;
  userId: UUID;
  courseId: UUID;
  purchaseId?: UUID;
  status: EnrollmentStatus;
  enrolledAt: ISODateString;
  expiresAt?: ISODateString;
  source: 'mock_free_enroll' | 'mock_purchase';
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

export interface LessonProgress {
  id: UUID;
  userId: UUID;
  lessonId: UUID;
  courseId: UUID;
  completed: boolean;
  lastPositionSeconds: number;
  completedAt?: ISODateString;
  updatedAt: ISODateString;
}

export interface CourseProgressSummary {
  courseId: UUID;
  completedLessonCount: number;
  totalLessonCount: number;
  percentComplete: number;
  lastLessonId?: UUID;
  estimatedRemainingMinutes: number;
}

// ---------------------------------------------------------------------------
// Quiz attempts
// ---------------------------------------------------------------------------

export interface QuizAttempt {
  id: UUID;
  userId: UUID;
  quizId: UUID;
  answeredChoiceIdByQuestionId: Record<UUID, UUID>;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  startedAt: ISODateString;
  completedAt?: ISODateString;
}

// ---------------------------------------------------------------------------
// Notes & Bookmarks
// ---------------------------------------------------------------------------

export interface Note {
  id: UUID;
  userId: UUID;
  courseId: UUID;
  moduleId: UUID;
  lessonId: UUID;
  timestampSeconds: number;
  body: string;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export type BookmarkTargetType = 'lesson' | 'resource' | 'question' | 'course';

export interface Bookmark {
  id: UUID;
  userId: UUID;
  targetType: BookmarkTargetType;
  targetId: UUID;
  /** Absent for targets not scoped to a course (e.g. a standalone QBank question). */
  courseId?: UUID;
  createdAt: ISODateString;
}

// ---------------------------------------------------------------------------
// Certificates
// ---------------------------------------------------------------------------

export interface Certificate {
  id: UUID;
  userId: UUID;
  courseId: UUID;
  instructorId: UUID;
  certificateNumber: string;
  issuedAt: ISODateString;
  /** Placeholder for a future verification-page URL encoded in a QR code. */
  verificationUrl: string;
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export interface Review {
  id: UUID;
  userId: UUID;
  courseId: UUID;
  rating: 1 | 2 | 3 | 4 | 5;
  body: string;
  isVerifiedEnrollment: boolean;
  createdAt: ISODateString;
}

// ---------------------------------------------------------------------------
// Promotions, discounts, recommendations
// ---------------------------------------------------------------------------

export type HomePromotionType =
  | 'featured_course'
  | 'promotional_banner'
  | 'discount_campaign'
  | 'new_course_announcement'
  | 'featured_instructor'
  | 'learning_recommendation'
  | 'announcement'
  | 'special_offer';

/** What a promotion navigates to when tapped. 'none' means informational only. */
export type PromotionTargetType = 'course' | 'subject' | 'quiz' | 'test' | 'instructor' | 'bundle' | 'none';

export interface HomePromotion {
  id: UUID;
  title: string;
  subtitle: string;
  imageUrl: string;
  type: HomePromotionType;
  targetType: PromotionTargetType;
  /** Absent iff targetType === 'none'. */
  targetId?: UUID;
  discountId?: UUID;
  startDate: ISODateString;
  endDate: ISODateString;
  isActive: boolean;
  priority: number;
}

export type DiscountKind = 'percentage' | 'fixed';

export interface Discount {
  id: UUID;
  kind: DiscountKind;
  /** 0-100, used when kind === 'percentage'. Applied independently to etb and usd — never a conversion. */
  percentValue?: number;
  /** Independent ETB/USD amounts to subtract, used when kind === 'fixed'. */
  fixedValue?: DualPrice;
  courseIds: UUID[];
  /** Optional — lets an admin-defined discount also target eligible Tests, without a separate discount system. */
  testIds?: UUID[];
  startDate: ISODateString;
  endDate: ISODateString;
  usageLimit?: number;
  usageCount: number;
  isActive: boolean;
}

/** A single recommendation, produced by whatever engine implements RecommendationEngine. */
export interface Recommendation {
  courseId: UUID;
  reason: string;
  score: number; // 0-1, higher = stronger match
}

// ---------------------------------------------------------------------------
// Question of the Day (Phase 3C-3): admin schedules an existing unified
// Question to appear on Home for a given date window. This is a schedule
// record only — it never duplicates the Question model itself.
// ---------------------------------------------------------------------------

export interface HomeQuestionOfDay {
  id: UUID;
  questionId: UUID;
  startsAt: ISODateString;
  endsAt: ISODateString;
  isActive: boolean;
  sortOrder: number;
}

/**
 * One answer per student per HomeQuestionOfDay window — enforced by the
 * (userId, questionOfDayId) pair rather than a synthetic date key, since
 * each HomeQuestionOfDay row already IS a day window by construction.
 */
export interface QuestionOfDayAttempt {
  id: UUID;
  userId: UUID;
  questionOfDayId: UUID;
  questionId: UUID;
  selectedChoiceId: UUID;
  isCorrect: boolean;
  answeredAt: ISODateString;
}

/** Real, computed weekly learning stats for Home's Learning Summary card — never fabricated. */
export interface WeeklyLearningSummary {
  lessonsCompleted: number;
  questionsAnswered: number;
  accuracyPercent: number;
  currentStreakDays: number;
  rangeStart: ISODateString;
  rangeEnd: ISODateString;
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export type NotificationKind =
  | 'course_update'
  | 'promotion'
  | 'streak_reminder'
  | 'achievement'
  | 'certificate_ready'
  | 'quiz_reminder';

export interface AppNotification {
  id: UUID;
  userId: UUID;
  kind: NotificationKind;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: ISODateString;
  deepLink?: string; // an expo-router path
}

// ---------------------------------------------------------------------------
// Gamification
// ---------------------------------------------------------------------------

/**
 * @deprecated superseded by StreakRepository.getStreakSummary, which computes
 * this from real activity records (LessonProgress/QuizAttempt/TestAttempt/
 * QuestionOfDayAttempt). This field is still seeded for narrative consistency
 * but must not be read directly by any screen — see src/utils/streak.ts.
 */
export interface StreakSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  lastActiveDate?: ISODateString;
}

export type AchievementKind =
  | 'streak_milestone'
  | 'course_completion'
  | 'quiz_mastery'
  | 'weekly_goal'
  | 'first_course'
  | 'note_taker';

export interface Achievement {
  id: UUID;
  kind: AchievementKind;
  title: string;
  description: string;
  icon: string;
}

export interface UserAchievement {
  id: UUID;
  userId: UUID;
  achievementId: UUID;
  earnedAt: ISODateString;
}

// ---------------------------------------------------------------------------
// Offline downloads — Phase A foundation.
//
// This is metadata-and-lifecycle only: nothing in the app yet moves real
// bytes to disk. `targetId` deliberately points at the actual downloadable
// artifact (a VideoSource or a Resource), never at the Lesson that merely
// references it — a Lesson can share the same VideoSource/Resource with a
// derived Topic (see the Module/Chapter reconciliation note above `Module`),
// and there is exactly one physical file for both to share.
//
// Ownership split (kept deliberate — see DownloadRepository doc): the device
// is the authority for "do I physically have this file" (this table); the
// backend/Purchase ledger remains the sole authority for "am I entitled to
// it." This repository never grants access — it only tracks local copies of
// content the student already owns.
// ---------------------------------------------------------------------------

export type DownloadTargetType = 'lesson_video' | 'resource';
export type DownloadStatus = 'queued' | 'downloading' | 'paused' | 'completed' | 'failed' | 'cancelled';

export interface DownloadRecord {
  id: UUID;
  userId: UUID;
  /** Denormalized for grouping/storage breakdown by course — not itself the ownership key. */
  courseId: UUID;
  targetType: DownloadTargetType;
  /** VideoSource.id when targetType === 'lesson_video'; Resource.id when 'resource'. */
  targetId: UUID;
  status: DownloadStatus;
  /** Recorded at queue time from the catalog's known size. Phase C fetches/refines this for real. */
  totalBytes: number;
  bytesDownloaded: number;
  /** Set only by `markCompleted`. This phase never calls it with a real file — always undefined until Phase C exists. */
  localUri?: string;
  failureReason?: string;
  queuedAt: ISODateString;
  updatedAt: ISODateString;
  completedAt?: ISODateString;
}

/** Computed, never stored — see DownloadRepository.getStorageUsage. */
export interface DownloadStorageUsage {
  userId: UUID;
  usedBytes: number;
  completedCount: number;
  byCourse: Record<UUID, number>;
}
