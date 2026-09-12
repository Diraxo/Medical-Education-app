import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '@/theme/useTheme';

interface Props {
  label: string;
  active: boolean;
  onPress: () => void;
}

/**
 * Shared filter-pill control. Fixes the historical "clipped/barely visible
 * text, oversized selected state" bug: the root cause was missing
 * centering + lineHeight on the label, not a color problem — see
 * Phase 3C-2 notes.
 */
export function Chip({ label, active, onPress }: Props) {
  const theme = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderRadius: theme.radius.pill,
          backgroundColor: active ? theme.colors.brand : theme.colors.surface,
          borderColor: active ? theme.colors.brand : theme.colors.border,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[styles.label, { color: active ? theme.colors.brandOn : theme.colors.textPrimary }]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    lineHeight: 17,
    fontFamily: 'Inter_500Medium',
  },
});
