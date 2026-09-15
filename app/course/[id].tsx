import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BottomActionBar } from '@/components/BottomActionBar';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { ModuleAccordion } from '@/components/ModuleAccordion';
import { CourseCard } from '@/components/CourseCard';
import { PriceTag } from '@/components/PriceTag';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { getCourseAccessInfo, type CourseAccessInfo } from '@/utils/courseAccess';
import type { Lesson, Subject, UUID } from '@/types/entities';

const DEFAULT_FOOTER_HEIGHT = 96;

export default function CourseDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const [footerHeight, setFooterHeight] = useState(DEFAULT_FOOTER_HEIGHT);
  const [ctaBusy, setCtaBusy] = useState(false);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const course = await services.course.getCourse(id);
    if (!course) return undefined;
    const [instructor, modules, isEnrolled, progress, reviews, related, subjects, access] = await Promise.all([
      services.instructor.getInstructor(course.instructorId),
      services.course.listModules(course.id),
      user ? services.enrollment.isEnrolled(user.id, course.id) : Promise.resolve(false),
      user ? services.progress.getCourseProgressSummary(user.id, course.id) : Promise.resolve(undefined),
      services.course.listReviews(course.id),
      services.course.listRelatedCourses(course.id),
      services.subject.listSubjectsForCourse(course.id),
      getCourseAccessInfo(user?.id, course),
    ]);
    const modulesWithLessons = await Promise.all(
      modules.map(async (m) => ({ module: m, lessons: await services.course.listLessons(m.id) })),
    );
    const allLessons = modulesWithLessons.flatMap((m) => m.lessons);
    const completedLessonIds = new Set<string>();
    if (user) {
      const results = await Promise.all(allLessons.map((l) => services.progress.getLessonProgress(user.id, l.id)));
      results.forEach((p) => {
        if (p?.completed) completedLessonIds.add(p.lessonId);
      });
    }
    const relatedAccessEntries = await Promise.all(
      related.map(async (r) => [r.id, await getCourseAccessInfo(user?.id, r)] as [UUID, CourseAccessInfo]),
    );
    return {
      course,
      instructor,
      modulesWithLessons,
      isEnrolled,
      progress,
      reviews,
      related,
      relatedAccessByCourseId: new Map(relatedAccessEntries),
      completedLessonIds,
      subjects,
      access,
    };
  }, [id, user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Course not found'} onRetry={refetch} /></ScreenContainer>);

  const { course, instructor, modulesWithLessons, isEnrolled, progress, reviews, related, relatedAccessByCourseId, completedLessonIds, subjects, access } = data;
  const isCompleted = !!progress && progress.totalLessonCount > 0 && progress.completedLessonCount === progress.totalLessonCount;

  const ctaLabel = !access.hasAccess
    ? t('course.purchaseCourse')
    : isCompleted
      ? t('course.review')
      : access.hasStarted
        ? t('course.continue')
        : t('course.startLearning');

  const isLessonLocked = (lesson: Lesson) => !access.hasAccess && !lesson.isPreview;
  const isLessonComplete = (lesson: Lesson) => completedLessonIds.has(lesson.id);

  const handleCta = async () => {
    if (!user || ctaBusy) return;
    if (!access.hasAccess) {
      setCtaBusy(true);
      try {
        await services.enrollment.purchaseCourse(user.id, course.id);
        refetch();
      } finally {
        setCtaBusy(false);
      }
      return;
    }
    if (!isEnrolled) {
      setCtaBusy(true);
      try {
        await services.enrollment.enroll(user.id, course.id);
        refetch();
      } finally {
        setCtaBusy(false);
      }
      return;
    }
    const allLessons = modulesWithLessons.flatMap((m) => m.lessons);
    const targetLessonId = progress?.lastLessonId ?? allLessons[0]?.id;
    if (targetLessonId) router.push(`/learn/${targetLessonId}`);
  };

  return (
    <ScreenContainer edges={['left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrap}>
          <Image source={{ uri: course.thumbnailUrl }} style={styles.hero} />
          <View style={styles.heroScrim} />
          <TouchableOpacity onPress={() => router.back()} style={[styles.backButton, { top: insets.top + 12, backgroundColor: 'rgba(15,31,27,0.55)' }]}>
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={[styles.body, { paddingBottom: footerHeight + 24 }]}>
          <View style={styles.titleRow}>
            <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, flex: 1 }]}>{course.title}</Text>
            <AccessPill access={access} theme={theme} />
          </View>
          <Text style={[theme.typography.bodyLg, { color: theme.colors.textSecondary, marginTop: 6 }]}>{course.subtitle}</Text>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="star" size={14} color={theme.colors.gold} />
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                {course.stats.rating.toFixed(1)} ({course.stats.ratingCount})
              </Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="people-outline" size={14} color={theme.colors.textSecondary} />
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>{course.stats.studentCount.toLocaleString()}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={theme.colors.textSecondary} />
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>{Math.round(course.stats.totalDurationMinutes / 60)}h</Text>
            </View>
          </View>

          {instructor ? (
            <Tappable onPress={() => router.push(`/instructor/${instructor.id}`)} style={styles.instructorRow}>
              <Image source={{ uri: instructor.avatarUrl }} style={styles.instructorAvatar} />
              <View>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>{t('course.instructor')}</Text>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand }]}>{instructor.name}</Text>
              </View>
            </Tappable>
          ) : null}

          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 8 }]}>About this course</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textPrimary, lineHeight: 21 }]}>{course.description}</Text>

          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 10 }]}>What you'll learn</Text>
          {course.learningOutcomes.map((outcome, i) => (
            <View key={i} style={styles.outcomeRow}>
              <Ionicons name="checkmark" size={16} color={theme.colors.brand} />
              <Text style={[theme.typography.body, { color: theme.colors.textPrimary, flex: 1 }]}>{outcome}</Text>
            </View>
          ))}

          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 4 }]}>{t('course.curriculum')}</Text>
          <View style={{ marginTop: 8 }}>
            {modulesWithLessons.map(({ module, lessons }, i) => (
              <ModuleAccordion
                key={module.id}
                module={module}
                lessons={lessons}
                index={i}
                defaultOpen={i === 0}
                isLessonLocked={isLessonLocked}
                isLessonComplete={isLessonComplete}
                onPressLesson={(lesson) => {
                  if (isLessonLocked(lesson)) return;
                  router.push(`/learn/${lesson.id}`);
                }}
              />
            ))}
          </View>

          {subjects.length > 0 ? (
            <>
              <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 10 }]}>
                Subjects in this course
              </Text>
              {subjects.map((subject: Subject) => (
                <Tappable
                  key={subject.id}
                  onPress={() => router.push(`/subject/${subject.id}`)}
                  style={[styles.subjectRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                >
                  <Ionicons name={(subject.icon as keyof typeof Ionicons.glyphMap) ?? 'book-outline'} size={18} color={theme.colors.brand} />
                  <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, flex: 1, marginLeft: 10 }]}>
                    {subject.name}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
                </Tappable>
              ))}
            </>
          ) : null}

          {reviews.length > 0 ? (
            <>
              <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 10 }]}>
                {t('course.reviews')} ({reviews.length})
              </Text>
              {reviews.slice(0, 3).map((review) => (
                <View key={review.id} style={[styles.reviewCard, { borderColor: theme.colors.border }]}>
                  <View style={styles.reviewStars}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Ionicons key={i} name={i < review.rating ? 'star' : 'star-outline'} size={13} color={theme.colors.gold} />
                    ))}
                    {review.isVerifiedEnrollment ? (
                      <Text style={[theme.typography.caption, { color: theme.colors.success, marginLeft: 6 }]}>Verified</Text>
                    ) : null}
                  </View>
                  <Text style={[theme.typography.body, { color: theme.colors.textPrimary, marginTop: 6 }]}>{review.body}</Text>
                </View>
              ))}
            </>
          ) : null}

          {related.length > 0 ? (
            <>
              <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 12 }]}>{t('course.related')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                {related.map((r) => (
                  <CourseCard key={r.id} course={r} width={180} access={relatedAccessByCourseId.get(r.id)} />
                ))}
              </ScrollView>
            </>
          ) : null}
        </View>
      </ScrollView>

      <BottomActionBar floating style={styles.ctaBar} onHeightChange={setFooterHeight}>
        <View style={styles.ctaTextBlock}>
          {access.hasAccess ? (
            <>
              <Text style={[theme.typography.overline, { color: access.isFree ? theme.colors.brand : theme.colors.success }]}>
                {access.isFree ? t('course.badgeFree') : t('course.badgeOwned')}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
                {isCompleted ? t('course.completedStatus') : access.hasStarted ? t('course.inProgress') : t('course.notStartedYet')}
              </Text>
            </>
          ) : (
            <PriceTag price={access.price ?? course.pricing.price} />
          )}
        </View>
        <TouchableOpacity
          onPress={handleCta}
          disabled={ctaBusy}
          style={[styles.ctaButton, { backgroundColor: theme.colors.brand, opacity: ctaBusy ? 0.6 : 1 }]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
            {ctaBusy ? '…' : ctaLabel}
          </Text>
        </TouchableOpacity>
      </BottomActionBar>
    </ScreenContainer>
  );
}

