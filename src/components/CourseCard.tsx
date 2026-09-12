import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { Course } from '@/types/entities';
import type { CourseAccessInfo } from '@/utils/courseAccess';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import { Tappable } from './Tappable';
import { PriceTag } from './PriceTag';

interface Props {
  course: Course;
  instructorName?: string;
  progressPercent?: number;
  width?: number;
  /** Entitlement-derived access state from getCourseAccessInfo — never hardcoded. */
  access?: CourseAccessInfo;
}

const LEVEL_LABEL: Record<Course['level'], string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  all_levels: 'All levels',
};

export function CourseCard({ course, instructorName, progressPercent, width, access }: Props) {
  const theme = useTheme();
  const durationHours = Math.round(course.stats.totalDurationMinutes / 60);

  return (
    <Tappable
      onPress={() => router.push(`/course/${course.id}`)}
      style={[
        styles.card,
        width ? { width } : { width: '100%' },
        { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.md },
      ]}
    >
      <View style={styles.thumbnailWrap}>
        <Image source={{ uri: course.thumbnailUrl }} style={styles.thumbnail} />
        <View style={[styles.levelTag, { backgroundColor: theme.colors.overlay }]}>
          <Text style={styles.levelTagText}>{LEVEL_LABEL[course.level]}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text numberOfLines={2} style={[{ fontFamily: theme.typography.h2.fontFamily, fontSize: 15, lineHeight: 19 }, { color: theme.colors.textPrimary }]}>
          {course.title}
        </Text>
        {instructorName ? (
          <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 3 }]}>
            {instructorName}
          </Text>
        ) : null}

        {progressPercent != null ? (
          <>
            <View style={[styles.progressTrack, { backgroundColor: theme.colors.border }]}>
              <View style={[styles.progressFill, { width: `${progressPercent}%`, backgroundColor: theme.colors.brand }]} />
            </View>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 6 }]}>
              {progressPercent}% complete
            </Text>
          </>
        ) : (
          <>
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="star" size={12} color={theme.colors.gold} />
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {course.stats.rating.toFixed(1)}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={12} color={theme.colors.textSecondary} />
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {durationHours}h · {course.stats.lessonCount} lessons
                </Text>
              </View>
            </View>
            {access ? <AccessBadge access={access} /> : null}
          </>
        )}
      </View>
    </Tappable>
  );
}

function AccessBadge({ access }: { access: CourseAccessInfo }) {
  const theme = useTheme();
  const { t } = useTranslation();

  if (access.badge === 'PURCHASABLE' && access.price) {
    return <PriceTag price={access.price} size="sm" />;
  }

  const tone =
    access.badge === 'FREE'
      ? { bg: theme.colors.brandMuted, fg: theme.colors.brand, icon: 'sparkles-outline' as const }
      : { bg: theme.colors.success + '1F', fg: theme.colors.success, icon: 'checkmark-circle-outline' as const };
  const label =
    access.badge === 'FREE'
      ? t('course.badgeFree')
      : access.badge === 'CONTINUE'
        ? t('course.badgeContinue')
        : t('course.badgeOwned');
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]}>
      <Ionicons name={tone.icon} size={11} color={tone.fg} />
      <Text style={[styles.badgeText, { color: tone.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth * 2 },
  thumbnailWrap: { position: 'relative' },
  thumbnail: { width: '100%', height: 104 },
  levelTag: { position: 'absolute', left: 8, bottom: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  levelTagText: { color: '#fff', fontSize: 10.5, fontFamily: 'Inter_500Medium' },
  body: { padding: 10 },
  progressTrack: { height: 4, borderRadius: 999, marginTop: 10, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, marginTop: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 10.5, fontFamily: 'Inter_600SemiBold' },
});
