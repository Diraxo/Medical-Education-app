import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import type { WeeklyLearningSummary } from '@/types/entities';
import { SectionHeader } from './SectionHeader';
import { StreakBadge } from './StreakBadge';

/** Hides itself entirely when every metric is zero — no fake progress row. */
export function LearningSummaryCard({ summary }: { summary: WeeklyLearningSummary }) {
  const theme = useTheme();
  const { t } = useTranslation();

  const hasAnyData = summary.lessonsCompleted > 0 || summary.questionsAnswered > 0 || summary.currentStreakDays > 0;
  if (!hasAnyData) return null;

  return (
    <>
      <SectionHeader title={t('home.thisWeek')} />
      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        <Metric icon="book-outline" value={summary.lessonsCompleted} label={t('home.lessonsCompleted')} />
        <Divider />
        <Metric icon="help-circle-outline" value={summary.questionsAnswered} label={t('home.questionsAnswered')} />
        <Divider />
        <Metric
          icon="checkmark-circle-outline"
          value={summary.questionsAnswered > 0 ? `${summary.accuracyPercent}%` : '—'}
          label={t('home.accuracy')}
        />
      </View>
      {summary.currentStreakDays > 0 ? (
        <View style={styles.streakRow}>
          <StreakBadge streakDays={summary.currentStreakDays} variant="full" />
        </View>
      ) : null}
    </>
  );
}

function Divider() {
  const theme = useTheme();
  return <View style={{ width: StyleSheet.hairlineWidth, backgroundColor: theme.colors.border, alignSelf: 'stretch' }} />;
}

function Metric({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: number | string; label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.metric}>
      <Ionicons name={icon} size={20} color={theme.colors.brand} />
      <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 6 }]}>{value}</Text>
      <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2, textAlign: 'center' }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  metric: { flex: 1, alignItems: 'center' },
  streakRow: { paddingHorizontal: 20, marginTop: 12, alignItems: 'flex-start' },
});
