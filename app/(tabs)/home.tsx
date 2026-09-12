import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { Tappable } from '@/components/Tappable';
import { CourseCard } from '@/components/CourseCard';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { getCourseAccessInfo, type CourseAccessInfo } from '@/utils/courseAccess';
import { resolvePromotionRoute } from '@/utils/promotionTarget';
import type { Category, Course, HomePromotion, UUID } from '@/types/entities';

/** How long each promotion shows before auto-advancing. Deliberately not
 * aggressive (was briefly 1s during early design — 4-5s is the minimum for
 * a banner to actually be readable). Named + exported so it's easy to tune. */
export const PROMO_AUTOPLAY_INTERVAL_MS = 4500;
const PROMO_CARD_WIDTH = 220;
const PROMO_CARD_GAP = 10;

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

  const { data, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return undefined;
    const [inProgress, categories, promotions, allCourses, recommendations, instructors, upcomingTests] = await Promise.all([
      services.progress.listInProgressCourses(user.id),
      services.taxonomy.listCategories(),
      services.promotion.listHomePromotions(),
      services.course.listCourses({ sort: 'popular' }),
      services.recommendation.recommendForUser(user.id),
      services.instructor.listInstructors(),
      services.test.listUpcomingTests(),
    ]);
    const coursesById = new Map(allCourses.map((c) => [c.id, c]));
    const instructorNameById = new Map(instructors.map((i) => [i.id, i.name]));
    const continueLearning = inProgress
      .map((summary) => ({ summary, course: coursesById.get(summary.courseId) }))
      .filter((x): x is { summary: (typeof inProgress)[number]; course: Course } => !!x.course)[0];
    const recommendedCourses = recommendations
      .map((r) => coursesById.get(r.courseId))
      .filter((c): c is Course => !!c)
      .slice(0, 8);
    const accessEntries = await Promise.all(
      recommendedCourses.map(async (c) => [c.id, await getCourseAccessInfo(user.id, c)] as [UUID, CourseAccessInfo]),
    );
    const accessByCourseId = new Map(accessEntries);
    return { continueLearning, categories, promotions, recommendedCourses, instructorNameById, accessByCourseId, upcomingTestCount: upcomingTests.length };
  }, [user?.id]);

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

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>{t(greetingKey)}</Text>
            <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary }]}>{user?.name.split(' ')[0]}</Text>
          </View>
          <View style={styles.headerRight}>
            {(user?.streak.currentStreakDays ?? 0) > 0 ? (
              <View style={styles.streakPill}>
                <Text style={{ fontSize: 15 }}>🔥</Text>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                  {user?.streak.currentStreakDays}
                </Text>
              </View>
            ) : null}
            <Tappable onPress={() => router.push('/(tabs)/profile')}>
              {user?.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
              ) : (
                <Ionicons name="person-circle-outline" size={40} color={theme.colors.textSecondary} />
              )}
            </Tappable>
          </View>
        </View>

        {(data?.promotions.length ?? 0) > 0 ? (
          <>
            <SectionHeader title="Featured" />
            <PromotionCarousel promotions={data!.promotions} />
          </>
        ) : null}

        <View style={styles.quickActionsRow}>
          <QuickAction icon="layers-outline" label="Solve QBank" onPress={() => router.push('/qbank')} />
          <QuickAction
            icon="document-text-outline"
            label={data?.upcomingTestCount ? `${data.upcomingTestCount} Upcoming Test${data.upcomingTestCount === 1 ? '' : 's'}` : 'Upcoming Tests'}
            onPress={() => router.push('/tests')}
          />
          <QuickAction icon="add-circle-outline" label="Custom Module" onPress={() => router.push('/custom-module/create')} />
        </View>

        {data?.continueLearning ? (
          <Tappable
            onPress={() => router.push(`/course/${data.continueLearning!.course.id}`)}
            style={[styles.continueCard, { backgroundColor: theme.colors.surfaceSunken }]}
          >
            <Image source={{ uri: data.continueLearning.course.thumbnailUrl }} style={styles.continueThumb} />
            <View style={styles.continueScrim} />
            <View style={styles.continueBody}>
              <Text style={[theme.typography.overline, { color: theme.colors.brandOn, opacity: 0.75 }]}>
                {t('home.continueLearning')}
              </Text>
              <Text numberOfLines={2} style={[theme.typography.h1, { color: '#fff', marginTop: 3 }]}>
                {data.continueLearning.course.title}
              </Text>
              <View style={styles.progressRow}>
                <View style={styles.progressTrack}>
                  <View
                    style={[styles.progressFill, { width: `${data.continueLearning.summary.percentComplete}%`, backgroundColor: theme.colors.brand }]}
                  />
                </View>
                <Text style={[theme.typography.caption, { color: '#fff', opacity: 0.85 }]}>
                  {data.continueLearning.summary.percentComplete}%
                </Text>
              </View>
            </View>
          </Tappable>
        ) : null}

        <SectionHeader title={t('home.categories')} />
        <FlatList
          horizontal
          data={data?.categories ?? []}
          keyExtractor={(c) => c.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
          renderItem={({ item }) => <CategoryPill category={item} />}
        />

        {(data?.recommendedCourses.length ?? 0) > 0 ? (
          <>
            <SectionHeader title={t('home.recommendedForYou')} />
            <FlatList
              horizontal
              data={data?.recommendedCourses ?? []}
              keyExtractor={(c) => c.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
              renderItem={({ item }) => (
                <CourseCard
                  course={item}
                  width={200}
                  instructorName={data?.instructorNameById.get(item.instructorId)}
                  access={data?.accessByCourseId.get(item.id)}
                />
              )}
            />
          </>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

function SectionHeader({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginTop: 26, marginBottom: 12, paddingHorizontal: 20 }]}>
      {title}
    </Text>
  );
}

function CategoryPill({ category }: { category: Category }) {
  const theme = useTheme();
  return (
    <Tappable
      style={[styles.categoryPill, { backgroundColor: theme.colors.brandMuted }]}
      onPress={() => router.push({ pathname: '/(tabs)/courses', params: { categoryId: category.id } })}
    >
      <Ionicons name={category.icon as keyof typeof Ionicons.glyphMap} size={16} color={theme.colors.brand} />
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand }]}>{category.name}</Text>
    </Tappable>
  );
}

