import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CourseCard } from '@/components/CourseCard';
import { FilterSheet } from '@/components/FilterSheet';
import { Tappable } from '@/components/Tappable';
import { LoadingState, ErrorState, EmptyState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useAuthStore } from '@/store/authStore';
import { services } from '@/services';
import { getCourseAccessInfo, type CourseAccessInfo } from '@/utils/courseAccess';
import type { CourseFilters } from '@/services/api/repositories';
import type { Subject, UUID } from '@/types/entities';

export default function Courses() {
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const [filters, setFilters] = useState<CourseFilters>({ categoryId: params.categoryId, sort: 'popular' });
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const [categories, courses, instructors, subjects] = await Promise.all([
      services.taxonomy.listCategories(),
      services.course.listCourses(filters),
      services.instructor.listInstructors(),
      services.subject.listSubjects(filters.categoryId),
    ]);
    const instructorNameById = new Map(instructors.map((i) => [i.id, i.name]));
    const accessEntries = await Promise.all(
      courses.map(async (c) => [c.id, await getCourseAccessInfo(user?.id, c)] as [UUID, CourseAccessInfo]),
    );
    const accessByCourseId = new Map(accessEntries);
    return { categories, courses, instructorNameById, subjects, accessByCourseId };
  }, [JSON.stringify(filters), user?.id]);

  const activeFilterCount = ['level', 'language', 'minRating'].filter((k) => (filters as Record<string, unknown>)[k] != null).length;

  const setQuery = (query: string) => setFilters((f) => ({ ...f, query }));
  const setCategoryId = (categoryId: UUID | undefined) => setFilters((f) => ({ ...f, categoryId }));

  return (
    <ScreenContainer>
      <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, paddingHorizontal: 20, marginBottom: 12 }]}>
        Courses
      </Text>
      <View style={styles.searchRow}>
        <View style={[styles.searchBox, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          <Ionicons name="search-outline" size={18} color={theme.colors.textSecondary} />
          <TextInput
            value={filters.query ?? ''}
            onChangeText={setQuery}
            placeholder={t('explore.searchPlaceholder')}
            placeholderTextColor={theme.colors.textSecondary}
            style={[styles.searchInput, { color: theme.colors.textPrimary, fontFamily: 'Inter_400Regular' }]}
          />
        </View>
        <TouchableOpacity
          onPress={() => setFilterSheetOpen(true)}
          style={[styles.filterButton, { backgroundColor: activeFilterCount > 0 ? theme.colors.brand : theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <Ionicons name="options-outline" size={20} color={activeFilterCount > 0 ? theme.colors.brandOn : theme.colors.textPrimary} />
          {activeFilterCount > 0 ? (
            <View style={[styles.filterBadge, { backgroundColor: theme.colors.gold }]}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={data?.categories ?? []}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.chipRow}
        renderItem={({ item }) => {
          const active = filters.categoryId === item.id;
          return (
            <TouchableOpacity
              onPress={() => setCategoryId(active ? undefined : item.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.colors.brand : theme.colors.surface,
                  borderColor: active ? theme.colors.brand : theme.colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? theme.colors.brandOn : theme.colors.textPrimary, fontFamily: 'Inter_500Medium', fontSize: 13 }}>
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : (
        <FlatList
          data={data?.courses ?? []}
          keyExtractor={(c) => c.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          ListHeaderComponent={
            (data?.subjects.length ?? 0) > 0 ? (
              <View style={{ marginBottom: 8 }}>
                <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 12 }]}>Subjects</Text>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={data?.subjects ?? []}
                  keyExtractor={(s) => s.id}
                  contentContainerStyle={{ gap: 10, paddingBottom: 18 }}
                  renderItem={({ item }) => <SubjectCard subject={item} />}
                />
                <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 4 }]}>Courses</Text>
              </View>
            ) : null
          }
          ListEmptyComponent={<EmptyState icon="search-outline" title={t('explore.noResultsTitle')} body={t('explore.noResultsBody')} />}
          renderItem={({ item }) => (
            <View style={styles.gridCell}>
              <CourseCard
                course={item}
                instructorName={data?.instructorNameById.get(item.instructorId)}
                access={data?.accessByCourseId.get(item.id)}
              />
            </View>
          )}
        />
      )}

      <FilterSheet visible={filterSheetOpen} onClose={() => setFilterSheetOpen(false)} filters={filters} onChange={setFilters} />
    </ScreenContainer>
  );
}

function SubjectCard({ subject }: { subject: Subject }) {
  const theme = useTheme();
  return (
    <Tappable
      onPress={() => router.push(`/subject/${subject.id}`)}
      style={[styles.subjectCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
    >
      <View style={[styles.subjectIconWrap, { backgroundColor: theme.colors.brandMuted }]}>
        <Ionicons name={(subject.icon as keyof typeof Ionicons.glyphMap) ?? 'book-outline'} size={20} color={theme.colors.brand} />
      </View>
      <Text numberOfLines={1} style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginTop: 8 }]}>
        {subject.name}
      </Text>
      {subject.topicCount != null ? (
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>{subject.topicCount} topics</Text>
      ) : null}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 4 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  searchInput: { flex: 1, fontSize: 14 },
  filterButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  filterBadge: { position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  filterBadgeText: { color: '#fff', fontSize: 10, fontFamily: 'Inter_700Bold' },
  chipRow: { paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  gridContent: { paddingHorizontal: 14, paddingBottom: 24 },
  gridRow: { justifyContent: 'space-between', paddingHorizontal: 6 },
  gridCell: { width: '49%', marginBottom: 14 },
  subjectCard: { width: 130, padding: 14, borderRadius: 14, borderWidth: 1 },
  subjectIconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
