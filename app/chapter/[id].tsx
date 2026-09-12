import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { getSubjectAccessInfo } from '@/utils/subjectAccess';
import type { Topic } from '@/types/entities';

export default function ChapterDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const { data, loading, error } = useAsyncData(async () => {
    const chapter = await services.subject.getChapter(id);
    if (!chapter) return undefined;
    const subject = await services.subject.getSubject(chapter.subjectId);
    const [topics, access] = await Promise.all([
      services.subject.listTopics(chapter.id),
      // Content access is decided by the same subject-ownership resolver used
      // everywhere else (direct subject purchase OR ownership of its linked
      // course) — there is no platform-wide subscription anymore.
      subject ? getSubjectAccessInfo(user?.id, subject) : Promise.resolve(undefined),
    ]);
    const hasSubjectAccess = access?.hasAccess ?? false;
    const progressByTopicId = new Map<string, boolean>();
    if (user) {
      await Promise.all(
        topics.map(async (t) => {
          const p = await services.progress.getTopicProgress(user.id, t.id);
          progressByTopicId.set(t.id, !!p?.completed);
        }),
      );
    }
    return { chapter, subject, topics, progressByTopicId, hasSubjectAccess };
  }, [id, user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Chapter not found'} /></ScreenContainer>);

  const { chapter, subject, topics, progressByTopicId, hasSubjectAccess } = data;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {subject ? (
          <Text style={[theme.typography.overline, { color: theme.colors.brand }]}>{subject.name}</Text>
        ) : null}
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, marginTop: 4, marginBottom: 20 }]}>
          {chapter.title}
        </Text>

        {topics.map((topic, index) => {
          const locked = !topic.isPreview && !hasSubjectAccess;
          const completed = progressByTopicId.get(topic.id) ?? false;
          return (
            <TopicRow key={topic.id} topic={topic} index={index} locked={locked} completed={completed} />
          );
        })}
      </ScrollView>
    </ScreenContainer>
  );
}

function TopicRow({ topic, index, locked, completed }: { topic: Topic; index: number; locked: boolean; completed: boolean }) {
  const theme = useTheme();
  return (
    <Tappable
      onPress={() => {
        if (locked) return;
        router.push(`/topic/${topic.id}`);
      }}
      style={[styles.topicRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, opacity: locked ? 0.6 : 1 }]}
    >
      <View style={[styles.indexCircle, { backgroundColor: completed ? theme.colors.success + '22' : theme.colors.brandMuted }]}>
        {completed ? (
          <Ionicons name="checkmark" size={16} color={theme.colors.success} />
        ) : (
          <Text style={[theme.typography.caption, { color: theme.colors.brand, fontFamily: 'Inter_700Bold' }]}>{index + 1}</Text>
        )}
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>{topic.title}</Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
          {Math.round(topic.durationSeconds / 60)} min · {topic.questionIds?.length ?? 0} questions
        </Text>
      </View>
      <Ionicons name={locked ? 'lock-closed-outline' : 'chevron-forward'} size={18} color={theme.colors.textSecondary} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 8 },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  topicRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  indexCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