function QuickAction({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Tappable onPress={onPress} style={[styles.quickAction, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <Ionicons name={icon} size={20} color={theme.colors.brand} />
      <Text numberOfLines={2} style={[theme.typography.caption, { color: theme.colors.textPrimary, marginTop: 6, textAlign: 'center' }]}>
        {label}
      </Text>
    </Tappable>
  );
}

function PromotionCarousel({ promotions }: { promotions: HomePromotion[] }) {
  const theme = useTheme();
  const listRef = useRef<FlatList<HomePromotion>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (promotions.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % promotions.length;
        listRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, PROMO_AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [promotions.length]);

  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / (PROMO_CARD_WIDTH + PROMO_CARD_GAP));
    setActiveIndex(Math.max(0, Math.min(index, promotions.length - 1)));
  };

  return (
    <>
      <FlatList
        ref={listRef}
        horizontal
        data={promotions}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
        snapToInterval={PROMO_CARD_WIDTH + PROMO_CARD_GAP}
        decelerationRate="fast"
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: PROMO_CARD_WIDTH + PROMO_CARD_GAP,
          offset: (PROMO_CARD_WIDTH + PROMO_CARD_GAP) * index,
          index,
        })}
        renderItem={({ item }) => <PromotionCard promotion={item} />}
      />
      {promotions.length > 1 ? (
        <View style={styles.dotsRow}>
          {promotions.map((p, i) => (
            <View
              key={p.id}
              style={[styles.dot, { backgroundColor: i === activeIndex ? theme.colors.brand : theme.colors.border }]}
            />
          ))}
        </View>
      ) : null}
    </>
  );
}

function PromotionCard({ promotion }: { promotion: HomePromotion }) {
  const theme = useTheme();
  return (
    <Tappable
      onPress={() => {
        const route = resolvePromotionRoute(promotion);
        if (route) router.push(route);
      }}
      style={[styles.promoCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.md }]}
    >
      <Image source={{ uri: promotion.imageUrl }} style={styles.promoImage} />
      <View style={{ padding: 10 }}>
        <Text numberOfLines={2} style={[{ fontFamily: theme.typography.h2.fontFamily, fontSize: 15 }, { color: theme.colors.textPrimary }]}>
          {promotion.title}
        </Text>
        <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 3 }]}>
          {promotion.subtitle}
        </Text>
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  streakPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  quickActionsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 16 },
  quickAction: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1 },
  continueCard: { marginHorizontal: 20, marginTop: 20, borderRadius: 20, borderTopLeftRadius: 32, overflow: 'hidden', height: 150 },
  continueThumb: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, resizeMode: 'cover' },
  continueScrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,31,27,0.55)' },
  continueBody: { flex: 1, justifyContent: 'flex-end', padding: 18 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  progressTrack: { flex: 1, height: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  horizontalList: { paddingHorizontal: 20, gap: 10 },
  categoryPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
  promoCard: { width: 220, borderWidth: StyleSheet.hairlineWidth * 2, overflow: 'hidden' },
  promoImage: { width: '100%', height: 100 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
