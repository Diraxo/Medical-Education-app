import type {
  AnswerChoice,
  Category,
  Course,
  CourseProgressSummary,
  DualPrice,
  HomePromotion,
  HomeQuestionOfDay,
  Question,
  QuestionOfDayAttempt,
  StreakSummary,
  Test,
  UUID,
  WeeklyLearningSummary,
} from '@/types/entities';
import type { CourseAccessInfo } from '@/utils/courseAccess';

export interface ContinueLearningItem {
  course: Course;
  summary: CourseProgressSummary;
}

export interface QuestionOfDayViewModel {
  questionOfDay: HomeQuestionOfDay;
  question: Question;
  choices: AnswerChoice[];
  existingAttempt?: QuestionOfDayAttempt;
}

/** Everything Home needs to render, resolved once by app/(tabs)/home.tsx and passed down as props. */
export interface HomeViewModel {
  isNewUser: boolean;
  continueLearning?: ContinueLearningItem;
  categories: Category[];
  promotions: HomePromotion[];
  /** Resolved course price for any promo that targets a course with an active discount — never invented on-screen. */
  promoPricingById: Map<UUID, { original: DualPrice; discounted: DualPrice }>;
  recommendedCourses: Course[];
  instructorNameById: Map<UUID, string>;
  accessByCourseId: Map<UUID, CourseAccessInfo>;
  upcomingTest?: Test;
  streak?: StreakSummary;
  learningSummary?: WeeklyLearningSummary;
  questionOfDay?: QuestionOfDayViewModel;
}
