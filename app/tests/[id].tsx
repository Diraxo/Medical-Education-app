import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BottomActionBar } from '@/components/BottomActionBar';
import { PriceTag } from '@/components/PriceTag';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useQuizSessionStore } from '@/store/quizSessionStore';
import { services } from '@/services';
import { getTestAccessInfo } from '@/utils/testAccess';

const TYPE_LABEL_KEY: Record<string, 'test.typeVideoBased' | 'test.typePredictive' | 'test.typePractice' | 'test.typeMock' | 'test.typeLive'> = {
  video_based: 'test.typeVideoBased',
  predictive: 'test.typePredictive',
  practice: 'test.typePractice',
  mock: 'test.typeMock',
  live: 'test.typeLive',
};

const DEFAULT_FOOTER_HEIGHT = 84;

export default function TestDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const start = useQuizSessionStore((s) => s.start);
  const [footerHeight, setFooterHeight] = useState(DEFAULT_FOOTER_HEIGHT);
  const [purchasing, setPurchasing] = useState(false);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const test = await services.test.getTest(id);
    if (!test) return undefined;
    const [examCategory, attempts, access] = await Promise.all([
      services.examCategory.getExamCategory(test.examCategoryId),
      user ? services.test.listAttempts(user.id, test.id) : Promise.resolve([]),
      getTestAccessInfo(user?.id, test),
    ]);
    // Only a completed attempt counts as a real result — an `in_progress` row
    // (written the moment a timed session starts) must not surface as a fake
    // "Best score: 0%" or flip the CTA to "Retake" before the student has
    // actually finished the test.
    const completedAttempts = attempts.filter((a) => a.status !== 'in_progress');
    return { test, examCategory, lastAttempt: completedAttempts[completedAttempts.length - 1], access };
  }, [id, user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? t('test.notFound')} /></ScreenContainer>);

  const { test, examCategory, lastAttempt, access } = data;

  const handleStart = async () => {
    if (!user || purchasing) return;
    if (!access.hasAccess) {
      setPurchasing(true);
      try {
        await services.test.purchaseTest(user.id, test.id);
        refetch();
      } finally {
        setPurchasing(false);
      }
      return;
    }
    start({ mode: 'test', questionIds: test.questionIds, sourceId: test.id, title: test.title, durationSeconds: test.durationSeconds });
    router.push('/qbank/session');
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: footerHeight + 24 }]} showsVerticalScrollIndicator={false}>
        <Text style={[theme.typography.overline, { color: theme.colors.brand }]}>{examCategory?.name ?? 'Test'}</Text>
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, marginTop: 4 }]}>{test.title}</Text>
        {test.description ? (
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 8 }]}>{test.description}</Text>
        ) : null}

        <View style={[styles.metaGrid, { backgroundColor: theme.colors.surfaceElevated }]}>
          <MetaItem icon="document-text-outline" label={t('test.metaType')} value={t(TYPE_LABEL_KEY[test.type] ?? 'test.typePractice')} />
          <MetaItem icon="help-circle-outline" label={t('test.metaQuestions')} value={String(test.questionCount ?? test.questionIds.length)} />
          <MetaItem icon="time-outline" label={t('test.metaDuration')} value={`${Math.round(test.durationSeconds / 60)} ${t('common.minutes')}`} />
          {test.passingScorePercent != null ? (
            <MetaItem icon="checkmark-done-outline" label={t('test.metaPassingScore')} value={`${test.passingScorePercent}%`} />
          ) : null}
        </View>

        {test.scheduledStartAt ? (
          <View style={styles.scheduleRow}>
            <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
              {new Date(test.scheduledStartAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        ) : null}

        {lastAttempt ? (
          <View style={[styles.resultBanner, { backgroundColor: theme.colors.success + '18' }]}>
            <Ionicons name="ribbon-outline" size={18} color={theme.colors.success} />
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginLeft: 8 }]}>
              {t('test.bestScore', { percent: lastAttempt.scorePercent })}
            </Text>
          </View>
        ) : null}

        <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 8 }]}>{t('test.instructionsTitle')}</Text>
        <Text style={[theme.typography.body, { color: theme.colors.textPrimary, lineHeight: 21 }]}>
          {t('test.instructionsBody')}
        </Text>
      </ScrollView>

      <BottomActionBar floating onHeightChange={setFooterHeight}>
        {!access.hasAccess && access.price ? (
          <View style={styles.ctaRow}>
            <PriceTag price={access.price} />
            <TouchableOpacity
              onPress={handleStart}
              disabled={purchasing}
              style={[styles.startButton, styles.startButtonInline, { backgroundColor: theme.colors.brand, opacity: purchasing ? 0.6 : 1 }]}
            >
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
                {purchasing ? '…' : t('common.buy')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={handleStart} style={[styles.startButton, { backgroundColor: theme.colors.brand }]}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
              {lastAttempt ? t('test.retakeTest') : t('test.startTest')}
            </Text>
          </TouchableOpacity>
        )}
      </BottomActionBar>
    </ScreenContainer>
  );
}

function MetaItem({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.metaItem}>
      <Ionicons name={icon} size={18} color={theme.colors.brand} />
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 6 }]}>{value}</Text>
      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 8 },
  content: { paddingHorizontal: 20 },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 16, padding: 16, marginTop: 20, gap: 16 },
  metaItem: { width: '45%', alignItems: 'flex-start' },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  resultBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginTop: 16 },
  startButton: { paddingVertical: 16, borderRadius: 999, alignItems: 'center' },
  ctaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  startButtonInline: { paddingHorizontal: 24 },
});
