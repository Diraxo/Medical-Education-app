import React from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { CourseCard } from '@/components/CourseCard';
import { useTranslation } from '@/localization';
import type { Course, UUID } from '@/types/entities';
import type { CourseAccessInfo } from '@/utils/courseAccess';
import { SectionHeader } from './SectionHeader';

interface Props {
  courses: Course[];
  instructorNameById: Map<UUID, string>;
  accessByCourseId: Map<UUID, CourseAccessInfo>;
}

export function RecommendationRail({ courses, instructorNameById, accessByCourseId }: Props) {
  const { t } = useTranslation();
  if (courses.length === 0) return null;

  return (
    <>
      <SectionHeader title={t('home.recommendedForYou')} />
      <FlatList
        horizontal
        data={courses}
        keyExtractor={(c) => c.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <CourseCard
            course={item}
            width={200}
            instructorName={instructorNameById.get(item.instructorId)}
            access={accessByCourseId.get(item.id)}
          />
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, gap: 10 },
});
