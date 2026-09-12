import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState, EmptyState } from '@/components/StateViews';
import { Tappable } from '@/components/Tappable';
import { PriceTag } from '@/components/PriceTag';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { getTestAccessInfo } from '@/utils/testAccess';
import type { PricedItemAccessInfo } from '@/utils/access';
import type { ExamCategory, Test, TestAttempt, UUID } from '@/types/entities';

type ComputedStatus = 'live' | 'upcoming' | 'attempted' | 'missed' | 'available';

const TYPE_LABEL: Record<Test['type'], string> = {
  video_based: 'Video Based Test',
  predictive: 'Predictor',
  practice: 'Practice',
  mock: 'Mock Test',
  live: 'Live Test',
};

function computeStatus(test: Test, attempts: TestAttempt[]): ComputedStatus {
  const attempted = attempts.some((a) => a.testId === test.id);
  if (attempted) return 'attempted';
  const now = Date.now();
  if (test.scheduledStartAt && test.scheduledEndAt) {
    const start = new Date(test.scheduledStartAt).getTime();
    const end = new Date(test.scheduledEndAt).getTime();
    if (now < start) return 'upcoming';
    if (now >= start && now <= end) return 'live';
    if (now > end) return 'missed';
  }
  return 'available';
}

const STATUS_META: Record<ComputedStatus, { label: string; color: (t: ReturnType<typeof useTheme>) => string }> = {
  live: { label: 'Live', color: (t) => t.colors.danger },
  upcoming: { label: 'Upcoming', color: (t) => t.colors.warning },
  attempted: { label: 'Attempted', color: (t) => t.colors.success },
  missed: { label: 'Missed', color: (t) => t.colors.textSecondary },
  available: { label: 'Available', color: (t) => t.colors.brand },
};

export default function TestsScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const [examCategoryId, setExamCategoryId] = useState<string | undefined>(undefined);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const [examCategories, tests, attempts] = await Promise.all([
      services.examCategory.listExamCategories(),
      services.test.listTests(),
      user ? services.test.listAttempts(user.id) : Promise.resolve([]),
    ]);
    const accessEntries = await Promise.all(
      tests.map(async (test) => [test.id, await getTestAccessInfo(user?.id, test)] as [UUID, PricedItemAccessInfo]),
    );
    const accessByTestId = new Map(accessEntries);
    return { examCategories, tests, attempts, accessByTestId };
  }, [user?.id]);

  const filteredTests = useMemo(() => {
    if (!data) return [];
    return examCategoryId ? data.tests.filter((t) => t.examCategoryId === examCategoryId) : data.tests;
  }, [data, examCategoryId]);

  const sections = useMemo(() => {
    if (!data) return [];
    const withStatus = filteredTests.map((t) => ({ test: t, status: computeStatus(t, data.attempts) }));
    const order: ComputedStatus[] = ['live', 'upcoming', 'attempted', 'missed', 'available'];
    return order
      .map((status) => ({ status, tests: withStatus.filter((x) => x.status === status).map((x) => x.test) }))
      .filter((s) => s.tests.length > 0);
  }, [data, filteredTests]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message} onRetry={refetch} /></ScreenContainer>);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]}>Tests</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.examRow}>
        <ExamChip label="All" active={!examCategoryId} onPress={() => setExamCategoryId(undefined)} />
        {data.examCategories.map((e: ExamCategory) => (
          <ExamChip key={e.id} label={e.name} active={examCategoryId === e.id} onPress={() => setExamCategoryId(examCategoryId === e.id ? undefined : e.id)} />
        ))}
      </ScrollView>

      {sections.length === 0 ? (
        <EmptyState icon="document-text-outline" title="No tests available" body="Check back soon for new tests." />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {sections.map((section) => (
            <View key={section.status} style={{ marginBottom: 20 }}>
              <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 10 }]}>
                {STATUS_META[section.status].label}
              </Text>
              {section.tests.map((test) => (
                <TestCard key={test.id} test={test} status={section.status} theme={theme} access={data.accessByTestId.get(test.id)} />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

function ExamChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.examChip, { backgroundColor: active ? theme.colors.brand : theme.colors.surface, borderColor: active ? theme.colors.brand : theme.colors.border }]}
    >
      <Text style={{ color: active ? theme.colors.brandOn : theme.colors.textPrimary, fontFamily: 'Inter_500Medium', fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

function TestCard({
  test,
  status,
  theme,
  access,
}: {
  test: Test;
  status: ComputedStatus;
  theme: ReturnType<typeof useTheme>;
  access?: PricedItemAccessInfo;
}) {
  const meta = STATUS_META[status];
  return (
    <Tappable
      onPress={() => router.push(`/tests/${test.id}`)}
      style={[styles.testCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <View style={{ flex: 1 }}>
        <View style={styles.testCardTop}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, flex: 1 }]} numberOfLines={1}>
            {test.title}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: meta.color(theme) + '22' }]}>
            <Text style={[theme.typography.caption, { color: meta.color(theme) }]}>{meta.label}</Text>
          </View>
        </View>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
          {TYPE_LABEL[test.type]} · {test.questionIds.length} Questions · {Math.round(test.durationSeconds / 60)} Mins
        </Text>
        {test.scheduledStartAt ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
            {new Date(test.scheduledStartAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </Text>
        ) : null}
        {access && !access.hasAccess && access.price ? <PriceTag price={access.price} size="sm" /> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 8 },
  examRow: { paddingHorizontal: 20, gap: 8, paddingBottom: 14 },
  examChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  testCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  testCardTop: { flexDirection: 'row', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, marginLeft: 8 },
});