function AccessPill({ access, theme }: { access: CourseAccessInfo; theme: ReturnType<typeof useTheme> }) {
  const { t } = useTranslation();
  const tone =
    access.badge === 'FREE'
      ? { bg: theme.colors.brandMuted, fg: theme.colors.brand }
      : access.badge === 'OWNED' || access.badge === 'CONTINUE'
        ? { bg: theme.colors.success + '1F', fg: theme.colors.success }
        : { bg: theme.colors.surfaceSunken, fg: theme.colors.textSecondary };
  const label =
    access.badge === 'FREE'
      ? t('course.badgeFree')
      : access.badge === 'CONTINUE'
        ? t('course.badgeContinue')
        : access.badge === 'OWNED'
          ? t('course.badgeOwned')
          : t('course.purchaseCourse');
  return (
    <View style={[styles.accessPill, { backgroundColor: tone.bg }]}>
      <Text style={[styles.accessPillText, { color: tone.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: { position: 'relative' },
  hero: { width: '100%', height: 240 },
  heroScrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 60, backgroundColor: 'rgba(15,31,27,0.15)' },
  backButton: { position: 'absolute', top: 12, left: 12, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  accessPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, marginTop: 4 },
  accessPillText: { fontSize: 10.5, fontFamily: 'Inter_700Bold', letterSpacing: 0.3, textTransform: 'uppercase' },
  metaRow: { flexDirection: 'row', gap: 16, marginTop: 14 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  instructorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 },
  instructorAvatar: { width: 40, height: 40, borderRadius: 20 },
  outcomeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  subjectRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  reviewCard: { borderTopWidth: StyleSheet.hairlineWidth * 2, paddingVertical: 12 },
  reviewStars: { flexDirection: 'row', alignItems: 'center' },
  ctaBar: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ctaTextBlock: { flex: 1 },
  ctaButton: { paddingVertical: 16, paddingHorizontal: 28, borderRadius: 999, alignItems: 'center' },
});
