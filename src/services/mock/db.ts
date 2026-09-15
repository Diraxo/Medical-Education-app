import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AppNotification,
  Bookmark,
  BundlePurchase,
  Certificate,
  CustomModule,
  DownloadRecord,
  Enrollment,
  LessonProgress,
  Note,
  Purchase,
  QBankAttempt,
  QuestionOfDayAttempt,
  QuizAttempt,
  Student,
  TestAttempt,
} from '@/types/entities';
import * as seed from '@/data/seed';

/**
 * Reference/catalog data (courses, modules, lessons, instructors, quizzes,
 * promotions, categories...) is authored server-side in the real product,
 * so the mock layer treats it as read-only and simply re-exports the seed.
 * Only per-user, mutable state is persisted to AsyncStorage.
 */
export const catalog = {
  categories: seed.categories,
  subcategories: seed.subcategories,
  instructors: seed.instructors,
  courses: seed.courses,
  modules: seed.modules,
  lessons: seed.lessons,
  resources: seed.resources,
  quizzes: seed.quizzes,
  questions: seed.questions,
  choices: seed.choices,
  videoSources: seed.videoSources,
  reviews: seed.reviews,
  reviewerNames: seed.reviewerNames,
  homePromotions: seed.homePromotions,
  discounts: seed.discounts,
  achievements: seed.achievements,
  homeQuestionsOfDay: seed.homeQuestionsOfDay,

  // Phase 3: Medical education
  subjects: seed.subjects,
  chapters: seed.chapters,
  topics: seed.topics,
  examCategories: seed.examCategories,
  tests: seed.tests,
  courseBundles: seed.courseBundles,
};

interface MutableState {
  students: Student[];
  enrollments: Enrollment[];
  lessonProgress: LessonProgress[];
  quizAttempts: QuizAttempt[];
  notes: Note[];
  bookmarks: Bookmark[];
  certificates: Certificate[];
  notifications: AppNotification[];
  userAchievements: typeof seed.userAchievements;
  
  // Phase 3: Medical education mutable state
  testAttempts: TestAttempt[];
  customModules: CustomModule[];
  purchases: Purchase[];
  bundlePurchases: BundlePurchase[];
  questionOfDayAttempts: QuestionOfDayAttempt[];
  qbankAttempts: QBankAttempt[];

  // Phase A: Offline downloads foundation (metadata only — see DownloadRepository doc)
  downloads: DownloadRecord[];
}

const STORAGE_KEY = 'learnora:mock-db:v1';

function seedMutableState(): MutableState {
  return {
    students: seed.students.map((s) => ({ ...s })),
    enrollments: [...seed.enrollments],
    lessonProgress: [...seed.lessonProgress],
    quizAttempts: [...seed.quizAttempts],
    notes: [...seed.notes],
    bookmarks: [...seed.bookmarks],
    certificates: [...seed.certificates],
    notifications: [...seed.notifications],
    userAchievements: [...seed.userAchievements],

    // Phase 3: Medical education mutable state
    testAttempts: [...seed.testAttempts],
    customModules: [],
    purchases: [...seed.purchases],
    bundlePurchases: [],
    questionOfDayAttempts: [...seed.questionOfDayAttempts],
    qbankAttempts: [],

    downloads: [],
  };
}

/**
 * Simulates a small, realistic network delay so loading states in the UI
 * are exercised even against local mock data.
 */
export function withLatency<T>(value: T, ms = 220): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

class MockDatabase {
  private state: MutableState = seedMutableState();
  private hydrated = false;
  private hydrating: Promise<void> | null = null;

  async ready(): Promise<void> {
    if (this.hydrated) return;
    if (!this.hydrating) {
      this.hydrating = (async () => {
        try {
          const raw = await AsyncStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<MutableState>;
            this.state = { ...seedMutableState(), ...parsed };
          }
        } catch {
          // Corrupt or unavailable storage — fall back to fresh seed data.
          this.state = seedMutableState();
        } finally {
          this.hydrated = true;
        }
      })();
    }
    return this.hydrating;
  }

  get<K extends keyof MutableState>(key: K): MutableState[K] {
    return this.state[key];
  }

  async mutate<K extends keyof MutableState>(key: K, updater: (current: MutableState[K]) => MutableState[K]) {
    await this.ready();
    this.state = { ...this.state, [key]: updater(this.state[key]) };
    await this.persist();
  }

  private async persist() {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Best-effort persistence; in-memory state is still correct for this session.
    }
  }

  async resetToSeed() {
    this.state = seedMutableState();
    await AsyncStorage.removeItem(STORAGE_KEY);
  }
}

export const mockDb = new MockDatabase();
