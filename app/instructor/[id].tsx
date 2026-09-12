import React from 'react';
import { FlatList, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { CourseCard } from '@/components/CourseCard';
import { LoadingState, ErrorState } from '@/components/StateViews';
import { useTheme } from '@/theme/useTheme';
import { useAsyncData } from '@/hooks/useAsyncData';
import { services } from '@/services';

export default function InstructorProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();

  const { data, loading, error, refetch } = useAsyncData(async () => {
    const instructor = await services.instructor.getInstructor(id);
    if (!instructor) return undefined;
    const courses = await services.instructor.listCoursesByInstructor(instructor.id);
    return { instructor, courses };
  }, [id]);

  if (loading) return (<ScreenContainer><LoadingState /></ScreenContainer>);
  if (error || !data) return (<ScreenContainer><ErrorState message={error?.message ?? 'Instructor not found'} onRetry={refetch} /></ScreenContainer>);

  const { instructor, courses } = data;

  return (
    <ScreenContainer>
      <ScrollView>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.header}>
          <Image source={{ uri: instructor.avatarUrl }} style={styles.avatar} />
          <Text style={[theme.typography.displayMd, { color: theme.colors.textPrimary, marginTop: 12 }]}>{instructor.name}</Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            {instructor.city}, {instructor.country}
          </Text>
          <View style={styles.metaRow}>
            <Ionicons name="star" size={14} color={theme.colors.gold} />
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              {instructor.rating.toFixed(1)} · {instructor.studentCount.toLocaleString()} students · {courses.length} courses
            </Text>
          </View>
          <Text style={[theme.typography.body, { color: theme.colors.textPrimary, marginTop: 12, paddingHorizontal: 20, textAlign: 'center' }]}>
            {instructor.bio}
          </Text>
        </View>

        <Text style={[theme.typography.h2, { color: theme.colors.textPrimary, marginHorizontal: 20, marginTop: 20, marginBottom: 12 }]}>
          Courses
        </Text>
        <FlatList
          horizontal
          data={courses}
          keyExtractor={(c) => c.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingBottom: 24 }}
          renderItem={({ item }) => <CourseCard course={item} width={200} />}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  backButton: { marginLeft: 12, marginTop: 4 },
  header: { alignItems: 'center', paddingTop: 4 },
  avatar: { width: 88, height: 88, borderRadius: 44 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
});
