import React from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Tappable } from '@/components/Tappable';
import { useTheme } from '@/theme/useTheme';
import { useTranslation } from '@/localization';
import type { Category } from '@/types/entities';
import { SectionHeader } from './SectionHeader';

export function CategoryRail({ categories }: { categories: Category[] }) {
  const { t } = useTranslation();
  if (categories.length === 0) return null;

  return (
    <>
      <SectionHeader title={t('home.categories')} />
      <FlatList
        horizontal
        data={categories}
        keyExtractor={(c) => c.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <CategoryPill category={item} />}
      />
    </>
  );
}

function CategoryPill({ category }: { category: Category }) {
  const theme = useTheme();
  return (
    <Tappable
      style={[styles.pill, { backgroundColor: theme.colors.brandMuted }]}
      onPress={() => router.push({ pathname: '/(tabs)/courses', params: { categoryId: category.id } })}
    >
      <Ionicons name={category.icon as keyof typeof Ionicons.glyphMap} size={16} color={theme.colors.brand} />
      <Text style={[theme.typography.bodyStrong, { color: theme.colors.brand }]}>{category.name}</Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, gap: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999 },
});
