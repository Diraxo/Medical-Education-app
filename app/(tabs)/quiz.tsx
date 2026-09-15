import React from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState, EmptyState } from '@/components/StateViews';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData, useRefetchOnFocus } from '@/hooks/useAsyncData';
import { services } from '@/services';
import type { CustomModule, Test, TestAttempt } from '@/types/entities';

export default function QuizHub() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return undefined;
    const [attempts, customModules, tests, upcomingTests] = await Promise.all([
      services.test.listAttempts(user.id),
      services.customModule.listCustomModules(user.id),
      services.test.listTests(),
      services.test.listUpcomingTests(),
    ]);
    const testById = new Map(tests.map((t) => [t.id, t]));
    // Exclude `in_progress` rows (written the moment a timed test session
    // starts, before any question is answered) — an abandoned/still-running
    // test isn't a real result and must not drag down the average score or
    // clutter "Recent Attempts" with a fake 0%.
    const completedAttempts = attempts.filter((a) => a.status !== 'in_progress');
    const recent = [...completedAttempts].sort((a, b) => (a.completedAt ?? '').localeCompare(b.completedAt ?? '')).reverse().slice(0, 5);
    const avgScore =
      completedAttempts.length === 0
        ? 0
        : Math.round(completedAttempts.reduce((sum, a) => sum + a.scorePercent, 0) / completedAttempts.length);
    return { recent, customModules, testById, avgScore, attemptCount: completedAttempts.length, upcomingCount: upcomingTests.length };
  }, [user?.id]);
  useRefetchOnFocus(refetch);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message} onRetry={refetch} /></ScreenContainer>);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, paddingHorizontal: 20 }]}>Quiz</Text>
        <Text style={[theme.typography.body, { color: theme.colors.textSecondary, paddingHorizontal: 20, marginTop: 4 }]}>
          Practice, take tests, and track your performance
        </Text>

        <View style={styles.cardRow}>
          <HubCard
            icon="layers-outline"
            title="QBank"
            subtitle="Practice thousands of questions"
            cta="Start QBank"
            onPress={() => router.push('/qbank')}
          />
          <HubCard
            icon="document-text-outline"
            title="Tests"
            subtitle={data.upcomingCount > 0 ? `${data.upcomingCount} upcoming` : 'Mock exams & scheduled tests'}
            cta="View Tests"
            onPress={() => router.push('/tests')}
          />
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>Custom Modules</Text>
          <TouchableOpacity onPress={() => router.push('/custom-module/create')}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand }]}>+ Create</Text>
          </TouchableOpacity>
        </View>
        {data.customModules.length === 0 ? (
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, paddingHorizontal: 20 }]}>
            Build your own practice set from any subject, chapter, or difficulty.
          </Text>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={data.customModules}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.horizontalList}
            renderItem={({ item }) => <CustomModuleCard module={item} />}
          />
        )}

        <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 26, paddingHorizontal: 20, marginBottom: 12 }]}>
          Performance
        </Text>
        <View style={[styles.statsRow, { backgroundColor: theme.colors.surfaceElevated }]}>
          <StatPill label="Attempts" value={String(data.attemptCount)} icon="checkmark-done-outline" />
          <StatPill label="Avg. Score" value={`${data.avgScore}%`} icon="stats-chart-outline" />
        </View>

        <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 26, paddingHorizontal: 20, marginBottom: 12 }]}>
          Recent Attempts
        </Text>
        {data.recent.length === 0 ? (
          <View style={{ paddingHorizontal: 20 }}>
            <EmptyState icon="time-outline" title="No attempts yet" body="Take a test or QBank session to see your history here." />
          </View>
        ) : (
          data.recent.map((attempt) => <AttemptRow key={attempt.id} attempt={attempt} title={data.testById.get(attempt.testId)?.title} />)
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function HubCard({
  icon,
  title,
  subtitle,
  cta,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  cta: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Tappable onPress={onPress} style={[styles.hubCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={[styles.hubIconWrap, { backgroundColor: theme.colors.brandMuted }]}>
        <Ionicons name={icon} size={22} color={theme.colors.brand} />
      </View>
      <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 10 }]}>{title}</Text>
      <Text numberOfLines={2} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
        {subtitle}
      </Text>
      <View style={styles.hubCta}>
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand }]}>{cta}</Text>
        <Ionicons name="arrow-forward" size={14} color={theme.colors.brand} />
      </View>
    </Tappable>
  );
}

function CustomModuleCard({ module }: { module: CustomModule }) {
  const theme = useTheme();
  return (
    <Tappable
      onPress={() => router.push(`/custom-module/${module.id}`)}
      style={[styles.moduleCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <Text numberOfLines={2} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>{module.name}</Text>
      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 6 }]}>
        {module.questionIds.length} questions
      </Text>
    </Tappable>
  );
}

function StatPill({ label, value, icon }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Ionicons name={icon} size={22} color={theme.colors.brand} />
      <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginTop: 6 }]}>{value}</Text>
      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>{label}</Text>
    </View>
  );
}

function AttemptRow({ attempt, title }: { attempt: TestAttempt; title?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.attemptRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={[styles.attemptScoreCircle, { borderColor: attempt.scorePercent >= 60 ? theme.colors.success : theme.colors.warning }]}>
        <Text style={[theme.typography.caption, { color: theme.colors.textPrimary, fontFamily: 'Inter_700Bold' }]}>
          {attempt.scorePercent}%
        </Text>
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text numberOfLines={1} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
          {title ?? 'Practice session'}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
          {attempt.correctCount}/{attempt.totalCount} correct · {attempt.completedAt ? new Date(attempt.completedAt).toLocaleDateString() : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 32 },
  cardRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 18 },
  hubCard: { flex: 1, padding: 16, borderRadius: 16, borderWidth: 1 },
  hubIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  hubCta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 26, marginBottom: 12 },
  horizontalList: { paddingHorizontal: 20, gap: 10 },
  moduleCard: { width: 160, padding: 14, borderRadius: 14, borderWidth: 1 },
  statsRow: { flexDirection: 'row', marginHorizontal: 20, borderRadius: 16, padding: 16, justifyContent: 'space-around' },
  attemptRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  attemptScoreCircle: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
