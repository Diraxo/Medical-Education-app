import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Course, CourseBundle } from '@/types/entities';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { formatDualPrice } from '@/utils/pricing';
import { computeBundleOffer } from '@/utils/bundlePricing';
import { Tappable } from './Tappable';
import { PriceTag } from './PriceTag';

interface Props {
  bundle: CourseBundle;
  /** Full course catalog, used to resolve titles/subtotal for 'specific' bundles. */
  courses: Course[];
  width?: number;
}

export function BundleCard({ bundle, courses, width = 240 }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const coursesById = new Map(courses.map((c) => [c.id, c]));
  const includedCourses = (bundle.courseIds ?? []).map((id) => coursesById.get(id)).filter((c): c is Course => !!c);
  const offer =
    bundle.mode === 'specific' && bundle.courseIds
      ? computeBundleOffer(bundle.courseIds, courses, [bundle])
      : undefined;

  return (
    <Tappable
      onPress={() => router.push(`/bundle/${bundle.id}`)}
      style={[styles.card, width ? { width } : null, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.md }]}
    >
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]} numberOfLines={1}>
        {bundle.title}
      </Text>
      {bundle.mode === 'specific' ? (
        <Text numberOfLines={2} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
          {includedCourses.map((c) => c.title).join(' + ')}
        </Text>
      ) : (
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
          {t('bundle.anyCourses', { count: bundle.courseCount })}
        </Text>
      )}

      <View style={{ marginTop: 10 }}>
        <PriceTag price={bundle.bundlePrice} originalPrice={offer?.subtotal} />
        {offer && (offer.savings.etb > 0 || offer.savings.usd > 0) ? (
          <Text style={[theme.typography.caption, { color: theme.colors.success, marginTop: 4 }]}>
            {t('bundle.youSave')} {formatDualPrice(offer.savings)}
          </Text>
        ) : null}
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderWidth: StyleSheet.hairlineWidth * 2 },
});
