import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import type { SubscriptionPlan } from '@/types/entities';

const TRIAL_STATUS_LABEL: Record<string, string> = {
  active: 'Trial active',
  expired: 'Trial expired',
  not_started: 'No active trial',
};

export default function SubscriptionScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const [upgrading, setUpgrading] = useState<string | null>(null);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return undefined;
    const [plans, subscription] = await Promise.all([
      services.subscription.listPlans(),
      services.subscription.getStudentSubscription(user.id),
    ]);
    return { plans, subscription };
  }, [user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data || !user) return (<ScreenContainer><ErrorState message={error?.message} onRetry={refetch} /></ScreenContainer>);

  const daysLeft = user.trialEndsAt ? Math.max(0, Math.ceil((new Date(user.trialEndsAt).getTime() - Date.now()) / 86_400_000)) : 0;

  const handleUpgrade = async (plan: SubscriptionPlan) => {
    setUpgrading(plan.id);
    await services.subscription.enrollInPlan(user.id, plan.id);
    setUpgrading(null);
    refetch();
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]}>Subscription</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.statusCard, { backgroundColor: theme.colors.surfaceElevated }]}>
          <Ionicons name={data.subscription ? 'shield-checkmark' : 'time-outline'} size={22} color={theme.colors.brand} />
          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 8 }]}>
            {data.subscription ? `${data.subscription.status[0].toUpperCase()}${data.subscription.status.slice(1)} plan` : TRIAL_STATUS_LABEL[user.trialStatus]}
          </Text>
          {!data.subscription && user.trialStatus === 'active' ? (
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 4 }]}>
              {daysLeft} day{daysLeft === 1 ? '' : 's'} left in your free trial
            </Text>
          ) : null}
          {data.subscription ? (
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 4 }]}>
              Renews {new Date(data.subscription.expiresAt).toLocaleDateString()}
            </Text>
          ) : null}
        </View>

        <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 12 }]}>Plans</Text>
        {data.plans.map((plan) => {
          const isCurrent = data.subscription?.planId === plan.id;
          return (
            <View key={plan.id} style={[styles.planCard, { backgroundColor: theme.colors.surface, borderColor: isCurrent ? theme.colors.brand : theme.colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>{plan.name}</Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                  {plan.features.join(' · ')}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                  {plan.pricePerMonthUSD === 0 ? 'Free' : `$${plan.pricePerMonthUSD.toFixed(2)}/mo`}
                </Text>
                {isCurrent ? (
                  <Text style={[theme.typography.caption, { color: theme.colors.brand, marginTop: 4 }]}>Current plan</Text>
                ) : (
                  <TouchableOpacity onPress={() => handleUpgrade(plan)} disabled={upgrading === plan.id}>
                    <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand, marginTop: 4 }]}>
                      {upgrading === plan.id ? 'Upgrading…' : 'Upgrade'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}

        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 16, textAlign: 'center' }]}>
          This is a mock upgrade for demo purposes — no payment is processed.
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 8 },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  statusCard: { padding: 20, borderRadius: 16, alignItems: 'center' },
  planCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1.5, marginBottom: 10 },
});
