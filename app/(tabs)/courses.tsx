import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CourseCard } from '@/components/CourseCard';
import { FilterSheet } from '@/components/FilterSheet';
import { CategoryPill, CATEGORY_PILL_HEIGHT } from '@/components/CategoryPill';
import { Tappable } from '@/components/Tappable';
import { BundleCard } from '@/components/BundleCard';
import { BottomActionBar } from '@/components/BottomActionBar';
import { PriceTag } from '@/components/PriceTag';
import { Celebration, type CelebrationConfig } from '@/components/Celebration';
import { LoadingState, ErrorState, EmptyState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { useAsyncData, useRefetchOnFocus } from '@/hooks/useAsyncData';
import { useAuthStore } from '@/store/authStore';
import { services } from '@/services';
import { getCourseAccessInfo, type CourseAccessInfo } from '@/utils/courseAccess';
import { computeBundleOffer } from '@/utils/bundlePricing';
import { formatDualPrice } from '@/utils/pricing';
import type { CourseFilters } from '@/services/api/repositories';
import type { Subject, UUID } from '@/types/entities';

export default function Courses() {
  const theme = useTheme();
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const [filters, setFilters] = useState<CourseFilters>({ categoryId: params.categoryId, sort: 'popular' });
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<UUID[]>([]);
  const [purchasing, setPurchasing] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationConfig | null>(null);

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const [categories, courses, instructors, subjects, bundles] = await Promise.all([
      services.taxonomy.listCategories(),
      services.course.listCourses(filters),
      services.instructor.listInstructors(),
      services.subject.listSubjects(filters.categoryId),
      services.bundle.listBundles(),
    ]);
    const instructorNameById = new Map(instructors.map((i) => [i.id, i.name]));
    const accessEntries = await Promise.all(
      courses.map(async (c) => [c.id, await getCourseAccessInfo(user?.id, c)] as [UUID, CourseAccessInfo]),
    );
    const accessByCourseId = new Map(accessEntries);
    return { categories, courses, instructorNameById, subjects, accessByCourseId, bundles };
  }, [JSON.stringify(filters), user?.id]);
  useRefetchOnFocus(refetch);

  const activeFilterCount = ['level', 'language', 'minRating'].filter((k) => (filters as Record<string, unknown>)[k] != null).length;

  const setQuery = (query: string) => setFilters((f) => ({ ...f, query }));
  const setCategoryId = (categoryId: UUID | undefined) => setFilters((f) => ({ ...f, categoryId }));

  const toggleSelectMode = () => {
    setSelectMode((v) => !v);
    setSelectedIds([]);
  };
  const toggleCourseSelected = (courseId: UUID) => {
    setSelectedIds((current) => (current.includes(courseId) ? current.filter((id) => id !== courseId) : [...current, courseId]));
  };

  const bundleOffer =
    data && selectedIds.length > 0 ? computeBundleOffer(selectedIds, data.courses, data.bundles) : undefined;
  const selectedSubtotal =
    data && selectedIds.length > 0
      ? selectedIds.reduce(
          (acc, id) => {
            const course = data.courses.find((c) => c.id === id);
            if (!course) return acc;
            return { etb: acc.etb + course.pricing.price.etb, usd: Math.round((acc.usd + course.pricing.price.usd) * 100) / 100 };
          },
          { etb: 0, usd: 0 },
        )
      : undefined;

  const anyCountBundles = data?.bundles.filter((b) => b.mode === 'any_count') ?? [];
  const minMoreNeeded =
    selectedIds.length > 0 && !bundleOffer && anyCountBundles.length > 0
      ? Math.min(...anyCountBundles.map((b) => Math.max(0, b.courseCount - selectedIds.length)))
      : undefined;

  const handleBuyBundle = async () => {
    if (!user || !bundleOffer) return;
    setPurchasing(true);
    try {
      await services.bundle.purchaseBundle(user.id, bundleOffer.bundle.id, selectedIds);
      setCelebration({ icon: 'gift-outline', title: t('bundle.purchaseSuccess'), tone: 'success' });
      setSelectedIds([]);
      setSelectMode(false);
      refetch();
    } finally {
      setPurchasing(false);
    }
  };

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
        <TouchableOpacity
          onPress={toggleSelectMode}
          style={[styles.filterButton, { backgroundColor: selectMode ? theme.colors.brand : theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <Ionicons name={selectMode ? 'close' : 'checkbox-outline'} size={20} color={selectMode ? theme.colors.brandOn : theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, paddingHorizontal: 20, marginBottom: 10 }]}>
        {t('explore.categories')}
      </Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={data?.categories ?? []}
        keyExtractor={(c) => c.id}
        style={styles.categoryRow}
        contentContainerStyle={styles.chipRow}
        ItemSeparatorComponent={() => <View style={{ width: theme.spacing.sm }} />}
        ListHeaderComponent={
          <CategoryPill
            label={t('explore.allCategories')}
            active={filters.categoryId == null}
            onPress={() => setCategoryId(undefined)}
          />
        }
        ListHeaderComponentStyle={{ marginRight: theme.spacing.sm }}
        renderItem={({ item }) => {
          const active = filters.categoryId === item.id;
          return (
            <CategoryPill
              label={item.name}
              icon={item.icon}
              active={active}
              onPress={() => setCategoryId(active ? undefined : item.id)}
            />
          );
        }}
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : (
        <FlatList
          style={styles.coursesList}
          data={data?.courses ?? []}
          keyExtractor={(c) => c.id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          ListHeaderComponent={
            <View style={{ marginBottom: 8 }}>
              {(data?.subjects.length ?? 0) > 0 ? (
                <>
                  <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 12 }]}>Subjects</Text>
                  <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={data?.subjects ?? []}
                    keyExtractor={(s) => s.id}
                    contentContainerStyle={{ gap: 10, paddingBottom: 18 }}
                    renderItem={({ item }) => <SubjectCard subject={item} />}
                  />
                </>
              ) : null}

              {(data?.bundles.length ?? 0) > 0 ? (
                <>
                  <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 12 }]}>
                    {t('bundle.bundleAndSave')}
                  </Text>
                  <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    data={data?.bundles ?? []}
                    keyExtractor={(b) => b.id}
                    contentContainerStyle={{ gap: 10, paddingBottom: 18 }}
                    renderItem={({ item }) => <BundleCard bundle={item} courses={data?.courses ?? []} />}
                  />
                </>
              ) : null}

              <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginBottom: 4 }]}>Courses</Text>
            </View>
          }
          ListEmptyComponent={<EmptyState icon="search-outline" title={t('explore.noResultsTitle')} body={t('explore.noResultsBody')} />}
          renderItem={({ item }) => (
            <View style={styles.gridCell}>
              <CourseCard
                course={item}
                instructorName={data?.instructorNameById.get(item.instructorId)}
                access={data?.accessByCourseId.get(item.id)}
              />
              {selectMode ? (
                <TouchableOpacity
                  onPress={() => toggleCourseSelected(item.id)}
                  activeOpacity={0.8}
                  style={StyleSheet.absoluteFill}
                >
                  <View
                    style={[
                      styles.selectBadge,
                      {
                        backgroundColor: selectedIds.includes(item.id) ? theme.colors.brand : 'rgba(255,255,255,0.85)',
                        borderColor: theme.colors.brand,
                      },
                    ]}
                  >
                    {selectedIds.includes(item.id) ? <Ionicons name="checkmark" size={14} color={theme.colors.brandOn} /> : null}
                  </View>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        />
      )}

      {selectMode && selectedIds.length > 0 ? (
        <BottomActionBar floating>
          <View style={{ flex: 1 }}>
            <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
              {t('bundle.selectedCourses')}: {selectedIds.length}
            </Text>
            {bundleOffer ? (
              <>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
                  {t('bundle.subtotal')}: {formatDualPrice(bundleOffer.subtotal)}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.success, marginTop: 1 }]}>
                  {t('bundle.youSave')} {formatDualPrice(bundleOffer.savings)}
                </Text>
              </>
            ) : (
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]} numberOfLines={1}>
                {selectedSubtotal ? formatDualPrice(selectedSubtotal) : ''}
                {minMoreNeeded != null && minMoreNeeded > 0 ? ` · ${t('bundle.selectMoreToUnlock', { count: minMoreNeeded })}` : ''}
              </Text>
            )}
          </View>
          {bundleOffer ? (
            <TouchableOpacity
              onPress={handleBuyBundle}
              disabled={purchasing}
              style={[styles.buyBundleButton, { backgroundColor: theme.colors.brand, opacity: purchasing ? 0.6 : 1 }]}
            >
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>
                {purchasing ? '…' : t('bundle.buyBundle')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </BottomActionBar>
      ) : null}

      <FilterSheet visible={filterSheetOpen} onClose={() => setFilterSheetOpen(false)} filters={filters} onChange={setFilters} />
      <Celebration celebration={celebration} onDismiss={() => setCelebration(null)} />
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
  categoryRow: { height: CATEGORY_PILL_HEIGHT + 28, flexGrow: 0 },
  chipRow: { paddingHorizontal: 20, paddingVertical: 14, gap: 8, alignItems: 'center' },
  coursesList: { flex: 1 },
  gridContent: { paddingHorizontal: 14, paddingBottom: 24 },
  gridRow: { justifyContent: 'space-between', paddingHorizontal: 6 },
  gridCell: { width: '49%', marginBottom: 14 },
  subjectCard: { width: 130, padding: 14, borderRadius: 14, borderWidth: 1 },
  subjectIconWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  selectBadge: { position: 'absolute', top: 8, right: 8, width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  buyBundleButton: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 999 },
});
