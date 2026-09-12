import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { LoadingState, ErrorState, EmptyState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';

type TabKey = 'notes' | 'bookmarks' | 'certificates';

export default function Library() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<TabKey>('notes');

  const { data, loading, error, refetch } = useAsyncData(async () => {
    if (!user) return undefined;
    const [allNotes, bookmarks, certificates] = await Promise.all([
      services.note.listNotes(user.id),
      services.bookmark.listBookmarks(user.id),
      services.certificate.listCertificates(user.id),
    ]);
    const courses = await services.course.listCourses();
    const courseNameById = new Map(courses.map((c) => [c.id, c.title]));
    const questions = await Promise.all(
      bookmarks.filter((b) => b.targetType === 'question').map((b) => services.question.getQuestion(b.targetId)),
    );
    const questionPromptById = new Map(questions.filter((q): q is NonNullable<typeof q> => !!q).map((q) => [q.id, q.prompt]));
    return { allNotes, bookmarks, certificates, courseNameById, questionPromptById };
  }, [user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error) return (<ScreenContainer><ErrorState message={error.message} onRetry={refetch} /></ScreenContainer>);
  if (!data) return (<ScreenContainer><EmptyState icon="library-outline" title="Library" body="No data available" /></ScreenContainer>);

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]}>Library</Text>
      </View>

      <View style={[styles.tabBar, { borderBottomColor: theme.colors.border, backgroundColor: theme.colors.surface }]}>
        {(['notes', 'bookmarks', 'certificates'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, t === tab && { borderBottomColor: theme.colors.brand, borderBottomWidth: 3 }]}
          >
            <Ionicons
              name={t === 'notes' ? 'create-outline' : t === 'bookmarks' ? 'bookmark-outline' : 'ribbon-outline'}
              size={16}
              color={t === tab ? theme.colors.brand : theme.colors.textSecondary}
            />
            <Text style={[theme.typography.caption, { color: t === tab ? theme.colors.brand : theme.colors.textSecondary, marginTop: 2 }]}>
              {t === 'notes' ? 'Notes' : t === 'bookmarks' ? 'Bookmarks' : 'Certificates'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'notes' ? (
        data.allNotes.length === 0 ? (
          <EmptyState icon="create-outline" title="No notes" body="Your lesson notes will appear here." />
        ) : (
          <FlatList
            data={data.allNotes}
            keyExtractor={(n) => n.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]} numberOfLines={2}>
                  {item.body}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 6 }]}>
                  {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              </View>
            )}
          />
        )
      ) : tab === 'bookmarks' ? (
        data.bookmarks.length === 0 ? (
          <EmptyState icon="bookmark-outline" title="No bookmarks" body="Save courses and questions to see them here." />
        ) : (
          <FlatList
            data={data.bookmarks}
            keyExtractor={(b) => b.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Ionicons
                  name={item.targetType === 'course' ? 'book-outline' : item.targetType === 'question' ? 'help-circle-outline' : 'document-text-outline'}
                  size={18}
                  color={theme.colors.brand}
                />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text numberOfLines={2} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                    {item.targetType === 'course'
                      ? data.courseNameById.get(item.targetId) || 'Course'
                      : item.targetType === 'question'
                        ? data.questionPromptById.get(item.targetId) || 'Question'
                        : 'Resource'}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2, textTransform: 'capitalize' }]}>
                    {item.targetType}
                  </Text>
                </View>
              </View>
            )}
          />
        )
      ) : (
        data.certificates.length === 0 ? (
          <EmptyState icon="ribbon-outline" title="No certificates" body="Complete courses to earn certificates." />
        ) : (
          <FlatList
            data={data.certificates}
            keyExtractor={(c) => c.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => router.push(`/certificate/${item.id}`)} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Ionicons name="ribbon" size={24} color={theme.colors.gold} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
                    {data.courseNameById.get(item.courseId) || 'Course'}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                    Completed {new Date(item.issuedAt).toLocaleDateString()}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          />
        )
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 12 },
  tabBar: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth * 2, marginBottom: 16 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  listContent: { paddingHorizontal: 20, paddingVertical: 8 },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 10, flexDirection: 'row', alignItems: 'center' },
});
