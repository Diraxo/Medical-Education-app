import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';

export const CATEGORY_PILL_HEIGHT = 44;

interface Props {
  label: string;
  icon?: string;
  active: boolean;
  onPress: () => void;
}

/**
 * Main-category selector: bigger touch target and an icon badge than the
 * generic Chip, since these drive the primary browse path on the Courses
 * tab. Height is fixed (not left to the label to establish) so the row
 * can never resize itself when a pill's active state changes.
 */
export function CategoryPill({ label, icon, active, onPress }: Props) {
  const theme = useTheme();

  return (
    <Tappable
      onPress={onPress}
      style={[
        styles.pill,
        {
          height: CATEGORY_PILL_HEIGHT,
          borderRadius: theme.radius.pill,
          backgroundColor: active ? theme.colors.brand : theme.colors.surface,
          borderColor: active ? theme.colors.brand : theme.colors.border,
        },
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: active ? 'rgba(255,255,255,0.22)' : theme.colors.brandMuted },
          ]}
        >
          <Ionicons
            name={icon as keyof typeof Ionicons.glyphMap}
            size={15}
            color={active ? theme.colors.brandOn : theme.colors.brand}
          />
        </View>
      ) : null}
      <Text numberOfLines={1} style={[styles.label, { color: active ? theme.colors.brandOn : theme.colors.textPrimary }]}>
        {label}
      </Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    paddingRight: 16,
    borderWidth: 1,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  label: {
    fontSize: 13,
    lineHeight: 16,
    fontFamily: 'Inter_600SemiBold',
  },
});
