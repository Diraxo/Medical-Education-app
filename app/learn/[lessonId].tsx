import React, { useEffect, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '@/components/ScreenContainer';
import { VideoPlayer } from '@/components/VideoPlayer';
import { ModuleAccordion } from '@/components/ModuleAccordion';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { Celebration, type CelebrationConfig } from '@/components/Celebration';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { isAnswerCorrect, scoreQuestionSet } from '@/utils/questionScoring';
import type { Lesson, Module, Resource, Question, AnswerChoice, Quiz, LessonProgress, QuizAttempt, Note } from '@/types/entities';

type QuizQuestion = Question & { choices: AnswerChoice[] };
import type { VideoSource } from '@/types/video';

type TabKey = 'course' | 'resources' | 'quiz' | 'notes';

export default function LearningPlayer() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<TabKey>('course');
  const [celebration, setCelebration] = useState<CelebrationConfig | null>(null);
  const [quizState, setQuizState] = useState<{
    currentQuestionIndex: number;
    answered: Record<string, string>;
    submitted: boolean;
    scorePercent: number;
    reviewing: boolean;
  } | null>(null);
  const insets = useSafeAreaInsets();
  const [notesText, setNotesText] = useState('');
  const [notes, setNotes] = useState<Note[]>([]);
  const [videoPosition, setVideoPosition] = useState(0);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const lesson = await services.course.getLesson(lessonId);
    if (!lesson) return undefined;

    const [course, modules, resources, progress, instructors, quiz, videoSource] = await Promise.all([
      services.course.getCourse(lesson.courseId),
      services.course.listModules(lesson.courseId),
      services.course.listResources(lesson.id),
      user ? services.progress.getLessonProgress(user.id, lesson.id) : Promise.resolve(undefined),
      services.instructor.listInstructors(),
      lesson.quizId ? services.quiz.getQuiz(lesson.quizId) : Promise.resolve(undefined),
      lesson.videoSourceId ? services.course.getVideoSource(lesson.videoSourceId) : Promise.resolve(undefined),
    ]);

    if (!course) return undefined;
    const modulesWithLessons: Array<Module & { lessons: Lesson[] }> = await Promise.all(
      modules.map(async (m) => ({ ...m, lessons: await services.course.listLessons(m.id) })),
    );
    const currentModuleIndex = modulesWithLessons.findIndex((m) => m.lessons.some((l) => l.id === lesson.id));
    const instructorNameById = new Map(instructors.map((i) => [i.id, i.name]));
    const completedLessonIds = new Set<string>();
    if (user) {
      const allLessons = modulesWithLessons.flatMap((m) => m.lessons);
      const results = await Promise.all(allLessons.map((l) => services.progress.getLessonProgress(user.id, l.id)));
      results.forEach((p) => {
        if (p?.completed) completedLessonIds.add(p.lessonId);
      });
    }

    const allNotes = user ? await services.note.listNotes(user.id, course.id) : [];
    const lessonNotes = allNotes.filter((n) => n.lessonId === lesson.id);

    return {
      lesson,
      course,
      modules: modulesWithLessons,
      resources,
      videoSource,
      currentModuleIndex,
      progress,
      instructorName: instructorNameById.get(course.instructorId) || 'Instructor',
      completedLessonIds,
      notes: lessonNotes,
      quiz,
    };
  }, [lessonId, user?.id]);

  useEffect(() => {
    if (data?.notes) {
      setNotes(data.notes);
    }
  }, [data?.notes]);

  const handleMarkDone = async () => {
    if (!user || !data) return;
    const progress: LessonProgress = {
      id: '',
      userId: user.id,
      lessonId: data.lesson.id,
      courseId: data.course.id,
      completed: true,
      lastPositionSeconds: Math.round(videoPosition),
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await services.progress.upsertLessonProgress(progress);

    // Re-read the just-updated course summary (rather than the
    // `completedLessonIds` snapshot from the last fetch, which doesn't yet
    // include this lesson) so certificate issuance reflects real completion.
    const summary = await services.progress.getCourseProgressSummary(user.id, data.course.id);
    const courseCompleted = summary.totalLessonCount > 0 && summary.completedLessonCount === summary.totalLessonCount;

    if (courseCompleted) {
      await services.certificate.issueCertificate(user.id, data.course.id);
      setCelebration({
        icon: 'ribbon',
        title: 'Course complete!',
        body: 'Your certificate has been issued.',
        tone: 'gold',
      });
    } else {
      setCelebration({ icon: 'checkmark-circle', title: 'Lesson complete!', tone: 'success' });
    }

    refetch();
  };

  const handleAddNote = async () => {
    if (!user || !notesText.trim() || !data) return;
    const [allModules] = await Promise.all([services.course.listModules(data.course.id)]);
    const moduleId = data.modules[data.modules.findIndex((m) => m.lessons.some((l) => l.id === data.lesson.id))]?.id || allModules[0]?.id || '';
    const note: Note = {
      id: `note_${Date.now()}`,
      userId: user.id,
      courseId: data.course.id,
      moduleId,
      lessonId: data.lesson.id,
      timestampSeconds: Math.round(videoPosition),
      body: notesText,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const createdNote = await services.note.addNote(note);
    setNotes((prev) => [...prev, createdNote]);
    setNotesText('');
  };

  const startQuiz = () => {
    if (!data?.quiz) return;
    setQuizState({
      currentQuestionIndex: 0,
      answered: {},
      submitted: false,
      scorePercent: 0,
      reviewing: false,
    });
    setTab('quiz');
  };

  const handleQuizAnswer = (questionId: string, choiceId: string) => {
    if (!quizState || quizState.submitted) return;
    setQuizState((prev) => ({ ...prev!, answered: { ...prev!.answered, [questionId]: choiceId } }));
  };

  const advanceQuizQuestion = () => {
    setQuizState((prev) => (prev ? { ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1 } : prev));
  };

  const submitQuiz = async (questions: QuizQuestion[]) => {
    if (!user || !data?.quiz || !quizState) return;
    const { correctCount, totalCount, scorePercent } = scoreQuestionSet(questions, quizState.answered);
    const attempt: QuizAttempt = {
      id: `attempt_${Date.now()}`,
      userId: user.id,
      quizId: data.quiz.id,
      answeredChoiceIdByQuestionId: quizState.answered,
      scorePercent,
      correctCount,
      totalCount,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    };
    const result = await services.quiz.submitAttempt(attempt);
    setCelebration({
      icon: result.scorePercent >= 80 ? 'trophy' : 'star',
      title: `Score: ${result.scorePercent}%`,
      body: result.scorePercent >= 80 ? 'Great job!' : 'Keep practicing!',
      tone: result.scorePercent >= 80 ? 'gold' : 'brand',
    });
    setQuizState((prev) => ({ ...prev!, submitted: true, scorePercent: result.scorePercent, reviewing: true }));
  };

  const handleNavLesson = (nextLessonId: string) => {
    if (user && data) {
      const prog: LessonProgress = {
        id: '',
        userId: user.id,
        lessonId: data.lesson.id,
        courseId: data.course.id,
        completed: data.progress?.completed ?? false,
        lastPositionSeconds: Math.round(videoPosition),
        updatedAt: new Date().toISOString(),
      };
      services.progress.upsertLessonProgress(prog);
    }
    router.push(`/learn/${nextLessonId}`);
  };

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Lesson not found'} onRetry={refetch} /></ScreenContainer>);

  const { lesson, course, modules, resources, videoSource, currentModuleIndex, progress, instructorName, completedLessonIds, quiz } = data;
  const allLessons = modules.flatMap((m) => m.lessons);
  const currentLessonIndex = allLessons.findIndex((l) => l.id === lesson.id);
  const previousLesson = currentLessonIndex > 0 ? allLessons[currentLessonIndex - 1] : undefined;
  const nextLesson = currentLessonIndex < allLessons.length - 1 ? allLessons[currentLessonIndex + 1] : undefined;

  const isLessonLocked = (l: Lesson) => !l.isPreview && !completedLessonIds.has(l.id) && currentLessonIndex === 0;
  const isLessonComplete = (l: Lesson) => completedLessonIds.has(l.id);

  if (!videoSource) {
    return (
      <ScreenContainer>
        <ErrorState message="Video source not available for this lesson" onRetry={refetch} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['left', 'right']}>
      <View>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={28} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
              {lesson.title}
            </Text>
            <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
              {instructorName}
            </Text>
          </View>
          {progress?.completed ? (
            <Ionicons name="checkmark-circle" size={20} color={theme.colors.success} />
          ) : null}
        </View>

        <VideoPlayer
          videoSource={videoSource}
          userId={user!.id}
          initialPositionSeconds={progress?.lastPositionSeconds}
          hasPrevious={!!previousLesson}
          hasNext={!!nextLesson}
          onPressPrevious={previousLesson ? () => handleNavLesson(previousLesson.id) : undefined}
          onPressNext={nextLesson ? () => handleNavLesson(nextLesson.id) : undefined}
          onProgress={(t) => setVideoPosition(t)}
          onNearComplete={handleMarkDone}
        />

        <View style={[styles.tabBar, { borderBottomColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
          {(['course', 'resources', 'quiz', 'notes'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, t === tab && { borderBottomColor: theme.colors.brand, borderBottomWidth: 3 }]}
            >
              <Ionicons
                name={t === 'course' ? 'list' : t === 'resources' ? 'document-text' : t === 'quiz' ? 'help-circle' : 'create'}
                size={16}
                color={t === tab ? theme.colors.brand : theme.colors.textSecondary}
              />
              <Text style={[theme.typography.caption, { color: t === tab ? theme.colors.brand : theme.colors.textSecondary, marginTop: 2 }]}>
                {t === 'course' ? 'Course' : t === 'resources' ? 'Resources' : t === 'quiz' ? 'Quiz' : 'Notes'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'course' ? (
          <View style={styles.sectionWrap}>
            {modules.map((mod, i) => (
              <ModuleAccordion
                key={mod.id}
                module={mod}
                lessons={mod.lessons}
                index={i}
                defaultOpen={i === currentModuleIndex}
                isLessonLocked={isLessonLocked}
                isLessonComplete={isLessonComplete}
                currentLessonId={lesson.id}
                onPressLesson={(l) => {
                  if (isLessonLocked(l)) return;
                  handleNavLesson(l.id);
                }}
              />
            ))}

            {!progress?.completed && !quiz ? (
              <TouchableOpacity onPress={handleMarkDone} style={[styles.primaryButton, { backgroundColor: theme.colors.brand }]}>
                <Ionicons name="checkmark" size={18} color={theme.colors.brandOn} />
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn, marginLeft: 8 }]}>Mark as complete</Text>
              </TouchableOpacity>
            ) : null}

            {quiz && !quizState && (
              <TouchableOpacity onPress={startQuiz} style={[styles.primaryButton, { backgroundColor: theme.colors.brand }]}>
                <Ionicons name="help-circle" size={18} color={theme.colors.brandOn} />
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn, marginLeft: 8 }]}>Take the quiz</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : tab === 'resources' ? (
          <View style={styles.sectionWrap}>
            {resources.length === 0 ? (
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 20 }]}>
                No resources for this lesson.
              </Text>
            ) : (
              resources.map((res) => (
                <ResourceCard key={res.id} resource={res} theme={theme} />
              ))
            )}
          </View>
        ) : tab === 'quiz' ? (
          quizState && quiz ? (
            <QuizRenderer
              quiz={quiz}
              quizState={quizState}
              onAnswer={handleQuizAnswer}
              onNext={advanceQuizQuestion}
              onSubmit={submitQuiz}
            />
          ) : (
            <View style={styles.sectionWrap}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 20 }]}>
                No quiz for this lesson.
              </Text>
            </View>
          )
        ) : (
          <View style={styles.sectionWrap}>
            <View style={[styles.noteInputWrap, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <TextInput
                multiline
                placeholder="Add a note..."
                placeholderTextColor={theme.colors.textSecondary}
                value={notesText}
                onChangeText={setNotesText}
                style={[theme.typography.body, { color: theme.colors.textPrimary, flex: 1, maxHeight: 100 }]}
              />
              <TouchableOpacity onPress={handleAddNote} style={[styles.noteButton, { backgroundColor: theme.colors.brand }]}>
                <Ionicons name="send" size={16} color={theme.colors.brandOn} />
              </TouchableOpacity>
            </View>
            {notes.length === 0 ? (
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary, textAlign: 'center', marginTop: 20 }]}>
                No notes yet. Add one to get started!
              </Text>
            ) : (
              notes.map((note) => (
                <View key={note.id} style={[styles.noteItem, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]}>{note.body}</Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 6 }]}>
                    {new Date(note.createdAt).toLocaleString()}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      <Celebration celebration={celebration} onDismiss={() => setCelebration(null)} />
    </ScreenContainer>
  );
}

