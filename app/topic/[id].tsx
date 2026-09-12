import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '@/components/ScreenContainer';
import { VideoPlayer } from '@/components/VideoPlayer';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { Celebration, type CelebrationConfig } from '@/components/Celebration';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useQuizSessionStore } from '@/store/quizSessionStore';
import { services } from '@/services';
import type { LessonProgress } from '@/types/entities';

const MOCK_VIDEO_URL = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

export default function TopicDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const startSession = useQuizSessionStore((s) => s.start);
  const [celebration, setCelebration] = useState<CelebrationConfig | null>(null);
  const [videoPosition, setVideoPosition] = useState(0);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const topic = await services.subject.getTopic(id);
    if (!topic) return undefined;
    const [chapter, progress] = await Promise.all([
      services.subject.getChapter(topic.chapterId),
      user ? services.progress.getTopicProgress(user.id, topic.id) : Promise.resolve(undefined),
    ]);
    return { topic, chapter, progress };
  }, [id, user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Topic not found'} /></ScreenContainer>);

  const { topic, progress } = data;
  const isComplete = !!progress?.completed;

  const markComplete = async () => {
    if (!user) return;
    const record: LessonProgress = {
      id: '',
      userId: user.id,
      lessonId: topic.id,
      courseId: topic.courseId ?? '',
      completed: true,
      lastPositionSeconds: Math.round(videoPosition),
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await services.progress.upsertTopicProgress(record);
    setCelebration({ icon: 'checkmark-circle', title: 'Topic complete!', tone: 'success' });
    refetch();
  };

  const practiceQuestions = () => {
    if (!topic.questionIds || topic.questionIds.length === 0) return;
    startSession({ mode: 'topicPractice', questionIds: topic.questionIds, title: topic.title });
    router.push('/qbank/session');
  };

  return (
    <ScreenContainer edges={['left', 'right']}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text numberOfLines={1} style={[theme.typography.h2, { color: theme.colors.textPrimary, flex: 1, marginLeft: 8 }]}>
          {topic.title}
        </Text>
        {isComplete ? <Ionicons name="checkmark-circle" size={20} color={theme.colors.success} /> : null}
      </View>

      {topic.kind === 'video' ? (
        <VideoPlayer
          videoSource={{ id: `mock_video_${topic.id}`, provider: 'mock_remote', providerRef: MOCK_VIDEO_URL, durationSeconds: topic.durationSeconds, captionsAvailable: false }}
          userId={user?.id ?? 'guest'}
          onProgress={(t) => setVideoPosition(t)}
          onNearComplete={markComplete}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {topic.kind === 'article' && topic.articleBody ? (
          <Text style={[theme.typography.body, { color: theme.colors.textPrimary, lineHeight: 22 }]}>{topic.articleBody}</Text>
        ) : null}

        {!isComplete ? (
          <TouchableOpacity onPress={markComplete} style={[styles.primaryButton, { backgroundColor: theme.colors.brand }]}>
            <Ionicons name="checkmark" size={18} color={theme.colors.brandOn} />
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn, marginLeft: 8 }]}>Mark as complete</Text>
          </TouchableOpacity>
        ) : null}

        {topic.questionIds && topic.questionIds.length > 0 ? (
          <TouchableOpacity onPress={practiceQuestions} style={[styles.secondaryButton, { borderColor: theme.colors.brand }]}>
            <Ionicons name="help-circle-outline" size={18} color={theme.colors.brand} />
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand, marginLeft: 8 }]}>
              Practice questions for this topic ({topic.questionIds.length})
            </Text>
          </TouchableOpacity>
        ) : null}

        {topic.lessonId ? (
          <TouchableOpacity
            onPress={() => router.push(`/learn/${topic.lessonId}`)}
            style={[styles.secondaryButton, { borderColor: theme.colors.border }]}
          >
            <Ionicons name="school-outline" size={18} color={theme.colors.textSecondary} />
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
              Open in course
            </Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      <Celebration celebration={celebration} onDismiss={() => setCelebration(null)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  content: { paddingHorizontal: 20, paddingVertical: 20 },
  primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 999, marginTop: 8 },
  secondaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 999, marginTop: 14, borderWidth: 1.5 },
});
