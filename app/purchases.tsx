import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState, EmptyState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { formatDualPrice } from '@/utils/pricing';
import type { Purchase, BundlePurchase } from '@/types/entities';

type PurchaseRow = {
  id: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  purchasedAt: string;
};

export default function PurchasesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);

  const { data, loading, error } = useAsyncData(async () => {
    if (!user) return undefined;
    const [purchases, bundlePurchases] = await Promise.all([
      services.purchase.listPurchases(user.id),
      services.bundle.listBundlePurchases(user.id),
    ]);

    const itemRows = await Promise.all(purchases.map((p) => resolvePurchaseRow(p)));
    const bundleRows = await Promise.all(bundlePurchases.map((p) => resolveBundleRow(p)));

    const rows = [...itemRows, ...bundleRows].sort((a, b) => (a.purchasedAt < b.purchasedAt ? 1 : -1));
    return rows;
  }, [user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error) return (<ScreenContainer><ErrorState message={error.message} /></ScreenContainer>);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]}>{t('purchases.title')}</Text>
      </View>

      {(data?.length ?? 0) === 0 ? (
        <EmptyState icon="receipt-outline" title={t('purchases.empty')} body={t('purchases.emptyBody')} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {data?.map((row) => (
            <View key={row.id} style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                  {row.title}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                  {row.subtitle} · {new Date(row.purchasedAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>{row.priceLabel}</Text>
            </View>
          ))}
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

async function resolvePurchaseRow(purchase: Purchase): Promise<PurchaseRow> {
  let title = purchase.itemId;
  if (purchase.itemType === 'course') {
    const course = await services.course.getCourse(purchase.itemId);
    title = course?.title ?? title;
  } else if (purchase.itemType === 'test') {
    const test = await services.test.getTest(purchase.itemId);
    title = test?.title ?? title;
  } else if (purchase.itemType === 'subject') {
    const subject = await services.subject.getSubject(purchase.itemId);
    title = subject?.name ?? title;
  }
  return {
    id: purchase.id,
    title,
    subtitle: purchase.itemType[0].toUpperCase() + purchase.itemType.slice(1),
    priceLabel: formatDualPrice(purchase.priceAtPurchase),
    purchasedAt: purchase.purchasedAt,
  };
}

async function resolveBundleRow(bundlePurchase: BundlePurchase): Promise<PurchaseRow> {
  const bundle = await services.bundle.getBundle(bundlePurchase.bundleId);
  return {
    id: bundlePurchase.id,
    title: bundle?.title ?? 'Bundle',
    subtitle: `Bundle · ${bundlePurchase.courseIds.length} courses`,
    priceLabel: formatDualPrice(bundlePurchase.totalPricePaid),
    purchasedAt: bundlePurchase.purchasedAt,
  };
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 8 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
});