function ResourceCard({ resource, theme }: { resource: Resource; theme: ReturnType<typeof useTheme> }) {
  return (
    <Tappable style={[styles.resourceCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Ionicons name={resource.kind === 'pdf' ? 'document' : 'link'} size={20} color={theme.colors.brand} />
      <View style={{ flex: 1, marginLeft: 10 }}>
        <Text numberOfLines={1} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
          {resource.title}
        </Text>
        <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
          {resource.kind === 'pdf' ? 'PDF' : 'External link'}
        </Text>
      </View>
      <Ionicons name="open-outline" size={16} color={theme.colors.textSecondary} />
    </Tappable>
  );
}

function QuizRenderer({
  quiz,
  quizState,
  onAnswer,
  onNext,
  onSubmit,
}: {
  quiz: Quiz;
  quizState: {
    currentQuestionIndex: number;
    answered: Record<string, string>;
    submitted: boolean;
    scorePercent: number;
    reviewing: boolean;
  };
  onAnswer: (qId: string, cId: string) => void;
  onNext: () => void;
  onSubmit: (questions: QuizQuestion[]) => void;
}) {
  const theme = useTheme();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);

  useEffect(() => {
    (async () => {
      const qs = await services.quiz.listQuestions(quiz.id);
      const withChoices = await Promise.all(
        qs.map(async (q) => ({
          ...q,
          choices: await services.question.listChoicesForQuestion(q.id),
        })),
      );
      setQuestions(withChoices);
    })();
  }, [quiz.id]);

  if (questions.length === 0) return null;

  const question = questions[quizState.currentQuestionIndex];
  const answered = quizState.answered[question.id];

  if (quizState.submitted && quizState.reviewing) {
    return (
      <View style={styles.sectionWrap}>
        <QuizResultScreen scorePercent={quizState.scorePercent} questions={questions} answeredIds={quizState.answered} />
      </View>
    );
  }

  return (
    <Animated.View entering={FadeIn} style={styles.sectionWrap}>
      <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 12 }]}>
        Question {quizState.currentQuestionIndex + 1} of {questions.length}
      </Text>
      <Text style={[theme.typography.bodyLg, { color: theme.colors.textPrimary, lineHeight: 21, marginBottom: 18 }]}>
        {question.prompt}
      </Text>
      {question.choices.map((choice) => (
        <TouchableOpacity
          key={choice.id}
          onPress={() => onAnswer(question.id, choice.id)}
          style={[
            styles.choiceButton,
            {
              backgroundColor: answered === choice.id ? theme.colors.brand : theme.colors.surface,
              borderColor: answered === choice.id ? theme.colors.brand : theme.colors.border,
            },
          ]}
        >
          <Ionicons
            name={answered === choice.id ? 'radio-button-on' : 'radio-button-off'}
            size={18}
            color={answered === choice.id ? theme.colors.brandOn : theme.colors.textSecondary}
          />
          <Text
            style={[
              theme.typography.body,
              { color: answered === choice.id ? theme.colors.brandOn : theme.colors.textPrimary, marginLeft: 10, flex: 1 },
            ]}
          >
            {choice.text}
          </Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity
        onPress={() => {
          const isLast = quizState.currentQuestionIndex === questions.length - 1;
          if (isLast) onSubmit(questions);
          else onNext();
        }}
        style={[styles.primaryButton, { backgroundColor: theme.colors.brand, marginTop: 20 }]}
      >
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
          {quizState.currentQuestionIndex === questions.length - 1 ? 'Submit quiz' : 'Next question'}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

function QuizResultScreen({
  scorePercent,
  questions,
  answeredIds,
}: {
  scorePercent: number;
  questions: QuizQuestion[];
  answeredIds: Record<string, string>;
}) {
  const theme = useTheme();
  return (
    <View>
      <View style={[styles.resultCard, { backgroundColor: scorePercent >= 80 ? theme.colors.success + '22' : theme.colors.warning + '22' }]}>
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, textAlign: 'center' }]}>
          {scorePercent}%
        </Text>
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, textAlign: 'center', marginTop: 4 }]}>
          {scorePercent >= 80 ? 'Excellent!' : 'Try again'}
        </Text>
      </View>
      <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 20, marginBottom: 12 }]}>
        Answers & Explanations
      </Text>
      {questions.map((q) => {
        const answeredId = answeredIds[q.id];
        const choice = q.choices.find((c) => c.id === answeredId);
        const correct = isAnswerCorrect(q, answeredId);
        return (
          <View key={q.id} style={[styles.reviewCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>{q.prompt}</Text>
            <View style={styles.answerRow}>
              <Ionicons
                name={correct ? 'checkmark-circle' : 'close-circle'}
                size={16}
                color={correct ? theme.colors.success : theme.colors.danger}
              />
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginLeft: 6, flex: 1 }]}>
                Your answer: {choice?.text || 'Not answered'}
              </Text>
            </View>
            {q.explanation ? (
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 8, fontStyle: 'italic' }]}>
                Explanation: {q.explanation}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  tabBar: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth * 2, marginHorizontal: 0 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  content: { flex: 1 },
  sectionWrap: { paddingHorizontal: 20, paddingVertical: 16 },
  primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 999, marginTop: 16 },
  resourceCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  noteInputWrap: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, borderRadius: 12, borderWidth: 1, gap: 10 },
  noteButton: { padding: 8, borderRadius: 8 },
  noteItem: { padding: 12, borderRadius: 10, marginBottom: 10, borderWidth: StyleSheet.hairlineWidth },
  choiceButton: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 10 },
  resultCard: { padding: 24, borderRadius: 16, alignItems: 'center' },
  reviewCard: { padding: 12, borderRadius: 10, marginBottom: 12, borderWidth: StyleSheet.hairlineWidth },
  answerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
});
