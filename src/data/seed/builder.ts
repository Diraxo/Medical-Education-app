import type {
  AnswerChoice,
  Course,
  CourseLanguage,
  CourseLevel,
  DualPrice,
  Lesson,
  LessonKind,
  Module,
  Question,
  Quiz,
  Resource,
  ResourceKind,
  UUID,
} from '@/types/entities';
import type { VideoSource } from '@/types/video';

/**
 * A tiny deterministic id generator so seed data stays stable across app
 * restarts (important because progress/enrollments/notes reference these
 * ids and are persisted to AsyncStorage independently of the seed module).
 */
let counter = 0;
export function nextId(prefix: string): UUID {
  counter += 1;
  return `${prefix}_${counter.toString(36)}`;
}

export interface LessonBlueprint {
  title: string;
  kind?: LessonKind;
  durationSeconds?: number;
  isPreview?: boolean;
  resource?: { title: string; kind: ResourceKind; fileSizeBytes?: number };
  quiz?: { title: string; questions: QuestionBlueprint[] };
}

export interface QuestionBlueprint {
  prompt: string;
  explanation: string;
  choices: { text: string; isCorrect: boolean }[];
}

export interface ModuleBlueprint {
  title: string;
  lessons: LessonBlueprint[];
}

export interface CourseBlueprint {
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
  language?: CourseLanguage;
  /** Independently authored ETB and USD prices — never derived from one another. */
  price: DualPrice;
  tags?: string[];
  ratingSeed?: number; // deterministic rating so the UI has variety
  studentCountSeed?: number;
  modules: ModuleBlueprint[];
  createdDaysAgo?: number;
  /**
   * Phase 3: links this course into the medical Exam hierarchy. The
   * Course<->Subject relationship is NOT set here — it is authored on the
   * Subject side via `Subject.courseId` (see entities.ts), so it stays a
   * single authoritative relationship instead of two that can drift.
   */
  examCategoryIds?: UUID[];
}

export interface BuiltCollections {
  courses: Course[];
  modules: Module[];
  lessons: Lesson[];
  resources: Resource[];
  quizzes: Quiz[];
  questions: Question[];
  choices: AnswerChoice[];
  videoSources: VideoSource[];
}

const SAMPLE_REMOTE_VIDEO =
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/**
 * Builds one course plus every descendant row (modules, lessons, resources,
 * quizzes, questions, choices, video sources) from a compact blueprint. This
 * keeps the ownership chain (Course -> Module -> Lesson -> Resource/Quiz ->
 * Question -> AnswerChoice) correct by construction instead of by hand-typed
 * ids, which is where relational mock data usually rots.
 */
export function buildCourse(bp: CourseBlueprint): BuiltCollections {
  const courseId = nextId('course');
  const modules: Module[] = [];
  const lessons: Lesson[] = [];
  const resources: Resource[] = [];
  const quizzes: Quiz[] = [];
  const questions: Question[] = [];
  const choices: AnswerChoice[] = [];
  const videoSources: VideoSource[] = [];

  let totalDurationMinutes = 0;
  let lessonCount = 0;

  bp.modules.forEach((moduleBp, moduleIndex) => {
    const moduleId = nextId('mod');
    const lessonIds: UUID[] = [];

    moduleBp.lessons.forEach((lessonBp, lessonIndex) => {
      const lessonId = nextId('lesson');
      const kind = lessonBp.kind ?? 'video';
      const durationSeconds = lessonBp.durationSeconds ?? 360;
      let videoSourceId: UUID | undefined;

      if (kind === 'video') {
        const videoSource: VideoSource = {
          id: nextId('video'),
          provider: 'mock_remote',
          providerRef: SAMPLE_REMOTE_VIDEO,
          durationSeconds,
          captionsAvailable: false,
        };
        videoSources.push(videoSource);
        videoSourceId = videoSource.id;
      }

      const resourceIds: UUID[] = [];
      if (lessonBp.resource) {
        const resource: Resource = {
          id: nextId('resource'),
          lessonId,
          title: lessonBp.resource.title,
          kind: lessonBp.resource.kind,
          fileSizeBytes: lessonBp.resource.fileSizeBytes ?? 850_000,
          uri: `mock://resources/${lessonId}.${lessonBp.resource.kind}`,
        };
        resources.push(resource);
        resourceIds.push(resource.id);
      }

      let quizId: UUID | undefined;
      if (lessonBp.quiz) {
        const quiz = buildQuiz({
          scope: 'lesson',
          kind: 'lesson_check',
          courseId,
          moduleId,
          lessonId,
          title: lessonBp.quiz.title,
          questionBlueprints: lessonBp.quiz.questions,
          questions,
          choices,
        });
        quizzes.push(quiz);
        quizId = quiz.id;
      }

      lessons.push({
        id: lessonId,
        moduleId,
        courseId,
        title: lessonBp.title,
        order: lessonIndex,
        kind,
        durationSeconds,
        videoSourceId,
        resourceIds,
        quizId,
        isPreview: lessonBp.isPreview ?? (moduleIndex === 0 && lessonIndex === 0),
      });

      lessonIds.push(lessonId);
      totalDurationMinutes += Math.round(durationSeconds / 60);
      lessonCount += 1;
    });

    modules.push({ id: moduleId, courseId, title: moduleBp.title, order: moduleIndex, lessonIds });
  });

  const course: Course = {
    id: courseId,
    instructorId: bp.instructorId,
    categoryId: bp.categoryId,
    subcategoryId: bp.subcategoryId,
    title: bp.title,
    subtitle: bp.subtitle,
    description: bp.description,
    learningOutcomes: bp.learningOutcomes,
    requirements: bp.requirements,
    thumbnailUrl: bp.thumbnailUrl,
    level: bp.level,
    language: bp.language ?? 'en',
    status: 'published',
    pricing: { price: bp.price },
    stats: {
      studentCount: bp.studentCountSeed ?? 120,
      rating: bp.ratingSeed ?? 4.6,
      ratingCount: Math.max(8, Math.round((bp.studentCountSeed ?? 120) * 0.18)),
      totalDurationMinutes,
      lessonCount,
    },
    moduleIds: modules.map((m) => m.id),
    tags: bp.tags ?? [],
    examCategoryIds: bp.examCategoryIds,
    createdAt: daysAgoISO(bp.createdDaysAgo ?? 120),
    updatedAt: daysAgoISO(Math.min(bp.createdDaysAgo ?? 120, 10)),
  };

  return { courses: [course], modules, lessons, resources, quizzes, questions, choices, videoSources };
}

