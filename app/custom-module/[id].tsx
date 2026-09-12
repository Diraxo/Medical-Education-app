import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BottomActionBar } from '@/components/BottomActionBar';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useQuizSessionStore } from '@/store/quizSessionStore';
import { services } from '@/services';

const DEFAULT_FOOTER_HEIGHT = 84;

export default function CustomModuleDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const start = useQuizSessionStore((s) => s.start);
  const [footerHeight, setFooterHeight] = useState(DEFAULT_FOOTER_HEIGHT);

  const { data, loading, error } = useAsyncData(async () => services.customModule.getCustomModule(id), [id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Module not found'} /></ScreenContainer>);

  const handleStart = () => {
    start({ mode: 'customModule', questionIds: data.questionIds, sourceId: data.id, title: data.name });
    router.push('/qbank/session');
  };

  const handleDelete = async () => {
    await services.customModule.deleteCustomModule(data.id);
    router.back();
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: footerHeight + 24 }]}>
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary }]}>{data.name}</Text>
        {data.description ? (
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 6 }]}>{data.description}</Text>
        ) : null}

        <View style={[styles.metaCard, { backgroundColor: theme.colors.surfaceElevated }]}>
          <Ionicons name="help-circle-outline" size={18} color={theme.colors.brand} />
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginLeft: 8 }]}>
            {data.questionIds.length} questions
          </Text>
        </View>

        {data.filters?.difficulty ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 12, textTransform: 'capitalize' }]}>
            Difficulty: {data.filters.difficulty}
          </Text>
        ) : null}

        <TouchableOpacity onPress={handleDelete} style={styles.deleteRow}>
          <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
          <Text style={[theme.typography.body, { color: theme.colors.danger, marginLeft: 8 }]}>Delete module</Text>
        </TouchableOpacity>
      </ScrollView>

      <BottomActionBar floating onHeightChange={setFooterHeight}>
        <TouchableOpacity onPress={handleStart} style={[styles.startButton, { backgroundColor: theme.colors.brand }]}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>Start Practice</Text>
        </TouchableOpacity>
      </BottomActionBar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 8 },
  content: { paddingHorizontal: 20 },
  metaCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, marginTop: 20 },
  deleteRow: { flexDirection: 'row', alignItems: 'center', marginTop: 28 },
  startButton: { paddingVertical: 16, borderRadius: 999, alignItems: 'center' },
});
