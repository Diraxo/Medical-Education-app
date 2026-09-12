import React, { useState } from 'react';
import { LayoutAnimation, Platform, StyleSheet, Text, TouchableOpacity, UIManager, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/useTheme';
import type { Lesson, Module } from '@/types/entities';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  module: Module;
  lessons: Lesson[];
  index: number;
  defaultOpen?: boolean;
  isLessonLocked: (lesson: Lesson) => boolean;
  isLessonComplete: (lesson: Lesson) => boolean;
  currentLessonId?: string;
  onPressLesson: (lesson: Lesson) => void;
}

export function ModuleAccordion({
  module,
  lessons,
  index,
  defaultOpen = false,
  isLessonLocked,
  isLessonComplete,
  currentLessonId,
  onPressLesson,
}: Props) {
  const theme = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const rotation = useSharedValue(defaultOpen ? 90 : 0);

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.create(220, 'easeInEaseOut', 'opacity'));
    rotation.value = withTiming(open ? 0 : 90, { duration: 200 });
    setOpen(!open);
  };

  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));

  const completedCount = lessons.filter(isLessonComplete).length;

  return (
    <View style={[styles.wrap, { borderColor: theme.colors.border }]}>
      <TouchableOpacity onPress={toggle} style={styles.header} activeOpacity={0.7}>
        <View style={{ flex: 1 }}>
          <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary }]}>
            {index + 1}. {module.title}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
            {completedCount}/{lessons.length} lessons complete
          </Text>
        </View>
        <Animated.View style={chevronStyle}>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
        </Animated.View>
      </TouchableOpacity>

      {open ? (
        <View style={styles.lessonList}>
          {lessons.map((lesson) => {
            const locked = isLessonLocked(lesson);
            const complete = isLessonComplete(lesson);
            const isCurrent = lesson.id === currentLessonId;
            return (
              <TouchableOpacity
                key={lesson.id}
                disabled={locked}
                onPress={() => onPressLesson(lesson)}
                style={[styles.lessonRow, isCurrent && { backgroundColor: theme.colors.brandMuted }]}
              >
                <Ionicons
                  name={complete ? 'checkmark-circle' : locked ? 'lock-closed-outline' : lesson.kind === 'video' ? 'play-circle-outline' : 'document-text-outline'}
                  size={18}
                  color={complete ? theme.colors.success : locked ? theme.colors.textSecondary : theme.colors.brand}
                />
                <Text
                  numberOfLines={1}
                  style={[theme.typography.body, { color: locked ? theme.colors.textSecondary : theme.colors.textPrimary, flex: 1 }]}
                >
                  {lesson.title}
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                  {Math.round(lesson.durationSeconds / 60)} min
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: StyleSheet.hairlineWidth * 2 },
  header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  lessonList: { paddingBottom: 10 },
  lessonRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 10, borderRadius: 10 },
});
