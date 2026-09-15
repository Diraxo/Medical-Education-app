import { supabase } from './supabase';

export interface Option {
  id: string;
  label: string;
}

export async function fetchCategoryOptions(): Promise<Option[]> {
  const { data } = await supabase.from('categories').select('id, name').order('sort_order');
  return (data ?? []).map((c) => ({ id: c.id, label: c.name }));
}

export async function fetchSubcategoryOptions(categoryId: string): Promise<Option[]> {
  if (!categoryId) return [];
  const { data } = await supabase
    .from('subcategories')
    .select('id, name')
    .eq('category_id', categoryId)
    .order('sort_order');
  return (data ?? []).map((c) => ({ id: c.id, label: c.name }));
}

export async function fetchInstructorOptions(): Promise<Option[]> {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .eq('role', 'instructor')
    .order('full_name');
  return (data ?? []).map((p) => ({ id: p.id, label: p.full_name || p.email || p.id }));
}

export async function fetchExamCategoryOptions(): Promise<Option[]> {
  const { data } = await supabase.from('exam_categories').select('id, name').order('sort_order');
  return (data ?? []).map((c) => ({ id: c.id, label: c.name }));
}

export async function fetchCourseOptions(): Promise<Option[]> {
  const { data } = await supabase.from('courses').select('id, title').order('title');
  return (data ?? []).map((c) => ({ id: c.id, label: c.title }));
}

export async function fetchSubjectOptions(): Promise<Option[]> {
  const { data } = await supabase.from('subjects').select('id, name').order('name');
  return (data ?? []).map((s) => ({ id: s.id, label: s.name }));
}

export async function fetchTestOptions(): Promise<Option[]> {
  const { data } = await supabase.from('tests').select('id, title').order('title');
  return (data ?? []).map((t) => ({ id: t.id, label: t.title }));
}

export async function fetchBundleOptions(): Promise<Option[]> {
  const { data } = await supabase.from('course_bundles').select('id, title').order('title');
  return (data ?? []).map((b) => ({ id: b.id, label: b.title }));
}
