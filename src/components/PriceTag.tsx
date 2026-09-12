import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DualPrice } from '@/types/entities';
import { useTheme } from '@/theme/useTheme';
import { formatDualPrice } from '@/utils/pricing';

interface Props {
  price: DualPrice;
  /** Pre-discount price to show struck through, if this price reflects an active discount. */
  originalPrice?: DualPrice;
  size?: 'sm' | 'md';
}

export function PriceTag({ price, originalPrice, size = 'md' }: Props) {
  const theme = useTheme();
  const fontSize = size === 'sm' ? 12 : 14;

  return (
    <View style={styles.row}>
      {originalPrice ? (
        <Text style={[styles.strike, { fontSize, color: theme.colors.textSecondary }]}>
          {formatDualPrice(originalPrice)}
        </Text>
      ) : null}
      <Text style={{ fontSize, fontFamily: 'Inter_700Bold', color: theme.colors.textPrimary }}>
        {formatDualPrice(price)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  strike: { textDecorationLine: 'line-through', fontFamily: 'Inter_500Medium' },
});
