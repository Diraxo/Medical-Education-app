import React from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { Tappable } from '@/components/Tappable';
import { CourseCard } from '@/components/CourseCard';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import type { Chapter } from '@/types/entities';

export default function SubjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);

  const { data, loading, error } = useAsyncData(async () => {
    const subject = await services.subject.getSubject(id);
    if (!subject) return undefined;
    const [chapters, courses] = await Promise.all([
      services.subject.listChapters(subject.id),
      services.course.listCoursesForSubject(subject.id),
    ]);

    const chapterProgress = await Promise.all(
      chapters.map(async (chapter) => {
        const topics = await services.subject.listTopics(chapter.id);
        const completedFlags = user
          ? await Promise.all(topics.map((t) => services.progress.getTopicProgress(user.id, t.id)))
          : [];
        const completedCount = completedFlags.filter((p) => p?.completed).length;
        return { chapter, totalTopics: topics.length, completedTopics: completedCount };
      }),
    );

    return { subject, chapterProgress, courses };
  }, [id, user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Subject not found'} /></ScreenContainer>);

  const { subject, chapterProgress, courses } = data;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.iconWrap, { backgroundColor: theme.colors.brandMuted }]}>
          <Ionicons name={(subject.icon as keyof typeof Ionicons.glyphMap) ?? 'book-outline'} size={26} color={theme.colors.brand} />
        </View>
        <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, marginTop: 12 }]}>{subject.name}</Text>
        {subject.description ? (
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 6 }]}>{subject.description}</Text>
        ) : null}

        <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 10 }]}>Chapters</Text>
        {chapterProgress.map(({ chapter, totalTopics, completedTopics }) => (
          <ChapterRow key={chapter.id} chapter={chapter} totalTopics={totalTopics} completedTopics={completedTopics} />
        ))}

        {courses.length > 0 ? (
          <>
            <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginTop: 24, marginBottom: 12 }]}>
              Courses covering {subject.name}
            </Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={courses}
              keyExtractor={(c) => c.id}
              contentContainerStyle={{ gap: 12 }}
              renderItem={({ item }) => <CourseCard course={item} width={180} />}
            />
          </>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

function ChapterRow({ chapter, totalTopics, completedTopics }: { chapter: Chapter; totalTopics: number; completedTopics: number }) {
  const theme = useTheme();
  const percent = totalTopics === 0 ? 0 : Math.round((completedTopics / totalTopics) * 100);
  return (
    <Tappable
      onPress={() => router.push(`/chapter/${chapter.id}`)}
      style={[styles.chapterRow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>{chapter.title}</Text>
        <View style={styles.progressRow}>
          <View style={[styles.progressTrack, { backgroundColor: theme.colors.border }]}>
            <View style={[styles.progressFill, { width: `${percent}%`, backgroundColor: theme.colors.brand }]} />
          </View>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
            {completedTopics}/{totalTopics} completed
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 8 },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  iconWrap: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  chapterRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  progressTrack: { flex: 1, height: 4, borderRadius: 999, overflow: 'hidden', maxWidth: 120 },
  progressFill: { height: '100%', borderRadius: 999 },
});
