import React, { useEffect } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import type { CourseFilters } from '@/services/api/repositories';

interface Props {
  visible: boolean;
  onClose: () => void;
  filters: CourseFilters;
  onChange: (next: CourseFilters) => void;
}

const SORT_OPTIONS: { value: NonNullable<CourseFilters['sort']>; label: string }[] = [
  { value: 'popular', label: 'Most popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'rating', label: 'Top rated' },
];

const LEVEL_OPTIONS: { value: NonNullable<CourseFilters['level']>; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
  { value: 'all_levels', label: 'All levels' },
];

const LANGUAGE_OPTIONS: { value: NonNullable<CourseFilters['language']>; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'so', label: 'Somali' },
  { value: 'am', label: 'Amharic' },
];

export function FilterSheet({ visible, onClose, filters, onChange }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const translateY = useSharedValue(height);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) });
      backdropOpacity.value = withTiming(1, { duration: 220 });
    } else {
      translateY.value = withTiming(height, { duration: 220, easing: Easing.in(Easing.cubic) });
      backdropOpacity.value = withTiming(0, { duration: 180 });
    }
  }, [visible, height]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdropOpacity.value }));

  const toggle = <K extends keyof CourseFilters>(key: K, value: CourseFilters[K]) => {
    onChange({ ...filters, [key]: filters[key] === value ? undefined : value });
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { backgroundColor: theme.colors.overlay }, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.sheet, { backgroundColor: theme.colors.surface }, sheetStyle]}>
        <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]} showsVerticalScrollIndicator={false}>
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginBottom: 16 }]}>{t('explore.filters')}</Text>

          <FilterGroup label="Sort by">
            {SORT_OPTIONS.map((opt) => (
              <Chip key={opt.value} label={opt.label} active={filters.sort === opt.value} onPress={() => toggle('sort', opt.value)} />
            ))}
          </FilterGroup>

          <FilterGroup label="Level">
            {LEVEL_OPTIONS.map((opt) => (
              <Chip key={opt.value} label={opt.label} active={filters.level === opt.value} onPress={() => toggle('level', opt.value)} />
            ))}
          </FilterGroup>

          <FilterGroup label="Language">
            {LANGUAGE_OPTIONS.map((opt) => (
              <Chip key={opt.value} label={opt.label} active={filters.language === opt.value} onPress={() => toggle('language', opt.value)} />
            ))}
          </FilterGroup>

          <FilterGroup label="Rating">
            <Chip label="4.5 & up" active={filters.minRating === 4.5} onPress={() => toggle('minRating', 4.5)} />
          </FilterGroup>

          <View style={styles.actionsRow}>
            <TouchableOpacity onPress={() => onChange({ query: filters.query })} style={styles.resetButton}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.textSecondary }]}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={[styles.applyButton, { backgroundColor: theme.colors.brand }]}>
              <Text style={[theme.typography.bodyStrong, { color: theme.colors.brandOn }]}>Show results</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: 20 }}>
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.textPrimary, marginBottom: 10 }]}>{label}</Text>
      <View style={styles.chipWrap}>{children}</View>
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? theme.colors.brand : theme.colors.background, borderColor: active ? theme.colors.brand : theme.colors.border },
      ]}
    >
      <Text style={{ color: active ? theme.colors.brandOn : theme.colors.textPrimary, fontFamily: 'Inter_500Medium', fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  handle: { width: 40, height: 4, borderRadius: 999, alignSelf: 'center', marginTop: 10, marginBottom: 4 },
  content: { padding: 20, paddingBottom: 32 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, borderWidth: 1 },
  actionsRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  resetButton: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  applyButton: { flex: 2, alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: 999 },
});
