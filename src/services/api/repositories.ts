import type {
  Achievement,
  AppNotification,
  Bookmark,
  BundlePurchase,
  Category,
  Certificate,
  Chapter,
  Course,
  CourseBundle,
  CourseProgressSummary,
  CustomModule,
  Discount,
  DualPrice,
  Enrollment,
  ExamCategory,
  HomePromotion,
  Instructor,
  Lesson,
  LessonProgress,
  Module,
  Note,
  Purchase,
  PurchasableItemType,
  Question,
  Quiz,
  QuizAttempt,
  Recommendation,
  Resource,
  Review,
  Student,
  Subject,
  Subcategory,
  Test,
  TestAttempt,
  Topic,
  UUID,
  UserAchievement,
} from '@/types/entities';

/**
 * Every repository below is an interface only. `services/mock/*` provides the
 * Phase 1 implementation backed by in-memory arrays + AsyncStorage. A future
 * `services/api/supabase*Repository.ts` implements the exact same interface
 * against Postgres/RLS, so screens and stores never change when the real
 * backend arrives — only the composition root (`services/index.ts`) does.
 */

export interface CourseFilters {
  categoryId?: UUID;
  subcategoryId?: UUID;
  level?: Course['level'];
  language?: Course['language'];
  minRating?: number;
  maxPrice?: number;
  sort?: 'popular' | 'newest' | 'rating' | 'price_low' | 'price_high';
  query?: string;
}

export interface CourseRepository {
  listCourses(filters?: CourseFilters): Promise<Course[]>;
  getCourse(id: UUID): Promise<Course | undefined>;
  listModules(courseId: UUID): Promise<Module[]>;
  listLessons(moduleId: UUID): Promise<Lesson[]>;
  getLesson(id: UUID): Promise<Lesson | undefined>;
  listResources(lessonId: UUID): Promise<Resource[]>;
  listReviews(courseId: UUID): Promise<Review[]>;
  listRelatedCourses(courseId: UUID): Promise<Course[]>;
  
  // Phase 3: Medical education links
  listCoursesForSubject(subjectId: UUID): Promise<Course[]>;
  listCoursesForExam(examCategoryId: UUID): Promise<Course[]>;
}

export interface SubjectRepository {
  listSubjects(categoryId?: UUID): Promise<Subject[]>;
  getSubject(id: UUID): Promise<Subject | undefined>;
  /** Course -> Subject traversal (the reverse of `Subject.courseId`). */
  listSubjectsForCourse(courseId: UUID): Promise<Subject[]>;
  listChapters(subjectId: UUID): Promise<Chapter[]>;
  getChapter(id: UUID): Promise<Chapter | undefined>;
  listTopics(chapterId: UUID): Promise<Topic[]>;
  getTopic(id: UUID): Promise<Topic | undefined>;
}

export interface QuestionFilters {
  subjectIds?: UUID[];
  chapterIds?: UUID[];
  topicIds?: UUID[];
  courseIds?: UUID[];
  examCategoryIds?: UUID[];
  difficulty?: 'easy' | 'medium' | 'hard';
  tags?: string[];
  isBookmarked?: boolean;
  limit?: number;
  offset?: number;
}

export interface QuestionRepository {
  listQuestions(filters?: QuestionFilters): Promise<Question[]>;
  getQuestion(id: UUID): Promise<Question | undefined>;
  listQuestionsForQuiz(quizId: UUID): Promise<Question[]>;
  listQuestionsForTest(testId: UUID): Promise<Question[]>;
  listQuestionsForTopic(topicId: UUID): Promise<Question[]>;
  listQuestionsForExam(examCategoryId: UUID): Promise<Question[]>;
}

export interface ExamCategoryRepository {
  listExamCategories(): Promise<ExamCategory[]>;
  getExamCategory(id: UUID): Promise<ExamCategory | undefined>;
}

export interface TestRepository {
  listTests(filters?: {
    examCategoryId?: UUID;
    type?: Test['type'];
    status?: Test['status'];
  }): Promise<Test[]>;
  getTest(id: UUID): Promise<Test | undefined>;
  listUpcomingTests(): Promise<Test[]>;
  listLiveTests(): Promise<Test[]>;
  submitTestAttempt(attempt: TestAttempt): Promise<TestAttempt>;
  listAttempts(userId: UUID, testId?: UUID): Promise<TestAttempt[]>;
  getAttempt(id: UUID): Promise<TestAttempt | undefined>;
}

export interface CustomModuleRepository {
  listCustomModules(userId: UUID): Promise<CustomModule[]>;
  getCustomModule(id: UUID): Promise<CustomModule | undefined>;
  createCustomModule(module: CustomModule): Promise<CustomModule>;
  deleteCustomModule(id: UUID): Promise<void>;
  submitCustomModuleAttempt(userId: UUID, customModuleId: UUID, attempt: TestAttempt): Promise<TestAttempt>;
}

