import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tappable } from '@/components/Tappable';
import { Celebration, type CelebrationConfig } from '@/components/Celebration';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { services } from '@/services';
import { getCorrectChoice, isAnswerCorrect } from '@/utils/questionScoring';
import type { AnswerChoice, QuestionOfDayAttempt, UUID } from '@/types/entities';
import { SectionHeader } from './SectionHeader';
import type { QuestionOfDayViewModel } from './types';

interface Props {
  userId: UUID;
  viewModel: QuestionOfDayViewModel;
}

/**
 * One answer per student per day, with instant correct/incorrect feedback
 * (icon + color + text together — never color alone). Already-answered state
 * renders immediately from `existingAttempt` so re-opening Home (or
 * restarting the app) never allows a second attempt.
 */
export function QuestionOfTheDayCard({ userId, viewModel }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { questionOfDay, question, choices } = viewModel;

  const [attempt, setAttempt] = useState<QuestionOfDayAttempt | undefined>(viewModel.existingAttempt);
  const [submitting, setSubmitting] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationConfig | null>(null);

  const correctChoice = getCorrectChoice({ id: question.id, correctAnswerId: question.correctAnswerId, choices });

  async function handleSelect(choice: AnswerChoice) {
    if (attempt || submitting) return;
    setSubmitting(true);
    const correct = isAnswerCorrect({ id: question.id, correctAnswerId: question.correctAnswerId, choices }, choice.id);
    const newAttempt: QuestionOfDayAttempt = {
      id: `qotdattempt_${Date.now()}`,
      userId,
      questionOfDayId: questionOfDay.id,
      questionId: question.id,
      selectedChoiceId: choice.id,
      isCorrect: correct,
      answeredAt: new Date().toISOString(),
    };
    try {
      const saved = await services.questionOfDay.submitAttempt(newAttempt);
      setAttempt(saved);
      if (saved.isCorrect) {
        setCelebration({ icon: 'checkmark-circle', title: t('home.correctAnswer'), tone: 'success' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <SectionHeader title={t('home.questionOfTheDay')} />
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        {question.imageUrl ? <Image source={{ uri: question.imageUrl }} style={styles.questionImage} /> : null}
        <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>{question.prompt}</Text>

        <View style={styles.choices}>
          {choices.map((choice) => {
            const isSelected = attempt?.selectedChoiceId === choice.id;
            const isTheCorrectChoice = correctChoice?.id === choice.id;
            const revealState = !!attempt;

            let borderColor = theme.colors.border;
            let backgroundColor = theme.colors.surface;
            let icon: keyof typeof Ionicons.glyphMap | undefined;
            let iconColor = theme.colors.textSecondary;

            if (revealState && isTheCorrectChoice) {
              borderColor = theme.colors.success;
              backgroundColor = theme.colors.success + '14';
              icon = 'checkmark-circle';
              iconColor = theme.colors.success;
            } else if (revealState && isSelected && !isTheCorrectChoice) {
              borderColor = theme.colors.danger;
              backgroundColor = theme.colors.danger + '14';
              icon = 'close-circle';
              iconColor = theme.colors.danger;
            }

            return (
              <Tappable
                key={choice.id}
                disabled={revealState || submitting}
                onPress={() => handleSelect(choice)}
                style={[styles.choiceRow, { borderColor, backgroundColor }]}
                accessibilityRole="button"
                accessibilityLabel={choice.text}
                accessibilityState={{ disabled: revealState || submitting, selected: isSelected }}
              >
                <Text style={[theme.typography.body, { color: theme.colors.textPrimary, flex: 1 }]}>{choice.text}</Text>
                {icon ? <Ionicons name={icon} size={18} color={iconColor} /> : null}
              </Tappable>
            );
          })}
        </View>

        {attempt ? (
          <>
            <View style={styles.resultRow}>
              <Ionicons
                name={attempt.isCorrect ? 'checkmark-circle' : 'close-circle'}
                size={16}
                color={attempt.isCorrect ? theme.colors.success : theme.colors.danger}
              />
              <Text
                style={[
                  theme.typography.bodyStrong,
                  { color: attempt.isCorrect ? theme.colors.success : theme.colors.danger, marginLeft: 6 },
                ]}
              >
                {attempt.isCorrect ? t('home.correctAnswer') : t('home.incorrectAnswer')}
              </Text>
            </View>

            {question.explanation ? (
              <Tappable onPress={() => setShowSolution((v) => !v)} style={styles.solutionToggle}>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand }]}>{t('home.viewSolution')}</Text>
                <Ionicons
                  name={showSolution ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={theme.colors.brand}
                />
              </Tappable>
            ) : null}
            {showSolution && question.explanation ? (
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 8 }]}>
                {question.explanation}
              </Text>
            ) : null}
          </>
        ) : null}
      </View>
      <Celebration celebration={celebration} onDismiss={() => setCelebration(null)} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, padding: 16, borderRadius: 16, borderWidth: 1 },
  questionImage: { width: '100%', height: 140, borderRadius: 10, marginBottom: 12 },
  choices: { marginTop: 14, gap: 8 },
  choiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  resultRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  solutionToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 },
});
