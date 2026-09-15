import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import type { TranslationKey } from '@/localization/en';
import type { Test } from '@/types/entities';
import { SectionHeader } from './SectionHeader';

type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string;

function relativeDateLabel(iso: string, t: Translate): string {
  const now = new Date();
  const target = new Date(iso);
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(target) - startOfDay(now)) / (24 * 60 * 60 * 1000));

  if (dayDiff <= 0) return t('home.testToday');
  if (dayDiff === 1) return t('home.testTomorrow');
  return t('home.testInDays', { count: dayDiff });
}

/** Question count prefers the catalog-safe test.questionCount; questionIds may be RLS-empty for an unpurchased paid test. */
export function UpcomingTestCard({ test }: { test: Test }) {
  const theme = useTheme();
  const { t } = useTranslation();
  if (!test.scheduledStartAt) return null;

  const minutes = Math.round(test.durationSeconds / 60);

  return (
    <>
      <SectionHeader title={t('home.upcomingTest')} />
      <Tappable
        onPress={() => router.push(`/tests/${test.id}`)}
        style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
      >
        <View style={[styles.iconCircle, { backgroundColor: theme.colors.brandMuted }]}>
          <Ionicons name="document-text-outline" size={22} color={theme.colors.brand} />
        </View>
        <View style={styles.body}>
          <Text numberOfLines={1} style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
            {test.title}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 3 }]}>
            {t('home.testQuestionsLabel', { count: test.questionCount ?? test.questionIds.length })} · {minutes} {t('common.minutes')}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.brand, marginTop: 3 }]}>
            {relativeDateLabel(test.scheduledStartAt, t)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
      </Tappable>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
});