/**
 * The item-agnostic purchase ledger (Phase 3C-2). This is the ONLY access
 * boundary for Subject/Quiz/Test ownership; Course ownership is read via
 * EnrollmentRepository.isEnrolled (a course purchase also creates the
 * matching Enrollment row — see mock/enrollmentRepository.purchaseCourse).
 */
export interface PurchaseRepository {
  listPurchases(studentId: UUID): Promise<Purchase[]>;
  hasPurchased(studentId: UUID, itemType: PurchasableItemType, itemId: UUID): Promise<boolean>;
  getPurchase(studentId: UUID, itemType: PurchasableItemType, itemId: UUID): Promise<Purchase | undefined>;
  /** Mock-only purchase creation — stands in for a future Apple/Google IAP receipt. */
  purchase(studentId: UUID, itemType: PurchasableItemType, itemId: UUID, priceAtPurchase: DualPrice): Promise<Purchase>;
}

/**
 * Multi-course bundle discounts (Phase 3C-2). A bundle grants access by
 * purchasing each included course through EnrollmentRepository.purchaseCourse
 * — this repository owns bundle discovery + the one BundlePurchase ledger
 * row, not a parallel access system.
 */
export interface BundleRepository {
  listBundles(): Promise<CourseBundle[]>;
  getBundle(id: UUID): Promise<CourseBundle | undefined>;
  purchaseBundle(studentId: UUID, bundleId: UUID, courseIds: UUID[]): Promise<BundlePurchase>;
  listBundlePurchases(studentId: UUID): Promise<BundlePurchase[]>;
}

export interface TaxonomyRepository {
  listCategories(): Promise<Category[]>;
  listSubcategories(categoryId: UUID): Promise<Subcategory[]>;
}

export interface InstructorRepository {
  listInstructors(): Promise<Instructor[]>;
  getInstructor(id: UUID): Promise<Instructor | undefined>;
  listCoursesByInstructor(instructorId: UUID): Promise<Course[]>;
}

export interface QuizRepository {
  getQuiz(id: UUID): Promise<Quiz | undefined>;
  listQuestions(quizId: UUID): Promise<Question[]>;  // Now returns unified Question model
  submitAttempt(attempt: QuizAttempt): Promise<QuizAttempt>;
  listAttempts(userId: UUID, quizId: UUID): Promise<QuizAttempt[]>;
}

export interface ProgressRepository {
  getLessonProgress(userId: UUID, lessonId: UUID): Promise<LessonProgress | undefined>;
  upsertLessonProgress(progress: LessonProgress): Promise<LessonProgress>;
  getCourseProgressSummary(userId: UUID, courseId: UUID): Promise<CourseProgressSummary>;
  listInProgressCourses(userId: UUID): Promise<CourseProgressSummary[]>;
  
  // Phase 3: Topic progress tracking
  getTopicProgress(userId: UUID, topicId: UUID): Promise<LessonProgress | undefined>;
  upsertTopicProgress(progress: LessonProgress): Promise<LessonProgress>;
  getSubjectProgressSummary(userId: UUID, subjectId: UUID): Promise<CourseProgressSummary>;
}

export interface EnrollmentRepository {
  listEnrollments(userId: UUID): Promise<Enrollment[]>;
  isEnrolled(userId: UUID, courseId: UUID): Promise<boolean>;
  /** Only valid for a free course — guarded internally. */
  enroll(userId: UUID, courseId: UUID): Promise<Enrollment>;
  /** Creates the Purchase ledger row and the matching Enrollment row for a paid course. */
  purchaseCourse(userId: UUID, courseId: UUID): Promise<Enrollment>;
}

export interface NoteRepository {
  listNotes(userId: UUID, courseId?: UUID): Promise<Note[]>;
  addNote(note: Note): Promise<Note>;
  deleteNote(id: UUID): Promise<void>;
}

export interface BookmarkRepository {
  listBookmarks(userId: UUID): Promise<Bookmark[]>;
  toggleBookmark(bookmark: Bookmark): Promise<{ bookmarked: boolean }>;
}

export interface CertificateRepository {
  listCertificates(userId: UUID): Promise<Certificate[]>;
  issueCertificate(userId: UUID, courseId: UUID): Promise<Certificate>;
}

export interface PromotionRepository {
  listHomePromotions(): Promise<HomePromotion[]>;
  listActiveDiscounts(): Promise<Discount[]>;
  getDiscountForCourse(courseId: UUID): Promise<Discount | undefined>;
}

export interface RecommendationEngine {
  recommendForUser(userId: UUID): Promise<Recommendation[]>;
}

export interface NotificationRepository {
  listNotifications(userId: UUID): Promise<AppNotification[]>;
  markRead(id: UUID): Promise<void>;
}

export interface AchievementRepository {
  listAchievements(): Promise<Achievement[]>;
  listUserAchievements(userId: UUID): Promise<UserAchievement[]>;
}

export interface AuthRepository {
  /** Mock credential check only. Never a real auth service. */
  signIn(email: string, password: string): Promise<Student>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<Student | undefined>;
}
