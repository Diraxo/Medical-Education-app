import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import type { Achievement } from '@/types/entities';

export default function AchievementsScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return undefined;
    const [achievements, userAchievements] = await Promise.all([
      services.achievement.listAchievements(),
      services.achievement.listUserAchievements(user.id),
    ]);
    const earnedIds = new Set(userAchievements.map((ua) => ua.achievementId));
    const earnedAtById = new Map(userAchievements.map((ua) => [ua.achievementId, ua.earnedAt]));
    return { achievements, earnedIds, earnedAtById };
  }, [user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message} onRetry={refetch} /></ScreenContainer>);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]}>Achievements</Text>
      </View>

      <FlatList
        data={data.achievements}
        keyExtractor={(a) => a.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={{ gap: 12 }}
        renderItem={({ item }) => (
          <AchievementCard achievement={item} earned={data.earnedIds.has(item.id)} earnedAt={data.earnedAtById.get(item.id)} />
        )}
      />
    </ScreenContainer>
  );
}

function AchievementCard({ achievement, earned, earnedAt }: { achievement: Achievement; earned: boolean; earnedAt?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, opacity: earned ? 1 : 0.5 }]}>
      <View style={[styles.iconWrap, { backgroundColor: earned ? theme.colors.gold + '22' : theme.colors.border }]}>
        <Ionicons name={(achievement.icon as keyof typeof Ionicons.glyphMap) ?? 'star'} size={24} color={earned ? theme.colors.gold : theme.colors.textSecondary} />
      </View>
      <Text numberOfLines={2} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 10, textAlign: 'center' }]}>
        {achievement.title}
      </Text>
      <Text numberOfLines={2} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4, textAlign: 'center' }]}>
        {achievement.description}
      </Text>
      {earned && earnedAt ? (
        <Text style={[theme.typography.caption, { color: theme.colors.success, marginTop: 6 }]}>
          Earned {new Date(earnedAt).toLocaleDateString()}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 16 },
  grid: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  card: { flex: 1, padding: 16, borderRadius: 16, borderWidth: 1, alignItems: 'center', marginBottom: 4 },
  iconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
