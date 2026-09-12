import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/theme/useTheme';

export interface CelebrationConfig {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body?: string;
  tone?: 'brand' | 'gold' | 'success';
}

interface Props {
  celebration: CelebrationConfig | null;
  onDismiss: () => void;
}

/**
 * A single, consistent celebration pattern used for every milestone
 * (lesson complete, quiz mastery, streak day, achievement unlocked) per
 * Section 18 — one orchestrated moment, not a different animation per
 * event. Auto-dismisses so it never blocks the learner from continuing.
 */
export function Celebration({ celebration, onDismiss }: Props) {
  const theme = useTheme();
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (celebration) {
      scale.value = withSequence(
        withSpring(1.06, { damping: 9, stiffness: 220 }),
        withSpring(1, { damping: 14, stiffness: 220 }),
      );
      opacity.value = withTiming(1, { duration: 180 });
      const dismissTimer = withDelay(1800, withTiming(0, { duration: 220 }));
      opacity.value = withDelay(1800, withTiming(0, { duration: 220 }, (finished) => {
        if (finished) {
          // runOnJS not required here since onDismiss is only UI state reset
        }
      }));
      const timeout = setTimeout(onDismiss, 2100);
      return () => clearTimeout(timeout);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebration]);

  const badgeStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: opacity.value }));

  if (!celebration) return null;

  const toneColor =
    celebration.tone === 'gold' ? theme.colors.gold : celebration.tone === 'success' ? theme.colors.success : theme.colors.brand;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onDismiss}>
      <Pressable style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]} onPress={onDismiss}>
        <Animated.View style={[styles.card, { backgroundColor: theme.colors.surface }, badgeStyle]}>
          <View style={[styles.iconCircle, { backgroundColor: toneColor + '22' }]}>
            <Ionicons name={celebration.icon} size={34} color={toneColor} />
          </View>
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary, marginTop: 14, textAlign: 'center' }]}>
            {celebration.title}
          </Text>
          {celebration.body ? (
            <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: 4, textAlign: 'center' }]}>
              {celebration.body}
            </Text>
          ) : null}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  card: { borderRadius: 24, paddingVertical: 28, paddingHorizontal: 28, alignItems: 'center', width: '100%', maxWidth: 320 },
  iconCircle: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
});
