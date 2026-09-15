import type {
  Bookmark,
  Certificate,
  Course,
  Enrollment,
  Instructor,
  Lesson,
  LessonProgress,
  Module,
  Note,
  Purchase,
  QuestionOfDayAttempt,
  QuizAttempt,
  TestAttempt,
} from '@/types/entities';
import { nextId } from './builder';
import { categories, subcategories } from './taxonomy';
import { instructors as instructorSeed } from './instructors';
import { students } from './students';
import { featured, featuredCourseIds } from './courses.featured';
import { generated } from './courses.generated';
import * as medicalCourses from './courses.medical';
import { reviews, reviewerNames } from './reviews';
import { homePromotions, discounts } from './promotions';
import { courseBundles } from './bundles';
import { achievements, userAchievements } from './achievements';
import { notifications } from './notifications';
import { subjects, chapters, topics } from './subjects';
import { medicalQuestions, medicalChoices } from './questions.medical';
import { examCategories } from './examCategories';
import { tests } from './tests';
import { homeQuestionsOfDay } from './questionsOfDay';

export { categories, subcategories, students, featuredCourseIds, reviews, reviewerNames, homePromotions, discounts, achievements, userAchievements, notifications, subjects, chapters, topics, examCategories, tests, courseBundles, homeQuestionsOfDay };
export const medicalCourseIds = medicalCourses.medicalCourseIds;

const merged = {
  courses: [...featured.courses, ...generated.courses, ...medicalCourses.courses],
  modules: [...featured.modules, ...generated.modules, ...medicalCourses.modules],
  lessons: [...featured.lessons, ...generated.lessons, ...medicalCourses.lessons],
  resources: [...featured.resources, ...generated.resources, ...medicalCourses.resources],
  quizzes: [...featured.quizzes, ...generated.quizzes, ...medicalCourses.quizzes],
  questions: [...featured.questions, ...generated.questions, ...medicalCourses.questions, ...medicalQuestions],
  choices: [...featured.choices, ...generated.choices, ...medicalCourses.choices, ...medicalChoices],
  videoSources: [...featured.videoSources, ...generated.videoSources, ...medicalCourses.videoSources],
};

export const courses: Course[] = merged.courses;
export const modules: Module[] = merged.modules;
export const lessons: Lesson[] = merged.lessons;
export const resources = merged.resources;
export const quizzes = merged.quizzes;
export const questions = merged.questions;
export const choices = merged.choices;
export const videoSources = merged.videoSources;

// Derive instructor.courseIds from the courses that reference them, so the
// relationship only has to be declared once (on Course.instructorId).
export const instructors: Instructor[] = instructorSeed.map((instr) => ({
  ...instr,
  courseIds: courses.filter((c) => c.instructorId === instr.id).map((c) => c.id),
}));

function orderedLessonsForCourse(courseId: string): Lesson[] {
  const courseModules = modules.filter((m) => m.courseId === courseId).sort((a, b) => a.order - b.order);
  const result: Lesson[] = [];
  courseModules.forEach((m) => {
    const moduleLessons = lessons.filter((l) => l.moduleId === m.id).sort((a, b) => a.order - b.order);
    result.push(...moduleLessons);
  });
  return result;
}

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

// ---------------------------------------------------------------------------
// Demo student relational data: Mohamed Hassan (primary demo user)
// ---------------------------------------------------------------------------

const MOHAMED = 'student_mohamed_hassan';
const AYAAN = 'student_ayaan_cabdi';

const webDevLessons = orderedLessonsForCourse(featuredCourseIds.webDev);
const businessLessons = orderedLessonsForCourse(featuredCourseIds.business);
const englishLessons = orderedLessonsForCourse(featuredCourseIds.english);
const financeCourse = courses.find((c) => c.title === 'Personal Finance for Beginners')!;
const financeLessons = orderedLessonsForCourse(financeCourse.id);
const anatomyMasteryLessons = orderedLessonsForCourse(medicalCourseIds.anatomyMastery);

// Purchase records backing the enrollments below (Phase 3C-2 seed
// consistency fix): every 'mock_purchase' enrollment has a matching Purchase
// row with a real price snapshot, and financeCourse is genuinely free
// (see courses.generated.ts) so its free enrollment is honest.
const webDevPurchaseId = nextId('purchase');
const businessPurchaseId = nextId('purchase');
const anatomyPurchaseId = nextId('purchase');
const neetPgMockPurchaseId = nextId('purchase');
const neetPgMockTest = tests.find((t) => t.id === 'test_neet_pg_mock_1')!;

