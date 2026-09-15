import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { PromotionCarousel } from '@/components/PromotionCarousel';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData, useRefetchOnFocus } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { getCourseAccessInfo, type CourseAccessInfo } from '@/utils/courseAccess';
import { applyDiscount } from '@/utils/pricing';
import type { Course, DualPrice, UUID } from '@/types/entities';
import {
  CategoryRail,
  ContinueLearningCard,
  HomeHeader,
  LearningSummaryCard,
  QuestionOfTheDayCard,
  QuickActionsRow,
  RecommendationRail,
  SectionHeader,
  UpcomingTestCard,
  type ContinueLearningItem,
  type HomeViewModel,
  type QuestionOfDayViewModel,
} from '@/features/home';

function useGreetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return 'home.greetingMorning' as const;
  if (hour < 18) return 'home.greetingAfternoon' as const;
  return 'home.greetingEvening' as const;
}

export default function Home() {
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const greetingKey = useGreetingKey();

  const { data, loading, error, refetch } = useAsyncData<HomeViewModel | undefined>(async () => {
    if (!user) return undefined;

    const [
      inProgress,
      categories,
      promotions,
      activeDiscounts,
      allCourses,
      recommendations,
      instructors,
      upcomingTests,
      enrollments,
      purchases,
      streak,
      learningSummary,
      activeQuestionOfDay,
    ] = await Promise.all([
      services.progress.listInProgressCourses(user.id),
      services.taxonomy.listCategories(),
      services.promotion.listHomePromotions(),
      services.promotion.listActiveDiscounts(),
      services.course.listCourses({ sort: 'popular' }),
      services.recommendation.recommendForUser(user.id),
      services.instructor.listInstructors(),
      services.test.listUpcomingTests(),
      services.enrollment.listEnrollments(user.id),
      services.purchase.listPurchases(user.id),
      services.streak.getStreakSummary(user.id),
      services.learningSummary.getWeeklySummary(user.id),
      services.questionOfDay.getActiveQuestionOfTheDay(),
    ]);

    const coursesById = new Map(allCourses.map((c) => [c.id, c]));
    const instructorNameById = new Map(instructors.map((i) => [i.id, i.name]));
    const discountsById = new Map(activeDiscounts.map((d) => [d.id, d]));

    /**
     * A promo banner shows a real strike-through price only when it targets
     * a course and carries a discount that resolves against that course's
     * actual price — never an invented number. Bundles/instructors/etc. get
     * no price row, since Discount only ever prices individual courses.
     */
    const promoPricingById = new Map<UUID, { original: DualPrice; discounted: DualPrice }>();
    for (const promo of promotions) {
      if (promo.targetType !== 'course' || !promo.targetId || !promo.discountId) continue;
      const course = coursesById.get(promo.targetId);
      const discount = discountsById.get(promo.discountId);
      if (!course || !discount) continue;
      promoPricingById.set(promo.id, { original: course.pricing.price, discounted: applyDiscount(course.pricing.price, discount) });
    }

    const continueLearning = inProgress
      .map((summary) => ({ summary, course: coursesById.get(summary.courseId) }))
      .filter((x): x is ContinueLearningItem => !!x.course)[0];

    const recommendedCourses = recommendations
      .map((r) => coursesById.get(r.courseId))
      .filter((c): c is Course => !!c)
      .slice(0, 8);
    const accessEntries = await Promise.all(
      recommendedCourses.map(async (c) => [c.id, await getCourseAccessInfo(user.id, c)] as [UUID, CourseAccessInfo]),
    );
    const accessByCourseId = new Map(accessEntries);

    let questionOfDay: QuestionOfDayViewModel | undefined;
    if (activeQuestionOfDay) {
      const [question, choices, existingAttempt] = await Promise.all([
        services.question.getQuestion(activeQuestionOfDay.questionId),
        services.question.listChoicesForQuestion(activeQuestionOfDay.questionId),
        services.questionOfDay.getAttemptForToday(user.id, activeQuestionOfDay.id),
      ]);
      if (question) {
        questionOfDay = { questionOfDay: activeQuestionOfDay, question, choices, existingAttempt };
      }
    }

    return {
      isNewUser: enrollments.length === 0 && purchases.length === 0,
      continueLearning,
      categories,
      promotions,
      promoPricingById,
      recommendedCourses,
      instructorNameById,
      accessByCourseId,
      upcomingTest: upcomingTests[0],
      streak,
      learningSummary,
      questionOfDay,
    };
  }, [user?.id]);
  useRefetchOnFocus(refetch);

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState />
      </ScreenContainer>
    );
  }
  if (error) {
    return (
      <ScreenContainer>
        <ErrorState message={error.message} onRetry={refetch} />
      </ScreenContainer>
    );
  }

  const upcomingTestCount = data?.upcomingTest ? 1 : 0;

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <HomeHeader
          greetingKey={greetingKey}
          firstName={user?.name.split(' ')[0] ?? ''}
          avatarUrl={user?.avatarUrl}
          streakDays={data?.streak?.currentStreakDays ?? 0}
        />

        {(data?.promotions.length ?? 0) > 0 ? (
          <>
            <SectionHeader title={t('home.featured')} />
            <PromotionCarousel promotions={data!.promotions} pricingByPromotionId={data!.promoPricingById} />
          </>
        ) : null}

        <QuickActionsRow upcomingTestCount={upcomingTestCount} />

        {data && !data.isNewUser ? (
          <>
            {data.continueLearning ? <ContinueLearningCard item={data.continueLearning} /> : null}
            {data.questionOfDay ? <QuestionOfTheDayCard userId={user!.id} viewModel={data.questionOfDay} /> : null}
            {data.learningSummary ? <LearningSummaryCard summary={data.learningSummary} /> : null}
            {data.upcomingTest ? <UpcomingTestCard test={data.upcomingTest} /> : null}
            <RecommendationRail
              courses={data.recommendedCourses}
              instructorNameById={data.instructorNameById}
              accessByCourseId={data.accessByCourseId}
            />
            <CategoryRail categories={data.categories} />
          </>
        ) : null}

        {data && data.isNewUser ? (
          <>
            <View style={[styles.startPrompt, { backgroundColor: theme.colors.brandMuted }]}>
              <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
                {t('home.startLearningPromptTitle')}
              </Text>
              <Tappable
                onPress={() => router.push('/(tabs)/courses')}
                style={[styles.exploreButton, { backgroundColor: theme.colors.brand }]}
              >
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
                  {t('myLearning.exploreCourses')}
                </Text>
              </Tappable>
            </View>
            {data.questionOfDay ? <QuestionOfTheDayCard userId={user!.id} viewModel={data.questionOfDay} /> : null}
            <CategoryRail categories={data.categories} />
            <RecommendationRail
              courses={data.recommendedCourses}
              instructorNameById={data.instructorNameById}
              accessByCourseId={data.accessByCourseId}
            />
            {data.upcomingTest ? <UpcomingTestCard test={data.upcomingTest} /> : null}
          </>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 32 },
  startPrompt: { marginHorizontal: 20, marginTop: 20, padding: 20, borderRadius: 20, alignItems: 'flex-start' },
  exploreButton: { marginTop: 14, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 999 },
});
