import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '@/components/ScreenContainer';
import { useTheme } from '@/theme/useTheme';

export default function NotFound() {
  const theme = useTheme();
  return (
    <ScreenContainer>
      <Text style={{ textAlign: 'center', marginTop: 40, color: theme.colors.textPrimary, fontSize: 16 }}>
        This screen doesn't exist.
      </Text>
      <TouchableOpacity onPress={() => router.replace('/')} style={{ marginTop: 16, alignSelf: 'center' }}>
        <Text style={{ color: theme.colors.brand, fontWeight: '600' }}>Go to home</Text>
      </TouchableOpacity>
    </ScreenContainer>
  );
}
