import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { Subject } from '../../lib/types';
import { fetchCategoryOptions, fetchCourseOptions, type Option } from '../../lib/options';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, DualPriceInputs, ErrorBlock, LoadingBlock, StatusBadge } from '../../components/ui';
import { SubjectCurriculumTab } from './SubjectCurriculumTab';

type Tab = 'details' | 'curriculum';

export function SubjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>('details');
  const [subject, setSubject] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Option[]>([]);
  const [courses, setCourses] = useState<Option[]>([]);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('book-outline');
  const [categoryId, setCategoryId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [priceEtb, setPriceEtb] = useState(0);
  const [priceUsd, setPriceUsd] = useState(0);
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('draft');
  const [sortOrder, setSortOrder] = useState(0);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategoryOptions().then(setCategories);
    fetchCourseOptions().then(setCourses);
  }, []);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    supabase
      .from('subjects')
      .select('*')
      .eq('id', id!)
      .single()
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) {
          setError(err.message);
          setLoading(false);
          return;
        }
        setSubject(data);
        setName(data.name);
        setSlug(data.slug);
        setDescription(data.description ?? '');
        setIcon(data.icon ?? 'book-outline');
        setCategoryId(data.category_id);
        setCourseId(data.course_id ?? '');
        setPriceEtb(Number(data.price_etb));
        setPriceUsd(Number(data.price_usd));
        setStatus(data.status);
        setSortOrder(data.sort_order);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  async function handleSave() {
    if (!name.trim() || !slug.trim() || !categoryId) {
      setSaveError('Name, slug, and category are required.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      icon: icon.trim() || null,
      category_id: categoryId,
      course_id: courseId || null,
      price_etb: priceEtb,
      price_usd: priceUsd,
      status,
      sort_order: sortOrder,
    };
    if (isNew) {
      const { data, error: err } = await supabase.from('subjects').insert(payload).select('id').single();
      setSaving(false);
      if (err) {
        setSaveError(err.message.includes('duplicate') ? 'That slug is already in use.' : err.message);
        return;
      }
      navigate(`/subjects/${data.id}`, { replace: true });
    } else {
      const { error: err } = await supabase.from('subjects').update(payload).eq('id', id!);
      setSaving(false);
      if (err) {
        setSaveError(err.message.includes('duplicate') ? 'That slug is already in use.' : err.message);
      }
    }
  }

  async function handleDelete() {
    if (!id) return;
    setSaving(true);
    const { error: err } = await supabase.from('subjects').delete().eq('id', id);
    setSaving(false);
    if (err) {
      setDeleteError(
        err.message.includes('violates foreign key')
          ? 'This subject has chapters/topics/purchases attached. Archive it instead of deleting.'
          : err.message,
      );
      return;
    }
    navigate('/subjects');
  }

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;

  return (
    <div className="page">
      <PageHeader
        title={isNew ? 'New subject' : name || 'Subject'}
        subtitle={!isNew && subject ? subject.id : undefined}
        actions={
          !isNew ? (
            <>
              <StatusBadge status={status} />
              <button className="btn btn-danger" onClick={() => setDeleting(true)}>
                Delete
              </button>
            </>
          ) : undefined
        }
      />

      {!isNew && (
        <div className="tabs">
          <button className={`tab${tab === 'details' ? ' active' : ''}`} onClick={() => setTab('details')}>
            Details
          </button>
          <button className={`tab${tab === 'curriculum' ? ' active' : ''}`} onClick={() => setTab('curriculum')}>
            Chapters &amp; Topics
          </button>
        </div>
      )}

      {tab === 'details' && (
        <div className="card card-pad" style={{ maxWidth: 720 }}>
          {saveError && <Banner kind="error">{saveError}</Banner>}
          <div className="field">
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Anatomy" />
          </div>
          <div className="field">
            <label>Slug</label>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="anatomy" />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Category</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Linked course (optional)</label>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">None — QBank-only subject</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="field-hint">A course owner is never charged again for a linked subject.</div>
            </div>
          </div>
          <div className="field">
            <label>Icon (Expo vector-icons name)</label>
            <input value={icon} onChange={(e) => setIcon(e.target.value)} />
          </div>
          <DualPriceInputs etb={priceEtb} usd={priceUsd} onChangeEtb={setPriceEtb} onChangeUsd={setPriceUsd} />
          <div className="field-hint" style={{ marginTop: -8, marginBottom: 14 }}>
            Ignored when this subject is linked to a course — access then follows the course purchase instead.
          </div>
          <div className="field-row">
            <div className="field">
              <label>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="field">
              <label>Sort order</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Create subject' : 'Save changes'}
          </button>
        </div>
      )}

      {tab === 'curriculum' && !isNew && id && <SubjectCurriculumTab subjectId={id} courseId={courseId || null} />}

      {deleting && (
        <ConfirmDialog
          title="Delete subject"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{name}</strong>? This cannot be undone.
            </>
          }
          confirmLabel="Delete"
          danger
          busy={saving}
          onConfirm={handleDelete}
          onCancel={() => {
            setDeleting(false);
            setDeleteError(null);
          }}
        />
      )}
    </div>
  );
}
