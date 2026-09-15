import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Image, type NativeScrollEvent, type NativeSyntheticEvent, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';
import { palette } from '@/theme/tokens';
import { resolvePromotionRoute } from '@/utils/promotionTarget';
import type { DualPrice, HomePromotion, HomePromotionType, PromotionTargetType, UUID } from '@/types/entities';
import { PriceTag } from './PriceTag';
import { Tappable } from './Tappable';

/**
 * How long each promotion shows before auto-advancing. Deliberately not
 * aggressive (was briefly 1s during early design — 4-5s is the minimum for
 * a banner to actually be readable). Named + exported so it's easy to tune.
 */
export const PROMO_AUTOPLAY_INTERVAL_MS = 4500;
const SCREEN_PADDING = 20;
const BANNER_HEIGHT = 180;

/**
 * Promotions are content-first: title/subtitle/type/imageUrl already carry
 * everything a promo needs, so the card composes a real marketing layout
 * (badge, headline, CTA, framed photo) over a brand gradient instead of
 * trusting an admin-uploaded creative to already look designed — arbitrary
 * source photos (a plain headshot, a course thumbnail) still read as a
 * professional banner this way. Fixed height (rather than deriving it from
 * each image's aspect ratio) also avoids FlatList reflow/jank as the
 * visible item changes on every swipe.
 */
interface PromotionCarouselProps {
  promotions: HomePromotion[];
  /** Resolved course price for any promo with an active discount — only set when it resolves against real course pricing. */
  pricingByPromotionId?: Map<UUID, { original: DualPrice; discounted: DualPrice }>;
}

export function PromotionCarousel({ promotions, pricingByPromotionId }: PromotionCarouselProps) {
  const theme = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const bannerWidth = windowWidth - SCREEN_PADDING * 2;
  const listRef = useRef<FlatList<HomePromotion>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const startAutoplay = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (promotions.length <= 1) return;
    intervalRef.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % promotions.length;
        listRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, PROMO_AUTOPLAY_INTERVAL_MS);
  }, [promotions.length]);

  useEffect(() => {
    startAutoplay();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [startAutoplay]);

  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / windowWidth);
    setActiveIndex(Math.max(0, Math.min(index, promotions.length - 1)));
    startAutoplay();
  };

  return (
    <>
      <FlatList
        ref={listRef}
        horizontal
        data={promotions}
        keyExtractor={(p) => p.id}
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        decelerationRate="fast"
        onScrollBeginDrag={() => {
          if (intervalRef.current) clearInterval(intervalRef.current);
        }}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({ length: windowWidth, offset: windowWidth * index, index })}
        renderItem={({ item }) => (
          <PromotionBanner promotion={item} pageWidth={windowWidth} bannerWidth={bannerWidth} pricing={pricingByPromotionId?.get(item.id)} />
        )}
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

const BADGE_BY_TYPE: Record<HomePromotionType, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  discount_campaign: { label: 'LIMITED OFFER', icon: 'pricetag' },
  special_offer: { label: 'SPECIAL OFFER', icon: 'flash' },
  new_course_announcement: { label: 'NEW', icon: 'sparkles' },
  featured_instructor: { label: 'FEATURED', icon: 'star' },
  featured_course: { label: 'FEATURED', icon: 'star' },
  promotional_banner: { label: 'PROMO', icon: 'megaphone' },
  learning_recommendation: { label: 'FOR YOU', icon: 'trending-up' },
  announcement: { label: 'ANNOUNCEMENT', icon: 'megaphone' },
};

const CTA_BY_TARGET: Record<PromotionTargetType, string | undefined> = {
  course: 'View course',
  subject: 'Explore subject',
  quiz: 'Start quiz',
  test: 'Start test',
  instructor: 'View profile',
  bundle: 'View bundle',
  none: undefined,
};

function PromotionBanner({
  promotion,
  pageWidth,
  bannerWidth,
  pricing,
}: {
  promotion: HomePromotion;
  pageWidth: number;
  bannerWidth: number;
  pricing?: { original: DualPrice; discounted: DualPrice };
}) {
  const theme = useTheme();
  const route = resolvePromotionRoute(promotion);
  const badge = BADGE_BY_TYPE[promotion.type];
  const ctaLabel = CTA_BY_TARGET[promotion.targetType];
  const gradientId = `promoBg-${promotion.id}`;

  return (
    <View style={{ width: pageWidth, height: BANNER_HEIGHT, paddingHorizontal: SCREEN_PADDING, justifyContent: 'center' }}>
      <Tappable
        disabled={!route}
        onPress={() => {
          if (route) router.push(route);
        }}
        style={[styles.banner, theme.shadow.card, { width: bannerWidth, height: BANNER_HEIGHT, borderRadius: theme.radius.xl }]}
      >
        <Svg width={bannerWidth} height={BANNER_HEIGHT} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={palette.brand700} />
              <Stop offset="1" stopColor={palette.brand500} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
          <Circle cx={bannerWidth * 0.82} cy={-18} r={80} fill="rgba(255,255,255,0.07)" />
          <Circle cx={bannerWidth * 0.18} cy={BANNER_HEIGHT + 26} r={64} fill="rgba(255,255,255,0.05)" />
        </Svg>

        <View style={styles.content}>
          <View style={styles.textCol}>
            <View style={styles.eyebrow}>
              <Ionicons name={badge.icon} size={11} color={palette.white} />
              <Text style={styles.eyebrowText}>{badge.label}</Text>
            </View>
            <Text style={[styles.title, { fontFamily: theme.typography.h1.fontFamily }]} numberOfLines={2}>
              {promotion.title}
            </Text>
            <Text style={styles.subtitle} numberOfLines={pricing ? 1 : 2}>
              {promotion.subtitle}
            </Text>
            {pricing ? (
              <PriceTag price={pricing.discounted} originalPrice={pricing.original} size="sm" tone="inverse" />
            ) : null}
            {ctaLabel ? (
              <View style={styles.cta}>
                <Text style={styles.ctaText}>{ctaLabel}</Text>
                <Ionicons name="arrow-forward" size={13} color={palette.brand700} />
              </View>
            ) : null}
          </View>

          <View style={styles.imageCol}>
            <View style={styles.avatarHalo} />
            <View style={styles.avatarRing}>
              <Image source={{ uri: promotion.imageUrl }} style={styles.avatar} />
            </View>
          </View>
        </View>
      </Tappable>
    </View>
  );
}

const AVATAR_SIZE = 84;

const styles = StyleSheet.create({
  banner: { alignSelf: 'center', overflow: 'hidden' },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 14, paddingVertical: 14 },
  textCol: { flex: 1, paddingRight: 12, gap: 5 },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  eyebrowText: { fontSize: 10, lineHeight: 13, fontFamily: 'Inter_700Bold', color: palette.white, letterSpacing: 0.4 },
  title: { fontSize: 18, lineHeight: 22, color: palette.white },
  subtitle: { fontSize: 12.5, lineHeight: 17, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.85)' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: palette.white,
  },
  ctaText: { fontSize: 12.5, lineHeight: 16, fontFamily: 'Inter_700Bold', color: palette.brand700 },
  imageCol: { alignItems: 'center', justifyContent: 'center' },
  avatarHalo: {
    position: 'absolute',
    width: AVATAR_SIZE + 22,
    height: AVATAR_SIZE + 22,
    borderRadius: (AVATAR_SIZE + 22) / 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  avatarRing: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    padding: 3,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  avatar: { width: '100%', height: '100%', borderRadius: AVATAR_SIZE / 2 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
