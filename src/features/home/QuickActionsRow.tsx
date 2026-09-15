import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';

export function QuickActionsRow({ upcomingTestCount }: { upcomingTestCount: number }) {
  const { t } = useTranslation();

  const upcomingTestsLabel =
    upcomingTestCount === 0
      ? t('home.quickActionUpcomingTests')
      : t(
          upcomingTestCount === 1
            ? 'home.quickActionUpcomingTestsCount'
            : 'home.quickActionUpcomingTestsCountPlural',
          { count: upcomingTestCount },
        );

  return (
    <View style={styles.row}>
      <QuickAction icon="layers-outline" label={t('home.quickActionQBank')} onPress={() => router.push('/qbank')} />
      <QuickAction icon="document-text-outline" label={upcomingTestsLabel} onPress={() => router.push('/tests')} />
      <QuickAction
        icon="add-circle-outline"
        label={t('home.quickActionCustomModule')}
        onPress={() => router.push('/custom-module/create')}
      />
    </View>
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

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: 16 },
  quickAction: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1 },
});
