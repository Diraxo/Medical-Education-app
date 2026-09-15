import React, { useState } from 'react';
import { FlatList, LayoutChangeEvent, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CourseCard } from '@/components/CourseCard';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData, useRefetchOnFocus } from '@/hooks/useAsyncData';
import { services } from '@/services';
import type { Course } from '@/types/entities';

type SectionKey = 'inProgress' | 'completed';

/**
 * My Learning shows ONLY courses the student has enrolled in/purchased —
 * never the full catalog. Ownership is derived from EnrollmentRepository,
 * never filtered visually from the Courses catalog list.
 */
export default function MyLearning() {
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [section, setSection] = useState<SectionKey>('inProgress');
  const [tabLayouts, setTabLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const indicatorX = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return undefined;
    const [enrollments, inProgressSummaries, allCourses] = await Promise.all([
      services.enrollment.listEnrollments(user.id),
      services.progress.listInProgressCourses(user.id),
      services.course.listCourses(),
    ]);
    const coursesById = new Map(allCourses.map((c) => [c.id, c]));
    const activeEnrollments = enrollments.filter((e) => e.status === 'active');
    const inProgressCourseIds = new Set(inProgressSummaries.map((s) => s.courseId));
    const progressByCourseId = new Map(inProgressSummaries.map((s) => [s.courseId, s.percentComplete]));

    const inProgress: Course[] = activeEnrollments
      .map((e) => coursesById.get(e.courseId))
      .filter((c): c is Course => !!c && inProgressCourseIds.has(c.id));

    const completed: Course[] = activeEnrollments
      .map((e) => coursesById.get(e.courseId))
      .filter((c): c is Course => !!c && !inProgressCourseIds.has(c.id));

    return { inProgress, completed, progressByCourseId, hasAnyEnrollment: activeEnrollments.length > 0 };
  }, [user?.id]);
  useRefetchOnFocus(refetch);

  const sections: { key: SectionKey; label: string; courses: Course[] }[] = [
    { key: 'inProgress', label: t('myLearning.inProgress'), courses: data?.inProgress ?? [] },
    { key: 'completed', label: t('myLearning.completed'), courses: data?.completed ?? [] },
  ];
  const active = sections.find((s) => s.key === section)!;

  const handleTabLayout = (key: SectionKey) => (e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    setTabLayouts((prev) => {
      const next = { ...prev, [key]: { x, width } };
      if (key === section) {
        indicatorX.value = withTiming(x, { duration: 220 });
        indicatorWidth.value = withTiming(width, { duration: 220 });
      }
      return next;
    });
  };

  const selectSection = (key: SectionKey) => {
    setSection(key);
    const layout = tabLayouts[key];
    if (layout) {
      indicatorX.value = withTiming(layout.x, { duration: 220 });
      indicatorWidth.value = withTiming(layout.width, { duration: 220 });
    }
  };

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: indicatorWidth.value,
  }));

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error) return (<ScreenContainer><ErrorState message={error.message} onRetry={refetch} /></ScreenContainer>);

  if (!data?.hasAnyEnrollment) {
    return (
      <ScreenContainer>
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, paddingHorizontal: 20, marginBottom: 16 }]}>
          {t('nav.myLearning')}
        </Text>
        <View style={styles.emptyWrap}>
          <View style={[styles.emptyIconWrap, { backgroundColor: theme.colors.brandMuted }]}>
            <Ionicons name="play-circle-outline" size={36} color={theme.colors.brand} />
          </View>
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginTop: 16, textAlign: 'center' }]}>
            {t('myLearning.emptyTitle')}
          </Text>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 6, textAlign: 'center' }]}>
            {t('myLearning.emptyBody')}
          </Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/courses')} style={[styles.exploreButton, { backgroundColor: theme.colors.brand }]}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>{t('myLearning.exploreCourses')}</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, paddingHorizontal: 20, marginBottom: 12 }]}>
        {t('nav.myLearning')}
      </Text>
      <View>
        <View style={styles.tabRow}>
          {sections.map((s) => (
            <TouchableOpacity key={s.key} onLayout={handleTabLayout(s.key)} onPress={() => selectSection(s.key)} style={styles.tabItem}>
              <Text style={{ color: s.key === section ? theme.colors.brand : theme.colors.textSecondary, fontFamily: s.key === section ? 'Inter_600SemiBold' : 'Inter_500Medium', fontSize: 14 }}>
                {s.label} ({s.courses.length})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={[styles.tabTrack, { backgroundColor: theme.colors.border }]}>
          <Animated.View style={[styles.tabIndicator, { backgroundColor: theme.colors.brand }, indicatorStyle]} />
        </View>
      </View>

      {active.courses.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Ionicons name={section === 'inProgress' ? 'play-circle-outline' : 'checkmark-done-circle-outline'} size={32} color={theme.colors.textSecondary} />
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginTop: 12 }]}>
            {section === 'inProgress' ? 'Nothing in progress' : 'No completed courses yet'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={active.courses}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={{ marginBottom: 14 }}>
              <CourseCard
                course={item}
                progressPercent={section === 'inProgress' ? data?.progressByCourseId.get(item.id) : 100}
              />
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 4, gap: 24 },
  tabItem: { paddingBottom: 12 },
  tabTrack: { height: 2, marginHorizontal: 20 },
  tabIndicator: { height: 2, borderRadius: 999 },
  listContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingTop: 20 },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  exploreButton: { marginTop: 20, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999 },
});
