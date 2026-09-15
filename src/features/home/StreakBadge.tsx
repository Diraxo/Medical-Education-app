import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { getStreakMilestone } from '@/utils/streak';

interface Props {
  streakDays: number;
  /** 'compact' = header pill (emoji + number only); 'full' = adds "day streak" text. */
  variant?: 'compact' | 'full';
}

/** Renders nothing for a 0-day streak — no fake pill for a brand-new learner. */
export function StreakBadge({ streakDays, variant = 'full' }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  if (streakDays <= 0) return null;

  const milestone = getStreakMilestone(streakDays);
  const isGoldTier = (milestone ?? 0) >= 30;
  const fg = isGoldTier ? theme.colors.gold : theme.colors.textPrimary;

  return (
    <View style={[styles.pill, { backgroundColor: isGoldTier ? theme.colors.gold + '22' : theme.colors.brandMuted }]}>
      <Text style={{ fontSize: 15 }}>🔥</Text>
      <Text style={[theme.typography.bodyStrong, { color: fg }]}>
        {variant === 'full' ? `${streakDays} ${t('streak.days')}` : streakDays}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
});
