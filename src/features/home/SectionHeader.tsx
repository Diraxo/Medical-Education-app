import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme } from '@/theme/useTheme';

export function SectionHeader({ title }: { title: string }) {
  const theme = useTheme();
  return (
    <Text style={[theme.typography.h1, styles.title, { color: theme.colors.textPrimary }]}>{title}</Text>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 26, marginBottom: 12, paddingHorizontal: 20 },
});
