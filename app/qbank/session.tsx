import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BottomActionBar } from '@/components/BottomActionBar';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { Celebration, type CelebrationConfig } from '@/components/Celebration';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useQuizSessionStore } from '@/store/quizSessionStore';
import { useActiveTestSessionStore } from '@/store/activeTestSessionStore';
import { services } from '@/services';
import { isAnswerCorrect, scoreQuestionSet } from '@/utils/questionScoring';
import type { AnswerChoice, QBankAttempt, Question, TestAttempt } from '@/types/entities';

type SessionQuestion = Question & { choices: AnswerChoice[] };

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function QuestionSessionScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const { mode, questionIds, sourceId, title, durationSeconds, clear } = useQuizSessionStore();

  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ scorePercent: number; correctCount: number; totalCount: number } | null>(null);
  const [celebration, setCelebration] = useState<CelebrationConfig | null>(null);
  const [bookmarked, setBookmarked] = useState<Record<string, boolean>>({});

  // Timed TEST session bookkeeping — see src/store/activeTestSessionStore.ts
  // for why startedAt/attemptId are anchored there instead of local state.
  const [startedAt, setStartedAt] = useState<number | undefined>(undefined);
  const [attemptId, setAttemptId] = useState<string | undefined>(undefined);
  const [examCategoryId, setExamCategoryId] = useState<string | undefined>(undefined);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const finishingRef = useRef(false);
  const sessionMountedAtRef = useRef(new Date().toISOString());

  const isTimedTest = mode === 'test' && !!durationSeconds;

  useEffect(() => {
    if (!isTimedTest || !sourceId) return;
    const anchor = useActiveTestSessionStore.getState().begin(sourceId, durationSeconds!);
    setAttemptId(anchor.attemptId);
    setStartedAt(anchor.startedAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimedTest, sourceId]);

  useEffect(() => {
    if (mode !== 'test' || !sourceId) return;
    let cancelled = false;
    services.test.getTest(sourceId).then((test) => {
      if (!cancelled) setExamCategoryId(test?.examCategoryId ?? '');
    });
    return () => {
      cancelled = true;
    };
  }, [mode, sourceId]);

  // Writes the `in_progress` TestAttempt row once the timed session's anchor
  // and exam category are known. `submitTestAttempt` upserts by id, so this
  // is safely replaced by the final `reviewed` write in `finish()` — and
  // re-running this effect (e.g. on remount) just re-writes the same row.
  useEffect(() => {
    if (!isTimedTest || !user || !sourceId || !attemptId || !startedAt || examCategoryId === undefined) return;
    const inProgress: TestAttempt = {
      id: attemptId,
      userId: user.id,
      testId: sourceId,
      examCategoryId,
      answeredChoiceIdByQuestionId: {},
      scorePercent: 0,
      correctCount: 0,
      totalCount: questionIds.length,
      startedAt: new Date(startedAt).toISOString(),
      status: 'in_progress',
      createdAt: new Date(startedAt).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    services.test.submitTestAttempt(inProgress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimedTest, user?.id, sourceId, attemptId, startedAt, examCategoryId]);

  useEffect(() => {
    if (!startedAt || !durationSeconds) return;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setRemainingSeconds(Math.max(0, durationSeconds - elapsed));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [startedAt, durationSeconds]);

  const { data, loading, error } = useAsyncData(async () => {
    const questions = await Promise.all(questionIds.map((id) => services.question.getQuestion(id)));
    const withChoices: SessionQuestion[] = await Promise.all(
      questions
        .filter((q): q is Question => !!q)
        .map(async (q) => ({ ...q, choices: await services.question.listChoicesForQuestion(q.id) })),
    );
    return withChoices;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIds.join(',')]);

  const finish = async () => {
    if (finishingRef.current || submitted || !data) return;
    finishingRef.current = true;
    setSubmitting(true);
    try {
      const { correctCount, totalCount, scorePercent } = scoreQuestionSet(data, answered);
      const nowIso = new Date().toISOString();

      if (user && mode === 'test' && sourceId && attemptId) {
        const attempt: TestAttempt = {
          id: attemptId,
          userId: user.id,
          testId: sourceId,
          examCategoryId: examCategoryId ?? '',
          answeredChoiceIdByQuestionId: answered,
          scorePercent,
          correctCount,
          totalCount,
          startedAt: startedAt ? new Date(startedAt).toISOString() : sessionMountedAtRef.current,
          completedAt: nowIso,
          durationSeconds: startedAt ? Math.round((Date.now() - startedAt) / 1000) : undefined,
          // Goes straight from 'in_progress' (written above) to 'reviewed',
          // never 'submitted': this product shows the full answer review in
          // the same transaction as submission (see the result screen right
          // below), so there is no real intermediate "submitted but not yet
          // reviewed" state to represent. 'submitted' stays reserved on
          // TestAttemptStatus for a future async-grading flow, if one is
          // ever added, rather than being used here to look more complete.
          status: 'reviewed',
          createdAt: startedAt ? new Date(startedAt).toISOString() : sessionMountedAtRef.current,
          updatedAt: nowIso,
        };
        await services.test.submitTestAttempt(attempt);
        useActiveTestSessionStore.getState().clear(sourceId);
      } else if (user && mode === 'customModule' && sourceId) {
        const attempt: TestAttempt = {
          id: `testattempt_${Date.now()}`,
          userId: user.id,
          testId: sourceId,
          examCategoryId: '',
          answeredChoiceIdByQuestionId: answered,
          scorePercent,
          correctCount,
          totalCount,
          startedAt: sessionMountedAtRef.current,
          completedAt: nowIso,
          status: 'reviewed',
          createdAt: sessionMountedAtRef.current,
          updatedAt: nowIso,
        };
        await services.customModule.submitCustomModuleAttempt(user.id, sourceId, attempt);
      } else if (user && mode === 'qbank') {
        const attempt: QBankAttempt = {
          id: `qbankattempt_${Date.now()}`,
          userId: user.id,
          questionIds,
          answeredChoiceIdByQuestionId: answered,
          scorePercent,
          correctCount,
          totalCount,
          startedAt: sessionMountedAtRef.current,
          completedAt: nowIso,
          createdAt: sessionMountedAtRef.current,
          updatedAt: nowIso,
        };
        await services.qbankAttempt.submitAttempt(attempt);
      }

      setResult({ scorePercent, correctCount, totalCount });
      setSubmitted(true);
      setCelebration({
        icon: scorePercent >= 80 ? 'trophy' : scorePercent >= 50 ? 'star' : 'flag',
        title: `Score: ${scorePercent}%`,
        body: `${correctCount} of ${totalCount} correct`,
        tone: scorePercent >= 80 ? 'gold' : scorePercent >= 50 ? 'brand' : undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Auto-submit exactly once when a timed test's clock reaches zero.
  useEffect(() => {
    if (remainingSeconds === 0 && !submitted && !finishingRef.current && data) {
      finish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds]);

  if (!mode || questionIds.length === 0) {
    return (
      <ScreenContainer>
        <ErrorState message={t('session.noActiveSession')} onRetry={() => router.back()} />
      </ScreenContainer>
    );
  }
  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data || data.length === 0) {
    return (
      <ScreenContainer>
        <ErrorState message={error?.message ?? t('session.noQuestionsFound')} onRetry={() => router.back()} />
      </ScreenContainer>
    );
  }

  const question = data[index];
  const selectedChoiceId = answered[question.id];

  const selectChoice = (choiceId: string) => {
    if (submitted || submitting) return;
    setAnswered((prev) => ({ ...prev, [question.id]: choiceId }));
  };

  const toggleBookmark = async () => {
    if (!user) return;
    const res = await services.bookmark.toggleBookmark({
      id: `bookmark_${Date.now()}`,
      userId: user.id,
      targetType: 'question',
      targetId: question.id,
      createdAt: new Date().toISOString(),
    });
    setBookmarked((prev) => ({ ...prev, [question.id]: res.bookmarked }));
  };

  const goNext = () => {
    if (submitting) return;
    if (index === data.length - 1) {
      finish();
    } else {
      setIndex((i) => i + 1);
    }
  };

  const goPrevious = () => {
    if (submitting) return;
    if (index > 0) setIndex((i) => i - 1);
  };

  const done = () => {
    clear();
    router.back();
  };

  if (submitted && result) {
    return (
      <ScreenContainer>
        <ScrollView contentContainerStyle={styles.sectionWrap} showsVerticalScrollIndicator={false}>
          <View style={[styles.resultCard, { backgroundColor: result.scorePercent >= 60 ? theme.colors.success + '22' : theme.colors.warning + '22' }]}>
            <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, textAlign: 'center' }]}>
              {result.scorePercent}%
            </Text>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, textAlign: 'center', marginTop: 4 }]}>
              {result.correctCount} of {result.totalCount} correct
            </Text>
          </View>

          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 20, marginBottom: 12 }]}>
            {t('session.answersAndExplanations')}
          </Text>
          {data.map((q, i) => {
            const chosenId = answered[q.id];
            const chosen = q.choices.find((c) => c.id === chosenId);
            const isCorrect = isAnswerCorrect(q, chosenId);
            return (
              <View key={q.id} style={[styles.reviewCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>{t('quiz.question')} {i + 1}</Text>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 4 }]}>{q.prompt}</Text>
                <View style={styles.answerRow}>
                  <Ionicons
                    name={isCorrect ? 'checkmark-circle' : 'close-circle'}
                    size={16}
                    color={isCorrect ? theme.colors.success : theme.colors.danger}
                  />
                  <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginLeft: 6, flex: 1 }]}>
                    {t('session.yourAnswer', { answer: chosen?.text ?? t('session.notAnswered') })}
                  </Text>
                </View>
                {q.explanation ? (
                  <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 6, fontStyle: 'italic' }]}>
                    {q.explanation}
                  </Text>
                ) : null}
              </View>
            );
          })}

          <TouchableOpacity onPress={done} style={[styles.primaryButton, { backgroundColor: theme.colors.brand, marginTop: 8 }]}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>{t('common.done')}</Text>
          </TouchableOpacity>
        </ScrollView>
        <Celebration celebration={celebration} onDismiss={() => setCelebration(null)} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['left', 'right']}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} disabled={submitting}>
          <Ionicons name="close" size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text numberOfLines={1} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, flex: 1, textAlign: 'center' }]}>
          {title ?? t('session.practiceFallbackTitle')}
        </Text>
        {remainingSeconds !== null ? (
          <View style={styles.timerBadge} accessibilityLabel={t('session.timeLeft')}>
            <Ionicons
              name="time-outline"
              size={16}
              color={remainingSeconds <= 60 ? theme.colors.danger : theme.colors.textSecondary}
            />
            <Text
              style={[
                theme.typography.bodyStrong,
                { color: remainingSeconds <= 60 ? theme.colors.danger : theme.colors.textSecondary, marginLeft: 4 },
              ]}
            >
              {formatClock(remainingSeconds)}
            </Text>
          </View>
        ) : (
          <TouchableOpacity onPress={toggleBookmark} disabled={submitting}>
            <Ionicons
              name={bookmarked[question.id] ? 'bookmark' : 'bookmark-outline'}
              size={22}
              color={bookmarked[question.id] ? theme.colors.gold : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.sectionWrap} showsVerticalScrollIndicator={false}>
        <Animated.View key={question.id} entering={FadeIn}>
          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 4 }]}>
            {t('session.questionOfTotal', { current: index + 1, total: data.length })}
          </Text>
          {question.difficulty ? (
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginBottom: 12, textTransform: 'capitalize' }]}>
              {t('session.difficultyLabel', { difficulty: question.difficulty })}
            </Text>
          ) : null}
          <Text style={[theme.typography.bodyLg, { color: theme.colors.textPrimary, lineHeight: 22, marginBottom: 18 }]}>
            {question.prompt}
          </Text>
          {question.choices.map((choice) => (
            <TouchableOpacity
              key={choice.id}
              onPress={() => selectChoice(choice.id)}
              disabled={submitting}
              style={[
                styles.choiceButton,
                {
                  backgroundColor: selectedChoiceId === choice.id ? theme.colors.brand : theme.colors.surface,
                  borderColor: selectedChoiceId === choice.id ? theme.colors.brand : theme.colors.border,
                  opacity: submitting ? 0.6 : 1,
                },
              ]}
            >
              <Ionicons
                name={selectedChoiceId === choice.id ? 'radio-button-on' : 'radio-button-off'}
                size={18}
                color={selectedChoiceId === choice.id ? theme.colors.brandOn : theme.colors.textSecondary}
              />
              <Text
                style={[
                  theme.typography.body,
                  { color: selectedChoiceId === choice.id ? theme.colors.brandOn : theme.colors.textPrimary, marginLeft: 10, flex: 1 },
                ]}
              >
                {choice.text}
              </Text>
            </TouchableOpacity>
          ))}
        </Animated.View>
      </ScrollView>

      <BottomActionBar style={styles.footer}>
        <TouchableOpacity
          onPress={goPrevious}
          disabled={index === 0 || submitting}
          style={[styles.navButton, { borderColor: theme.colors.border, opacity: index === 0 || submitting ? 0.4 : 1 }]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>{t('session.back')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={goNext}
          disabled={submitting}
          style={[styles.navButton, { backgroundColor: theme.colors.brand, flex: 1, opacity: submitting ? 0.6 : 1 }]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
            {submitting ? t('session.submitting') : index === data.length - 1 ? t('quiz.submit') : t('quiz.next')}
          </Text>
        </TouchableOpacity>
      </BottomActionBar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  timerBadge: { flexDirection: 'row', alignItems: 'center' },
  sectionWrap: { paddingHorizontal: 20, paddingVertical: 16, paddingBottom: 32 },
  choiceButton: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 10 },
  footer: { flexDirection: 'row', gap: 12 },
  navButton: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { paddingVertical: 15, borderRadius: 999, alignItems: 'center' },
  resultCard: { padding: 24, borderRadius: 16, alignItems: 'center' },
  reviewCard: { padding: 14, borderRadius: 12, marginBottom: 12, borderWidth: StyleSheet.hairlineWidth },
  answerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
});