export const enrollments: Enrollment[] = [
  { id: nextId('enroll'), userId: MOHAMED, courseId: featuredCourseIds.webDev, purchaseId: webDevPurchaseId, status: 'active', enrolledAt: daysAgoISO(35), source: 'mock_purchase' },
  { id: nextId('enroll'), userId: MOHAMED, courseId: featuredCourseIds.business, purchaseId: businessPurchaseId, status: 'active', enrolledAt: daysAgoISO(60), source: 'mock_purchase' },
  { id: nextId('enroll'), userId: MOHAMED, courseId: financeCourse.id, status: 'active', enrolledAt: daysAgoISO(6), source: 'mock_free_enroll' },
  { id: nextId('enroll'), userId: MOHAMED, courseId: medicalCourseIds.anatomyMastery, purchaseId: anatomyPurchaseId, status: 'active', enrolledAt: daysAgoISO(4), source: 'mock_purchase' },
  { id: nextId('enroll'), userId: AYAAN, courseId: featuredCourseIds.english, status: 'active', enrolledAt: daysAgoISO(10), source: 'mock_free_enroll' },
];

const webDevCourse = courses.find((c) => c.id === featuredCourseIds.webDev)!;
const businessCourse = courses.find((c) => c.id === featuredCourseIds.business)!;
const anatomyCourse = courses.find((c) => c.id === medicalCourseIds.anatomyMastery)!;

export const purchases: Purchase[] = [
  { id: webDevPurchaseId, studentId: MOHAMED, itemType: 'course', itemId: featuredCourseIds.webDev, priceAtPurchase: webDevCourse.pricing.price, purchasedAt: daysAgoISO(35), status: 'active', source: 'mock_purchase' },
  { id: businessPurchaseId, studentId: MOHAMED, itemType: 'course', itemId: featuredCourseIds.business, priceAtPurchase: businessCourse.pricing.price, purchasedAt: daysAgoISO(60), status: 'active', source: 'mock_purchase' },
  { id: anatomyPurchaseId, studentId: MOHAMED, itemType: 'course', itemId: medicalCourseIds.anatomyMastery, priceAtPurchase: anatomyCourse.pricing.price, purchasedAt: daysAgoISO(4), status: 'active', source: 'mock_purchase' },
  // Phase 3 Tests/Quiz audit fix: the demo TestAttempt below (testAttempts)
  // requires a matching Purchase — a student cannot have a legitimate result
  // for a paid test they never bought. Purchased before the attempt below,
  // so the seed represents a real Purchase -> access -> attempt -> result
  // lifecycle rather than an orphaned score.
  { id: neetPgMockPurchaseId, studentId: MOHAMED, itemType: 'test', itemId: neetPgMockTest.id, priceAtPurchase: neetPgMockTest.pricing.price, purchasedAt: daysAgoISO(3), status: 'active', source: 'mock_purchase' },
];

function markCompleted(userId: string, lesson: Lesson, daysAgo: number): LessonProgress {
  return {
    id: nextId('progress'),
    userId,
    lessonId: lesson.id,
    courseId: lesson.courseId,
    completed: true,
    lastPositionSeconds: lesson.durationSeconds,
    completedAt: daysAgoISO(daysAgo),
    updatedAt: daysAgoISO(daysAgo),
  };
}

function markInProgress(userId: string, lesson: Lesson, positionSeconds: number): LessonProgress {
  return {
    id: nextId('progress'),
    userId,
    lessonId: lesson.id,
    courseId: lesson.courseId,
    completed: false,
    lastPositionSeconds: positionSeconds,
    updatedAt: daysAgoISO(0),
  };
}

export const lessonProgress: LessonProgress[] = [
  // Web dev: first 2 lessons done, 3rd in progress (this drives "Continue Learning" on Home)
  markCompleted(MOHAMED, webDevLessons[0], 30),
  markCompleted(MOHAMED, webDevLessons[1], 20),
  markInProgress(MOHAMED, webDevLessons[2], 240),

  // Business: fully completed, to seed a certificate
  ...businessLessons.map((l, i) => markCompleted(MOHAMED, l, 60 - i * 3)),

  // Personal finance: just started
  markInProgress(MOHAMED, financeLessons[0], 90),

  // Anatomy Mastery: first lesson done, second in progress
  markCompleted(MOHAMED, anatomyMasteryLessons[0], 3),
  markInProgress(MOHAMED, anatomyMasteryLessons[1], 180),

  // Ayaan: first English lesson completed
  markCompleted(AYAAN, englishLessons[0], 9),
];

export const quizAttempts: QuizAttempt[] = (() => {
  const attempts: QuizAttempt[] = [];
  const htmlQuizLesson = webDevLessons.find((l) => l.quizId);
  if (htmlQuizLesson?.quizId) {
    const quiz = quizzes.find((q) => q.id === htmlQuizLesson.quizId)!;
    const qIds = quiz.questionIds;
    const answered: Record<string, string> = {};
    qIds.forEach((qid) => {
      const q = questions.find((x) => x.id === qid)!;
      const correct = choices.find((c) => c.questionId === q.id && c.isCorrect)!;
      answered[qid] = correct.id;
    });
    attempts.push({
      id: nextId('attempt'),
      userId: MOHAMED,
      quizId: quiz.id,
      answeredChoiceIdByQuestionId: answered,
      scorePercent: 100,
      correctCount: qIds.length,
      totalCount: qIds.length,
      startedAt: daysAgoISO(6),
      completedAt: daysAgoISO(6),
    });
  }
  return attempts;
})();

