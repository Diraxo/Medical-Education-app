import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Category, Subcategory } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal } from '../../components/ui';

interface CategoryWithCount extends Category {
  subcategoryCount: number;
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryWithCount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [managingSubs, setManagingSubs] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    const { data, error: err } = await supabase
      .from('categories')
      .select('*, subcategories(count)')
      .order('sort_order', { ascending: true });
    if (err) {
      setError(err.message);
      return;
    }
    setCategories(
      (data ?? []).map((c) => ({
        ...c,
        subcategoryCount: (c as unknown as { subcategories: { count: number }[] }).subcategories?.[0]?.count ?? 0,
      })),
    );
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    setDeleteError(null);
    const { error: err } = await supabase.from('categories').delete().eq('id', deleting.id);
    setBusy(false);
    if (err) {
      setDeleteError(
        err.message.includes('violates foreign key')
          ? 'This category is still referenced by courses or subjects. Deactivate it instead of deleting.'
          : err.message,
      );
      return;
    }
    setDeleting(null);
    load();
  }

  return (
    <div className="page">
      <PageHeader
        title="Categories"
        subtitle="Top-level catalog taxonomy (e.g. Medical Sciences). Public read, admin write."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            New category
          </button>
        }
      />
      {error && <ErrorBlock message={error} onRetry={load} />}
      {!error && !categories && <LoadingBlock />}
      {!error && categories && categories.length === 0 && (
        <EmptyBlock title="No categories yet" message="Create the first category to start building the catalog." />
      )}
      {!error && categories && categories.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Subcategories</th>
                <th>Sort order</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                  </td>
                  <td className="mono text-muted">{c.slug}</td>
                  <td>{c.subcategoryCount}</td>
                  <td>{c.sort_order}</td>
                  <td>
                    <span className={`badge badge-${c.is_active ? 'success' : 'neutral'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setManagingSubs(c)}>
                        Subcategories
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing(c)}>
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleting(c)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <CategoryFormModal
          category={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {managingSubs && (
        <SubcategoriesModal category={managingSubs} onClose={() => setManagingSubs(null)} onChanged={load} />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete category"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{deleting.name}</strong>? This cannot be undone.
            </>
          }
          confirmLabel="Delete"
          danger
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => {
            setDeleting(null);
            setDeleteError(null);
          }}
        />
      )}
    </div>
  );
}

function CategoryFormModal({
  category,
  onClose,
  onSaved,
}: {
  category: Category | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [icon, setIcon] = useState(category?.icon ?? 'book-outline');
  const [description, setDescription] = useState(category?.description ?? '');
  const [sortOrder, setSortOrder] = useState(category?.sort_order ?? 0);
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!name.trim() || !slug.trim()) {
      setError('Name and slug are required.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      icon: icon.trim() || 'book-outline',
      description: description.trim() || null,
      sort_order: sortOrder,
      is_active: isActive,
    };
    const { error: err } = category
      ? await supabase.from('categories').update(payload).eq('id', category.id)
      : await supabase.from('categories').insert(payload);
    setSaving(false);
    if (err) {
      setError(err.message.includes('duplicate') ? 'That slug is already in use.' : err.message);
      return;
    }
    onSaved();
  }

  return (
    <Modal
      title={category ? 'Edit category' : 'New category'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      {error && <Banner kind="error">{error}</Banner>}
      <div className="field">
        <label>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="field">
        <label>Slug</label>
        <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="medical-sciences" />
      </div>
      <div className="field">
        <label>Icon (Expo vector-icons name)</label>
        <input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="medkit-outline" />
      </div>
      <div className="field">
        <label>Description</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field-row">
        <div className="field">
          <label>Sort order</label>
          <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Status</label>
          <div className="checkbox-row" style={{ marginTop: 8 }}>
            <input type="checkbox" id="cat-active" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <label htmlFor="cat-active">Active</label>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function SubcategoriesModal({
  category,
  onClose,
  onChanged,
}: {
  category: Category;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [subs, setSubs] = useState<Subcategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [adding, setAdding] = useState(false);

  async function load() {
    const { data, error: err } = await supabase
      .from('subcategories')
      .select('*')
      .eq('category_id', category.id)
      .order('sort_order');
    if (err) setError(err.message);
    else setSubs(data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category.id]);

  async function handleAdd() {
    if (!newName.trim() || !newSlug.trim()) return;
    setAdding(true);
    setError(null);
    const { error: err } = await supabase.from('subcategories').insert({
      category_id: category.id,
      name: newName.trim(),
      slug: newSlug.trim(),
      sort_order: subs?.length ?? 0,
    });
    setAdding(false);
    if (err) {
      setError(err.message.includes('duplicate') ? 'That slug already exists in this category.' : err.message);
      return;
    }
    setNewName('');
    setNewSlug('');
    load();
    onChanged();
  }

  async function handleDelete(sub: Subcategory) {
    const { error: err } = await supabase.from('subcategories').delete().eq('id', sub.id);
    if (err) {
      setError(
        err.message.includes('violates foreign key')
          ? 'This subcategory is still used by courses.'
          : err.message,
      );
      return;
    }
    load();
    onChanged();
  }

  return (
    <Modal title={`Subcategories — ${category.name}`} onClose={onClose} width={560}>
      {error && <Banner kind="error">{error}</Banner>}
      {!subs && <LoadingBlock />}
      {subs && subs.length === 0 && <p className="text-muted">No subcategories yet.</p>}
      {subs && subs.length > 0 && (
        <table className="data-table" style={{ marginBottom: 16 }}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {subs.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td className="mono text-muted">{s.slug}</td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="field-row" style={{ alignItems: 'flex-end' }}>
        <div className="field">
          <label>New subcategory name</label>
          <input value={newName} onChange={(e) => setNewName(e.target.value)} />
        </div>
        <div className="field">
          <label>Slug</label>
          <input value={newSlug} onChange={(e) => setNewSlug(e.target.value)} />
        </div>
      </div>
      <button className="btn btn-primary btn-sm" onClick={handleAdd} disabled={adding}>
        {adding ? 'Adding…' : 'Add subcategory'}
      </button>
    </Modal>
  );
}
