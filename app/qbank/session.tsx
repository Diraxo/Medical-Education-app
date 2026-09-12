import React, { useState } from 'react';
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
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useQuizSessionStore } from '@/store/quizSessionStore';
import { services } from '@/services';
import { catalog } from '@/services/mock/db';
import { isAnswerCorrect, scoreQuestionSet } from '@/utils/questionScoring';
import type { AnswerChoice, Question, TestAttempt } from '@/types/entities';

type SessionQuestion = Question & { choices: AnswerChoice[] };

export default function QuestionSessionScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const { mode, questionIds, sourceId, title, clear } = useQuizSessionStore();

  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{ scorePercent: number; correctCount: number; totalCount: number } | null>(null);
  const [celebration, setCelebration] = useState<CelebrationConfig | null>(null);
  const [bookmarked, setBookmarked] = useState<Record<string, boolean>>({});

  const { data, loading, error } = useAsyncData(async () => {
    const questions = await Promise.all(questionIds.map((id) => services.question.getQuestion(id)));
    const withChoices: SessionQuestion[] = questions
      .filter((q): q is Question => !!q)
      .map((q) => ({ ...q, choices: catalog.choices.filter((c) => q.choiceIds.includes(c.id)) }));
    return withChoices;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIds.join(',')]);

  if (!mode || questionIds.length === 0) {
    return (
      <ScreenContainer>
        <ErrorState message="No practice session is active." onRetry={() => router.back()} />
      </ScreenContainer>
    );
  }
  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data || data.length === 0) {
    return (
      <ScreenContainer>
        <ErrorState message={error?.message ?? 'No questions found for this session.'} onRetry={() => router.back()} />
      </ScreenContainer>
    );
  }

  const question = data[index];
  const selectedChoiceId = answered[question.id];

  const selectChoice = (choiceId: string) => {
    if (submitted) return;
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

  const finish = async () => {
    const { correctCount, totalCount, scorePercent } = scoreQuestionSet(data, answered);

    if (user && mode === 'test' && sourceId) {
      const attempt: TestAttempt = {
        id: `testattempt_${Date.now()}`,
        userId: user.id,
        testId: sourceId,
        examCategoryId: (await services.test.getTest(sourceId))?.examCategoryId ?? '',
        answeredChoiceIdByQuestionId: answered,
        scorePercent,
        correctCount,
        totalCount,
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        status: 'reviewed',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await services.test.submitTestAttempt(attempt);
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
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        status: 'reviewed',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await services.customModule.submitCustomModuleAttempt(user.id, sourceId, attempt);
    }

    setResult({ scorePercent, correctCount, totalCount });
    setSubmitted(true);
    setCelebration({
      icon: scorePercent >= 80 ? 'trophy' : scorePercent >= 50 ? 'star' : 'flag',
      title: `Score: ${scorePercent}%`,
      body: `${correctCount} of ${totalCount} correct`,
      tone: scorePercent >= 80 ? 'gold' : scorePercent >= 50 ? 'brand' : undefined,
    });
  };

  const goNext = () => {
    if (index === data.length - 1) {
      finish();
    } else {
      setIndex((i) => i + 1);
    }
  };

  const goPrevious = () => {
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
            Answers & Explanations
          </Text>
          {data.map((q, i) => {
            const chosenId = answered[q.id];
            const chosen = q.choices.find((c) => c.id === chosenId);
            const isCorrect = isAnswerCorrect(q, chosenId);
            return (
              <View key={q.id} style={[styles.reviewCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>Question {i + 1}</Text>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 4 }]}>{q.prompt}</Text>
                <View style={styles.answerRow}>
                  <Ionicons
                    name={isCorrect ? 'checkmark-circle' : 'close-circle'}
                    size={16}
                    color={isCorrect ? theme.colors.success : theme.colors.danger}
                  />
                  <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginLeft: 6, flex: 1 }]}>
                    Your answer: {chosen?.text ?? 'Not answered'}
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
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>Done</Text>
          </TouchableOpacity>
        </ScrollView>
        <Celebration celebration={celebration} onDismiss={() => setCelebration(null)} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['left', 'right']}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text numberOfLines={1} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, flex: 1, textAlign: 'center' }]}>
          {title ?? 'Practice'}
        </Text>
        <TouchableOpacity onPress={toggleBookmark}>
          <Ionicons
            name={bookmarked[question.id] ? 'bookmark' : 'bookmark-outline'}
            size={22}
            color={bookmarked[question.id] ? theme.colors.gold : theme.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.sectionWrap} showsVerticalScrollIndicator={false}>
        <Animated.View key={question.id} entering={FadeIn}>
          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 4 }]}>
            Question {index + 1} of {data.length}
          </Text>
          {question.difficulty ? (
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginBottom: 12, textTransform: 'capitalize' }]}>
              {question.difficulty} difficulty
            </Text>
          ) : null}
          <Text style={[theme.typography.bodyLg, { color: theme.colors.textPrimary, lineHeight: 22, marginBottom: 18 }]}>
            {question.prompt}
          </Text>
          {question.choices.map((choice) => (
            <TouchableOpacity
              key={choice.id}
              onPress={() => selectChoice(choice.id)}
              style={[
                styles.choiceButton,
                {
                  backgroundColor: selectedChoiceId === choice.id ? theme.colors.brand : theme.colors.surface,
                  borderColor: selectedChoiceId === choice.id ? theme.colors.brand : theme.colors.border,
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
          disabled={index === 0}
          style={[styles.navButton, { borderColor: theme.colors.border, opacity: index === 0 ? 0.4 : 1 }]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={goNext} style={[styles.navButton, { backgroundColor: theme.colors.brand, flex: 1 }]}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
            {index === data.length - 1 ? 'Submit' : 'Next'}
          </Text>
        </TouchableOpacity>
      </BottomActionBar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  sectionWrap: { paddingHorizontal: 20, paddingVertical: 16, paddingBottom: 32 },
  choiceButton: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 10, borderWidth: 1, marginBottom: 10 },
  footer: { flexDirection: 'row', gap: 12 },
  navButton: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { paddingVertical: 15, borderRadius: 999, alignItems: 'center' },
  resultCard: { padding: 24, borderRadius: 16, alignItems: 'center' },
  reviewCard: { padding: 14, borderRadius: 12, marginBottom: 12, borderWidth: StyleSheet.hairlineWidth },
  answerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
});
