import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import type { TranslationKey } from '@/localization/en';
import { useTranslation } from '@/localization';
import { StreakBadge } from './StreakBadge';

interface Props {
  greetingKey: TranslationKey;
  firstName: string;
  avatarUrl?: string;
  streakDays: number;
}

export function HomeHeader({ greetingKey, firstName, avatarUrl, streakDays }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.header}>
      <View>
        <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>{t(greetingKey)}</Text>
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary }]}>{firstName}</Text>
      </View>
      <View style={styles.headerRight}>
        <StreakBadge streakDays={streakDays} variant="compact" />
        <Tappable onPress={() => router.push('/(tabs)/profile')}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <Ionicons name="person-circle-outline" size={40} color={theme.colors.textSecondary} />
          )}
        </Tappable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
});
