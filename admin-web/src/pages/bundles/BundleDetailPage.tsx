import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { CourseBundle } from '../../lib/types';
import { fetchCourseOptions, type Option } from '../../lib/options';
import { toDateInputValue } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, DualPriceInputs, ErrorBlock, LoadingBlock } from '../../components/ui';

type Mode = 'specific' | 'any_count';

export function BundleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);
  const [bundle, setBundle] = useState<CourseBundle | null>(null);
  const [courses, setCourses] = useState<Option[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<Mode>('specific');
  const [courseCount, setCourseCount] = useState(2);
  const [priceEtb, setPriceEtb] = useState(0);
  const [priceUsd, setPriceUsd] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [startsAt, setStartsAt] = useState(new Date().toISOString().slice(0, 10));
  const [expiresAt, setExpiresAt] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [selectedEligibleIds, setSelectedEligibleIds] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchCourseOptions().then(setCourses);
  }, []);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    async function load() {
      const [{ data, error: err }, { data: courseLinks }, { data: eligibleLinks }] = await Promise.all([
        supabase.from('course_bundles').select('*').eq('id', id!).single(),
        supabase.from('bundle_courses').select('course_id').eq('bundle_id', id!),
        supabase.from('bundle_eligible_courses').select('course_id').eq('bundle_id', id!),
      ]);
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      setBundle(data);
      setTitle(data.title);
      setDescription(data.description ?? '');
      setMode(data.mode);
      setCourseCount(data.course_count);
      setPriceEtb(Number(data.bundle_price_etb));
      setPriceUsd(Number(data.bundle_price_usd));
      setIsActive(data.is_active);
      setStartsAt(toDateInputValue(data.starts_at));
      setExpiresAt(toDateInputValue(data.expires_at));
      setSelectedCourseIds((courseLinks ?? []).map((c) => c.course_id));
      setSelectedEligibleIds((eligibleLinks ?? []).map((c) => c.course_id));
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  async function handleSave() {
    if (!title.trim()) {
      setSaveError('Title is required.');
      return;
    }
    if (mode === 'specific' && selectedCourseIds.length < 2) {
      setSaveError('Select at least two courses for a "specific" bundle.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      mode,
      course_count: mode === 'specific' ? selectedCourseIds.length : courseCount,
      bundle_price_etb: priceEtb,
      bundle_price_usd: priceUsd,
      is_active: isActive,
      starts_at: new Date(`${startsAt}T00:00:00`).toISOString(),
      expires_at: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
    };

    let bundleId = id;
    if (isNew) {
      const { data, error: err } = await supabase.from('course_bundles').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
      bundleId = data.id;
    } else {
      const { error: err } = await supabase.from('course_bundles').update(payload).eq('id', id!);
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
    }

    await supabase.from('bundle_courses').delete().eq('bundle_id', bundleId!);
    if (mode === 'specific' && selectedCourseIds.length > 0) {
      await supabase.from('bundle_courses').insert(selectedCourseIds.map((courseId) => ({ bundle_id: bundleId!, course_id: courseId })));
    }
    await supabase.from('bundle_eligible_courses').delete().eq('bundle_id', bundleId!);
    if (mode === 'any_count' && selectedEligibleIds.length > 0) {
      await supabase
        .from('bundle_eligible_courses')
        .insert(selectedEligibleIds.map((courseId) => ({ bundle_id: bundleId!, course_id: courseId })));
    }

    setSaving(false);
    if (isNew) navigate(`/bundles/${bundleId}`, { replace: true });
  }

  async function handleDelete() {
    if (!id) return;
    setSaving(true);
    const { error: err } = await supabase.from('course_bundles').delete().eq('id', id);
    setSaving(false);
    if (err) {
      setDeleteError(err.message.includes('violates foreign key') ? 'This bundle has purchases attached.' : err.message);
      return;
    }
    navigate('/bundles');
  }

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;

  return (
    <div className="page">
      <PageHeader
        title={isNew ? 'New bundle' : title || 'Bundle'}
        subtitle={!isNew && bundle ? bundle.id : undefined}
        actions={
          !isNew ? (
            <button className="btn btn-danger" onClick={() => setDeleting(true)}>
              Delete
            </button>
          ) : undefined
        }
      />
      <div className="card card-pad" style={{ maxWidth: 720 }}>
        {saveError && <Banner kind="error">{saveError}</Banner>}
        <div className="field">
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field">
          <label>Mode</label>
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
            <option value="specific">Specific — a fixed set of courses</option>
            <option value="any_count">Any count — student picks N eligible courses</option>
          </select>
        </div>
        {mode === 'any_count' && (
          <div className="field">
            <label>Required selection count</label>
            <input type="number" min={1} value={courseCount} onChange={(e) => setCourseCount(Number(e.target.value))} />
          </div>
        )}
        <DualPriceInputs etb={priceEtb} usd={priceUsd} onChangeEtb={setPriceEtb} onChangeUsd={setPriceUsd} />
        <div className="field-row">
          <div className="field">
            <label>Starts</label>
            <input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          </div>
          <div className="field">
            <label>Expires (optional)</label>
            <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          </div>
        </div>
        <div className="checkbox-row" style={{ marginBottom: 16 }}>
          <input type="checkbox" id="bundle-active" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <label htmlFor="bundle-active">Active</label>
        </div>

        <div className="field">
          <label>{mode === 'specific' ? 'Courses in this bundle' : 'Eligible courses (empty = any published course qualifies)'}</label>
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {courses.map((c) => {
              const selected = mode === 'specific' ? selectedCourseIds : selectedEligibleIds;
              const setSelected = mode === 'specific' ? setSelectedCourseIds : setSelectedEligibleIds;
              return (
                <label key={c.id} className="checkbox-row" style={{ fontWeight: 400 }}>
                  <input
                    type="checkbox"
                    checked={selected.includes(c.id)}
                    onChange={(e) =>
                      setSelected((prev) => (e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)))
                    }
                  />
                  {c.label}
                </label>
              );
            })}
          </div>
        </div>

        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : isNew ? 'Create bundle' : 'Save changes'}
        </button>
      </div>

      {deleting && (
        <ConfirmDialog
          title="Delete bundle"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{title}</strong>?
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
