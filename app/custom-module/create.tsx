import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { BottomActionBar } from '@/components/BottomActionBar';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAuthStore } from '@/store/authStore';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';
import { getSubjectAccessInfo } from '@/utils/subjectAccess';
import type { CustomModule } from '@/types/entities';

export default function CreateCustomModuleScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const [name, setName] = useState('');
  const [subjectId, setSubjectId] = useState<string | undefined>(undefined);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | undefined>(undefined);
  const [limit, setLimit] = useState(10);
  const [saving, setSaving] = useState(false);

  // Subjects are purchasable products; a saved Custom Module must not be a
  // back door into a paid subject's full question pool for a student who
  // hasn't purchased it (see the same guard in app/qbank/index.tsx).
  const { data, loading, error } = useAsyncData(async () => {
    const subjects = await services.subject.listSubjects();
    const accessList = await Promise.all(subjects.map((s) => getSubjectAccessInfo(user?.id, s)));
    const accessibleSubjectIds = new Set(subjects.filter((_, i) => accessList[i].hasAccess).map((s) => s.id));
    return { subjects, accessibleSubjectIds };
  }, [user?.id]);

  const filters = useMemo(
    () => ({ subjectIds: subjectId ? [subjectId] : undefined, difficulty, limit }),
    [subjectId, difficulty, limit],
  );

  const { data: matched } = useAsyncData(async () => services.question.listQuestions(filters), [JSON.stringify(filters)]);
  const isSelectedSubjectAccessible = !subjectId || !data || data.accessibleSubjectIds.has(subjectId);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message} /></ScreenContainer>);

  const handleSave = async () => {
    if (!user || !matched || matched.length === 0 || !isSelectedSubjectAccessible) return;
    setSaving(true);
    const module: CustomModule = {
      id: `module_${Date.now()}`,
      userId: user.id,
      name: name.trim() || 'My Custom Module',
      questionIds: matched.map((q) => q.id),
      filters: { subjectIds: filters.subjectIds, difficulty: filters.difficulty, limit: filters.limit },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const created = await services.customModule.createCustomModule(module);
    setSaving(false);
    router.replace(`/custom-module/${created.id}`);
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginLeft: 8 }]}>Create Module</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginBottom: 8 }]}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Anatomy Revision"
          placeholderTextColor={theme.colors.textSecondary}
          style={[styles.input, { borderColor: theme.colors.border, color: theme.colors.textPrimary, backgroundColor: theme.colors.surface }]}
        />

        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 20, marginBottom: 10 }]}>Subject</Text>
        <View style={styles.chipRow}>
          <Chip label="Any" active={!subjectId} onPress={() => setSubjectId(undefined)} />
          {data.subjects
            .filter((s) => data.accessibleSubjectIds.has(s.id))
            .map((s) => (
              <Chip key={s.id} label={s.name} active={subjectId === s.id} onPress={() => setSubjectId(subjectId === s.id ? undefined : s.id)} />
            ))}
        </View>
        {!isSelectedSubjectAccessible ? (
          <Text style={[theme.typography.caption, { color: theme.colors.danger, marginTop: 8 }]}>
            You don't have access to this subject yet — purchase it to build a module from its questions.
          </Text>
        ) : null}

        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 20, marginBottom: 10 }]}>Difficulty</Text>
        <View style={styles.chipRow}>
          <Chip label="Any" active={!difficulty} onPress={() => setDifficulty(undefined)} />
          {(['easy', 'medium', 'hard'] as const).map((d) => (
            <Chip key={d} label={d[0].toUpperCase() + d.slice(1)} active={difficulty === d} onPress={() => setDifficulty(difficulty === d ? undefined : d)} />
          ))}
        </View>

        <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 20, marginBottom: 10 }]}>
          Number of questions: {limit}
        </Text>
        <View style={styles.chipRow}>
          {[5, 10, 20, 30].map((n) => (
            <Chip key={n} label={String(n)} active={limit === n} onPress={() => setLimit(n)} />
          ))}
        </View>

        <View style={[styles.summaryCard, { backgroundColor: theme.colors.surfaceElevated }]}>
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>{matched?.length ?? 0}</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 2 }]}>questions will be included</Text>
        </View>
      </ScrollView>

      <BottomActionBar>
        <TouchableOpacity
          onPress={handleSave}
          disabled={saving || !matched || matched.length === 0 || !isSelectedSubjectAccessible}
          style={[styles.saveButton, { backgroundColor: theme.colors.brand, opacity: !matched || matched.length === 0 || !isSelectedSubjectAccessible ? 0.5 : 1 }]}
        >
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>{saving ? 'Saving…' : 'Save Module'}</Text>
        </TouchableOpacity>
      </BottomActionBar>
    </ScreenContainer>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? theme.colors.brand : theme.colors.surface, borderColor: active ? theme.colors.brand : theme.colors.border }]}
    >
      <Text style={{ color: active ? theme.colors.brandOn : theme.colors.textPrimary, fontFamily: 'Inter_500Medium', fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, marginBottom: 8 },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: 'Inter_400Regular' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1 },
  summaryCard: { padding: 20, borderRadius: 16, alignItems: 'center', marginTop: 24 },
  saveButton: { paddingVertical: 15, borderRadius: 999, alignItems: 'center' },
});
