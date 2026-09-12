import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';

export function LoadingState({ label }: { label?: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={theme.colors.brand} />
      <Text style={[styles.caption, { color: theme.colors.textSecondary }]}>{label ?? t('common.loading')}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.center}>
      <Ionicons name="alert-circle-outline" size={32} color={theme.colors.danger} />
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{t('error.genericTitle')}</Text>
      <Text style={[styles.caption, { color: theme.colors.textSecondary }]}>{message ?? t('error.genericBody')}</Text>
      {onRetry ? (
        <TouchableOpacity
          onPress={onRetry}
          style={[styles.button, { backgroundColor: theme.colors.brand }]}
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, { color: theme.colors.brandOn }]}>{t('common.retry')}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon = 'file-tray-outline', title, body }: { icon?: keyof typeof Ionicons.glyphMap; title: string; body?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <Ionicons name={icon} size={32} color={theme.colors.textSecondary} />
      <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{title}</Text>
      {body ? <Text style={[styles.caption, { color: theme.colors.textSecondary }]}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  title: { fontSize: 16, fontWeight: '600', marginTop: 4, textAlign: 'center' },
  caption: { fontSize: 13, textAlign: 'center' },
  button: { marginTop: 12, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999 },
  buttonText: { fontWeight: '600' },
});
