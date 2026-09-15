import type { Category, Subcategory, UUID } from '@/types/entities';

export interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface SubcategoryRow {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  sort_order: number;
}

export function mapCategory(row: CategoryRow, subcategoryIds: UUID[]): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    icon: row.icon,
    description: row.description ?? undefined,
    subcategoryIds,
  };
}

export function mapSubcategory(row: SubcategoryRow): Subcategory {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    slug: row.slug,
  };
}
