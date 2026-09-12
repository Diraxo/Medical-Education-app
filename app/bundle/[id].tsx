import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BottomActionBar } from '@/components/BottomActionBar';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { PriceTag } from '@/components/PriceTag';
import { Celebration, type CelebrationConfig } from '@/components/Celebration';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { computeBundleOffer } from '@/utils/bundlePricing';
import { formatDualPrice } from '@/utils/pricing';

export default function BundleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const [purchasing, setPurchasing] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationConfig | null>(null);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const bundle = await services.bundle.getBundle(id);
    if (!bundle) return undefined;
    const allCourses = await services.course.listCourses();
    const courseIds = bundle.courseIds ?? [];
    const courses = courseIds.map((cid) => allCourses.find((c) => c.id === cid)).filter((c): c is NonNullable<typeof c> => !!c);
    const owned = user
      ? await Promise.all(courseIds.map((cid) => services.enrollment.isEnrolled(user.id, cid)))
      : courseIds.map(() => false);
    const alreadyOwnsAll = owned.length > 0 && owned.every(Boolean);
    const offer = computeBundleOffer(courseIds, allCourses, [bundle]);
    return { bundle, courses, alreadyOwnsAll, offer };
  }, [id, user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Bundle not found'} /></ScreenContainer>);

  const { bundle, courses, alreadyOwnsAll, offer } = data;

  const handleBuy = async () => {
    if (!user || !bundle.courseIds) return;
    setPurchasing(true);
    try {
      await services.bundle.purchaseBundle(user.id, bundle.id, bundle.courseIds);
      setCelebration({ icon: 'gift-outline', title: t('bundle.purchaseSuccess'), tone: 'success' });
      refetch();
    } finally {
      setPurchasing(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]} numberOfLines={1}>
          {bundle.title}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {bundle.description ? (
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginBottom: 16 }]}>{bundle.description}</Text>
        ) : null}

        {bundle.mode === 'any_count' ? (
          <View style={[styles.priceCard, { backgroundColor: theme.colors.surfaceElevated }]}>
            <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]}>
              {t('bundle.anyCourses', { count: bundle.courseCount })} — {formatDualPrice(bundle.bundlePrice)}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/courses')} style={{ marginTop: 12 }}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand }]}>{t('bundle.selectCourses')} →</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {bundle.mode === 'specific' ? (
          <>
            <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 10 }]}>Included courses</Text>
            {courses.map((course) => (
              <View key={course.id} style={[styles.courseRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, flex: 1 }]} numberOfLines={1}>
                  {course.title}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {formatDualPrice(course.pricing.price)}
                </Text>
              </View>
            ))}

            {offer ? (
              <View style={[styles.priceCard, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Row label={t('bundle.individualTotal')} value={formatDualPrice(offer.subtotal)} theme={theme} />
                <Row label={t('bundle.bundlePrice')} value={formatDualPrice(offer.bundlePrice)} theme={theme} strong />
                {offer.savings.etb > 0 || offer.savings.usd > 0 ? (
                  <Row label={t('bundle.youSave')} value={formatDualPrice(offer.savings)} theme={theme} tone="success" />
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {bundle.mode === 'specific' ? (
        <BottomActionBar floating>
          {alreadyOwnsAll ? (
            <View style={[styles.doneBanner, { backgroundColor: theme.colors.success + '18' }]}>
              <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginLeft: 8 }]}>
                All courses owned
              </Text>
            </View>
          ) : (
            <View style={styles.ctaRow}>
              <PriceTag price={offer?.bundlePrice ?? bundle.bundlePrice} />
              <TouchableOpacity
                onPress={handleBuy}
                disabled={purchasing}
                style={[styles.buyButton, { backgroundColor: theme.colors.brand, opacity: purchasing ? 0.6 : 1 }]}
              >
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
                  {purchasing ? '…' : t('bundle.buyBundle')}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </BottomActionBar>
      ) : null}

      <Celebration celebration={celebration} onDismiss={() => setCelebration(null)} />
    </ScreenContainer>
  );
}

function Row({
  label,
  value,
  theme,
  strong,
  tone,
}: {
  label: string;
  value: string;
  theme: ReturnType<typeof useTheme>;
  strong?: boolean;
  tone?: 'success';
}) {
  return (
    <View style={styles.row}>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>{label}</Text>
      <Text
        style={[
          strong ? theme.typography.h2 : theme.typography.bodyStrong,
          { color: tone === 'success' ? theme.colors.success : theme.colors.textPrimary },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 8 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  courseRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  priceCard: { padding: 16, borderRadius: 16, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  ctaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  buyButton: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 999 },
  doneBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
});