export const testAttempts: TestAttempt[] = (() => {
  const demoTest = tests.find((t) => t.id === 'test_neet_pg_mock_1');
  if (!demoTest) return [];
  const answered: Record<string, string> = {};
  let correctCount = 0;
  demoTest.questionIds.forEach((qid, index) => {
    const question = questions.find((q) => q.id === qid);
    if (!question) return;
    const questionChoices = choices.filter((c) => c.questionId === qid);
    const correct = questionChoices.find((c) => c.isCorrect);
    const wrong = questionChoices.find((c) => !c.isCorrect);
    // Answer most questions correctly, but a couple incorrectly for a realistic score.
    const shouldAnswerCorrectly = index % 3 !== 0;
    const chosen = shouldAnswerCorrectly ? correct : wrong ?? correct;
    if (chosen) {
      answered[qid] = chosen.id;
      if (chosen.isCorrect) correctCount += 1;
    }
  });
  const totalCount = demoTest.questionIds.length;
  return [
    {
      id: nextId('testattempt'),
      userId: MOHAMED,
      testId: demoTest.id,
      examCategoryId: demoTest.examCategoryId,
      answeredChoiceIdByQuestionId: answered,
      scorePercent: totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 100),
      correctCount,
      totalCount,
      startedAt: daysAgoISO(2),
      completedAt: daysAgoISO(2),
      durationSeconds: Math.round(demoTest.durationSeconds * 0.8),
      status: 'reviewed',
      createdAt: daysAgoISO(2),
      updatedAt: daysAgoISO(2),
    },
  ];
})();

// One QuestionOfDayAttempt per homeQuestionsOfDay window (today back through
// 6 days ago) for Mohamed — this is what makes his 7-day streak a genuinely
// computed result (see services/mock/homeInsights.ts) rather than a
// hardcoded number. One wrong answer keeps the score realistic, mirroring
// the mixed-score pattern already used for testAttempts above.
export const questionOfDayAttempts: QuestionOfDayAttempt[] = homeQuestionsOfDay.map((qotd, index) => {
  const question = questions.find((q) => q.id === qotd.questionId)!;
  const questionChoices = choices.filter((c) => c.questionId === question.id);
  const correct = questionChoices.find((c) => c.isCorrect)!;
  const wrong = questionChoices.find((c) => !c.isCorrect);
  const answeredCorrectly = index !== 3;
  const selected = answeredCorrectly ? correct : (wrong ?? correct);
  return {
    id: nextId('qotdattempt'),
    userId: MOHAMED,
    questionOfDayId: qotd.id,
    questionId: question.id,
    selectedChoiceId: selected.id,
    isCorrect: selected.isCorrect,
    answeredAt: qotd.startsAt,
  };
});

export const notes: Note[] = [
  {
    id: nextId('note'),
    userId: MOHAMED,
    courseId: featuredCourseIds.webDev,
    moduleId: webDevLessons[1].moduleId,
    lessonId: webDevLessons[1].id,
    timestampSeconds: 145,
    body: 'Remember: <h1> is for the single most important heading, not just "biggest text".',
    createdAt: daysAgoISO(20),
    updatedAt: daysAgoISO(20),
  },
  {
    id: nextId('note'),
    userId: MOHAMED,
    courseId: featuredCourseIds.webDev,
    moduleId: webDevLessons[2].moduleId,
    lessonId: webDevLessons[2].id,
    timestampSeconds: 60,
    body: 'CSS box model: margin outside border, padding inside border.',
    createdAt: daysAgoISO(18),
    updatedAt: daysAgoISO(18),
  },
  {
    id: nextId('note'),
    userId: MOHAMED,
    courseId: featuredCourseIds.business,
    moduleId: businessLessons[0].moduleId,
    lessonId: businessLessons[0].id,
    timestampSeconds: 30,
    body: 'Talk to 10 potential customers before spending any savings.',
    createdAt: daysAgoISO(59),
    updatedAt: daysAgoISO(59),
  },
];

export const bookmarks: Bookmark[] = [
  { id: nextId('bookmark'), userId: MOHAMED, targetType: 'course', targetId: featuredCourseIds.english, courseId: featuredCourseIds.english, createdAt: daysAgoISO(4) },
  { id: nextId('bookmark'), userId: MOHAMED, targetType: 'lesson', targetId: webDevLessons[3]?.id ?? webDevLessons[0].id, courseId: featuredCourseIds.webDev, createdAt: daysAgoISO(15) },
];

export const certificates: Certificate[] = [
  {
    id: nextId('cert'),
    userId: MOHAMED,
    courseId: featuredCourseIds.business,
    instructorId: 'instr_hodan_ismail',
    certificateNumber: `LRN-${new Date().getFullYear()}-000482`,
    issuedAt: daysAgoISO(3),
    verificationUrl: `https://learnora.mock/verify/LRN-${new Date().getFullYear()}-000482`,
  },
];
