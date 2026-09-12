import React from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/useTheme';

interface Props {
  children: React.ReactNode;
  /**
   * Absolutely-positioned overlay footer (for screens where the CTA floats
   * over scrollable content). Defaults to a normal in-flow footer, which is
   * correct when the footer is already the last sibling in a flex column.
   */
  floating?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Reports the bar's rendered height so callers can reserve scroll space for it. */
  onHeightChange?: (height: number) => void;
}

const BASE_PADDING = 16;

/**
 * Every bottom-pinned CTA/footer in the app renders through this component so
 * the iOS home indicator / Android gesture bar is accounted for in exactly
 * one place. `ScreenContainer` deliberately excludes the bottom safe-area
 * edge (its default `edges` is top/left/right — see ScreenContainer.tsx),
 * because most screens either sit above the tab bar (which already reserves
 * safe space) or have no bottom-pinned content. Screens that DO pin a CTA to
 * the bottom use this component instead of hand-rolling their own footer.
 */
export function BottomActionBar({ children, floating, style, onHeightChange }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const handleLayout = onHeightChange
    ? (e: LayoutChangeEvent) => onHeightChange(e.nativeEvent.layout.height)
    : undefined;

  return (
    <View
      onLayout={handleLayout}
      style={[
        floating ? styles.floating : styles.inline,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          paddingBottom: Math.max(insets.bottom, BASE_PADDING),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 16, borderTopWidth: 1 },
  inline: { paddingHorizontal: 16, paddingTop: 16, borderTopWidth: StyleSheet.hairlineWidth },
});