function buildQuiz(args: {
  scope: Quiz['scope'];
  kind: Quiz['kind'];
  courseId: UUID;
  moduleId?: UUID;
  lessonId?: UUID;
  title: string;
  timeLimitSeconds?: number;
  questionBlueprints: QuestionBlueprint[];
  questions: Question[];
  choices: AnswerChoice[];
}): Quiz {
  const quizId = nextId('quiz');
  const questionIds: UUID[] = [];

  args.questionBlueprints.forEach((qbp, index) => {
    const questionId = nextId('q');
    const choiceIds: UUID[] = [];
    qbp.choices.forEach((c) => {
      const choiceId = nextId('choice');
      args.choices.push({ id: choiceId, questionId, text: c.text, isCorrect: c.isCorrect });
      choiceIds.push(choiceId);
    });
    args.questions.push({
      id: questionId,
      quizId,
      order: index,
      prompt: qbp.prompt,
      explanation: qbp.explanation,
      choiceIds,
    });
    questionIds.push(questionId);
  });

  return {
    id: quizId,
    scope: args.scope,
    kind: args.kind,
    courseId: args.courseId,
    moduleId: args.moduleId,
    lessonId: args.lessonId,
    title: args.title,
    questionIds,
    timeLimitSeconds: args.timeLimitSeconds,
    passingScorePercent: 70,
  };
}

export function buildPracticeTest(args: {
  courseId: UUID;
  title: string;
  timeLimitSeconds: number;
  questionBlueprints: QuestionBlueprint[];
  questions: Question[];
  choices: AnswerChoice[];
}): Quiz {
  return buildQuiz({
    scope: 'course',
    kind: 'practice_test',
    courseId: args.courseId,
    title: args.title,
    timeLimitSeconds: args.timeLimitSeconds,
    questionBlueprints: args.questionBlueprints,
    questions: args.questions,
    choices: args.choices,
  });
}

export function mergeCollections(all: BuiltCollections[]): BuiltCollections {
  return all.reduce<BuiltCollections>(
    (acc, cur) => ({
      courses: [...acc.courses, ...cur.courses],
      modules: [...acc.modules, ...cur.modules],
      lessons: [...acc.lessons, ...cur.lessons],
      resources: [...acc.resources, ...cur.resources],
      quizzes: [...acc.quizzes, ...cur.quizzes],
      questions: [...acc.questions, ...cur.questions],
      choices: [...acc.choices, ...cur.choices],
      videoSources: [...acc.videoSources, ...cur.videoSources],
    }),
    { courses: [], modules: [], lessons: [], resources: [], quizzes: [], questions: [], choices: [], videoSources: [] },
  );
}
