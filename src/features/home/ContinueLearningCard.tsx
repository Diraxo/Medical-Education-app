import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import type { ContinueLearningItem } from './types';

/**
 * A purchased-but-unstarted course (0 completed lessons) shows "Start
 * Learning" rather than "Continue Learning" — purchase/access is never the
 * same as having actually begun (spec sections 5-6).
 */
export function ContinueLearningCard({ item }: { item: ContinueLearningItem }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const hasStarted = item.summary.completedLessonCount > 0;

  return (
    <Tappable
      onPress={() => router.push(`/course/${item.course.id}`)}
      style={[styles.card, { backgroundColor: theme.colors.surfaceSunken }]}
    >
      <Image source={{ uri: item.course.thumbnailUrl }} style={styles.thumb} />
      <View style={styles.scrim} />
      <View style={styles.body}>
        <Text style={[theme.typography.overline, { color: theme.colors.brandOn, opacity: 0.75 }]}>
          {hasStarted ? t('home.continueLearning') : t('course.startLearning')}
        </Text>
        <Text numberOfLines={2} style={[theme.typography.h1, { color: '#fff', marginTop: 3 }]}>
          {item.course.title}
        </Text>
        {hasStarted ? (
          <View style={styles.progressRow}>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${item.summary.percentComplete}%`, backgroundColor: theme.colors.brand }]}
              />
            </View>
            <Text style={[theme.typography.caption, { color: '#fff', opacity: 0.85 }]}>
              {item.summary.percentComplete}%
            </Text>
          </View>
        ) : null}
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, marginTop: 20, borderRadius: 20, borderTopLeftRadius: 32, overflow: 'hidden', height: 150 },
  thumb: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, resizeMode: 'cover' },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15,31,27,0.55)' },
  body: { flex: 1, justifyContent: 'flex-end', padding: 18 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  progressTrack: { flex: 1, height: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
});
