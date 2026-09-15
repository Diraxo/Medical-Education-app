import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BottomActionBar } from '@/components/BottomActionBar';
import { Chip } from '@/components/Chip';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useQuizSessionStore } from '@/store/quizSessionStore';
import { useAuthStore } from '@/store/authStore';
import { services } from '@/services';
import { getSubjectAccessInfo } from '@/utils/subjectAccess';
import { selectQbankSessionQuestions } from '@/utils/qbankSession';
import type { QuestionFilters } from '@/services/api/repositories';

const MAX_SESSION_LENGTH = 20;

export default function QBankScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ subjectId?: string; chapterId?: string; topicId?: string }>();
  const user = useAuthStore((s) => s.user);
  const [subjectId, setSubjectId] = useState<string | undefined>(params.subjectId);
  const [examCategoryId, setExamCategoryId] = useState<string | undefined>(undefined);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | undefined>(undefined);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const start = useQuizSessionStore((s) => s.start);

  // Subjects are purchasable products (see subjectAccess.ts); QBank practice
  // must respect the same ownership boundary as the Subject/Chapter/Topic
  // screens, not let any signed-in user practice a paid subject's question
  // pool for free just because QBank has its own filter UI.
  const { data, loading, error } = useAsyncData(async () => {
    const [subjects, examCategories] = await Promise.all([
      services.subject.listSubjects(),
      services.examCategory.listExamCategories(),
    ]);
    const accessList = await Promise.all(subjects.map((s) => getSubjectAccessInfo(user?.id, s)));
    const accessibleSubjectIds = new Set(subjects.filter((_, i) => accessList[i].hasAccess).map((s) => s.id));
    return { subjects, examCategories, accessibleSubjectIds };
  }, [user?.id]);

  const isSelectedSubjectAccessible = !subjectId || !data || data.accessibleSubjectIds.has(subjectId);

  const filters: QuestionFilters = useMemo(
    () => ({
      subjectIds: subjectId ? [subjectId] : undefined,
      chapterIds: params.chapterId ? [params.chapterId] : undefined,
      topicIds: params.topicId ? [params.topicId] : undefined,
      examCategoryIds: examCategoryId ? [examCategoryId] : undefined,
      difficulty,
      isBookmarked: bookmarkedOnly ? true : undefined,
    }),
    [subjectId, examCategoryId, difficulty, bookmarkedOnly, params.chapterId, params.topicId],
  );

  const { data: matched, loading: matching } = useAsyncData(async () => {
    return services.question.listQuestions(filters);
  }, [JSON.stringify(filters)]);

  // Non-repeat selection: prefer questions the student hasn't seen in any
  // prior QBank attempt, falling back to repeats once that pool runs out
  // (same rule get_qbank_session_questions applies server-side for QBank
  // Products — see src/utils/qbankSession.ts).
  const { data: seenQuestionIds } = useAsyncData(async () => {
    if (!user?.id) return new Set<string>();
    const attempts = await services.qbankAttempt.listAttempts(user.id);
    return new Set(attempts.flatMap((a) => a.questionIds));
  }, [user?.id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message} /></ScreenContainer>);

  const matchCount = matched?.length ?? 0;

  const startPractice = () => {
    if (!matched || matched.length === 0 || !isSelectedSubjectAccessible) return;
    const session = selectQbankSessionQuestions(matched, seenQuestionIds ?? new Set(), MAX_SESSION_LENGTH);
    start({
      mode: 'qbank',
      questionIds: session.map((q) => q.id),
      title: 'QBank Practice',
    });
    router.push('/qbank/session');
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]}>QBank</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FilterSection title="Subject">
          <Chip label="All" active={!subjectId} onPress={() => setSubjectId(undefined)} />
          {data.subjects
            .filter((s) => data.accessibleSubjectIds.has(s.id))
            .map((s) => (
              <Chip key={s.id} label={s.name} active={subjectId === s.id} onPress={() => setSubjectId(subjectId === s.id ? undefined : s.id)} />
            ))}
        </FilterSection>

        {!isSelectedSubjectAccessible ? (
          <Text style={[theme.typography.caption, { color: theme.colors.danger, marginBottom: 12 }]}>
            You don't have access to this subject yet — purchase it to practice its questions here.
          </Text>
        ) : null}

        <FilterSection title="Exam">
          <Chip label="All" active={!examCategoryId} onPress={() => setExamCategoryId(undefined)} />
          {data.examCategories.map((e) => (
            <Chip
              key={e.id}
              label={e.name}
              active={examCategoryId === e.id}
              onPress={() => setExamCategoryId(examCategoryId === e.id ? undefined : e.id)}
            />
          ))}
        </FilterSection>

        <FilterSection title="Difficulty">
          {(['easy', 'medium', 'hard'] as const).map((d) => (
            <Chip key={d} label={d[0].toUpperCase() + d.slice(1)} active={difficulty === d} onPress={() => setDifficulty(difficulty === d ? undefined : d)} />
          ))}
        </FilterSection>

        <TouchableOpacity
          onPress={() => setBookmarkedOnly((v) => !v)}
          style={[styles.bookmarkToggle, { borderColor: theme.colors.border, backgroundColor: bookmarkedOnly ? theme.colors.brandMuted : theme.colors.surface }]}
        >
          <Ionicons name={bookmarkedOnly ? 'bookmark' : 'bookmark-outline'} size={18} color={bookmarkedOnly ? theme.colors.brand : theme.colors.textSecondary} />
          <Text style={[theme.typography.body, { color: bookmarkedOnly ? theme.colors.brand : theme.colors.textPrimary, marginLeft: 8 }]}>
            Bookmarked only
          </Text>
        </TouchableOpacity>

        <View style={[styles.summaryCard, { backgroundColor: theme.colors.surfaceElevated }]}>
          <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary }]}>{matching ? '…' : matchCount}</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 2 }]}>
            questions match these filters
          </Text>
        </View>
      </ScrollView>

      <BottomActionBar>
        <TouchableOpacity
          onPress={startPractice}
          disabled={matchCount === 0 || !isSelectedSubjectAccessible}
          style={[styles.startButton, { backgroundColor: theme.colors.brand, opacity: matchCount === 0 || !isSelectedSubjectAccessible ? 0.5 : 1 }]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
            Start Practice{matchCount > MAX_SESSION_LENGTH ? ` (${MAX_SESSION_LENGTH} questions)` : ''}
          </Text>
        </TouchableOpacity>
      </BottomActionBar>
    </ScreenContainer>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginBottom: 10 }]}>{title}</Text>
      <View style={styles.chipRow}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 8 },
  content: { paddingHorizontal: 20, paddingBottom: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bookmarkToggle: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 18 },
  summaryCard: { padding: 20, borderRadius: 16, alignItems: 'center' },
  startButton: { paddingVertical: 15, borderRadius: 999, alignItems: 'center' },
});
