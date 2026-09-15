import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { Course } from '../../lib/types';
import { fetchCategoryOptions, fetchExamCategoryOptions, fetchInstructorOptions, fetchSubcategoryOptions, type Option } from '../../lib/options';
import { useAuth } from '../../lib/auth';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, DualPriceInputs, ErrorBlock, LoadingBlock, StatusBadge } from '../../components/ui';
import { CourseCurriculumTab } from './CourseCurriculumTab';

type Tab = 'details' | 'curriculum';

const LEVELS = ['beginner', 'intermediate', 'advanced', 'all_levels'] as const;
const LANGUAGES = ['en', 'so', 'am'] as const;

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [tab, setTab] = useState<Tab>('details');
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<Option[]>([]);
  const [subcategories, setSubcategories] = useState<Option[]>([]);
  const [instructors, setInstructors] = useState<Option[]>([]);
  const [examCategories, setExamCategories] = useState<Option[]>([]);
  const [selectedExamCategoryIds, setSelectedExamCategoryIds] = useState<string[]>([]);

  // Form fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [learningOutcomes, setLearningOutcomes] = useState('');
  const [requirements, setRequirements] = useState('');
  const [tags, setTags] = useState('');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('all_levels');
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>('en');
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>('draft');
  const [instructorId, setInstructorId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [priceEtb, setPriceEtb] = useState(0);
  const [priceUsd, setPriceUsd] = useState(0);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategoryOptions().then(setCategories);
    fetchInstructorOptions().then(setInstructors);
    fetchExamCategoryOptions().then(setExamCategories);
  }, []);

  useEffect(() => {
    if (categoryId) fetchSubcategoryOptions(categoryId).then(setSubcategories);
    else setSubcategories([]);
  }, [categoryId]);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      const [{ data, error: err }, { data: links }] = await Promise.all([
        supabase.from('courses').select('*').eq('id', id!).single(),
        supabase.from('course_exam_categories').select('exam_category_id').eq('course_id', id!),
      ]);
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      setCourse(data);
      setTitle(data.title);
      setSubtitle(data.subtitle);
      setDescription(data.description);
      setThumbnailUrl(data.thumbnail_url);
      setLearningOutcomes(data.learning_outcomes.join('\n'));
      setRequirements(data.requirements.join('\n'));
      setTags(data.tags.join(', '));
      setLevel(data.level);
      setLanguage(data.language);
      setStatus(data.status);
      setInstructorId(data.instructor_id);
      setCategoryId(data.category_id);
      setSubcategoryId(data.subcategory_id ?? '');
      setPriceEtb(Number(data.price_etb));
      setPriceUsd(Number(data.price_usd));
      setSelectedExamCategoryIds((links ?? []).map((l) => l.exam_category_id));
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  async function handleSave() {
    if (!title.trim() || !categoryId || !instructorId) {
      setSaveError('Title, category, and instructor are required.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      thumbnail_url: thumbnailUrl.trim(),
      learning_outcomes: learningOutcomes.split('\n').map((s) => s.trim()).filter(Boolean),
      requirements: requirements.split('\n').map((s) => s.trim()).filter(Boolean),
      tags: tags.split(',').map((s) => s.trim()).filter(Boolean),
      level,
      language,
      status,
      instructor_id: instructorId,
      category_id: categoryId,
      subcategory_id: subcategoryId || null,
      price_etb: priceEtb,
      price_usd: priceUsd,
    };

    let courseId = id;
    if (isNew) {
      const { data, error: err } = await supabase.from('courses').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
      courseId = data.id;
    } else {
      const { error: err } = await supabase.from('courses').update(payload).eq('id', id!);
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
    }

    // Sync exam category links.
    await supabase.from('course_exam_categories').delete().eq('course_id', courseId!);
    if (selectedExamCategoryIds.length > 0) {
      await supabase
        .from('course_exam_categories')
        .insert(selectedExamCategoryIds.map((examCategoryId) => ({ course_id: courseId!, exam_category_id: examCategoryId })));
    }

    setSaving(false);
    if (isNew) navigate(`/courses/${courseId}`, { replace: true });
  }

  async function handleDelete() {
    if (!id) return;
    setSaving(true);
    const { error: err } = await supabase.from('courses').delete().eq('id', id);
    setSaving(false);
    if (err) {
      setDeleteError(
        err.message.includes('violates foreign key')
          ? 'This course has modules/lessons/enrollments attached. Archive it instead of deleting.'
          : err.message,
      );
      return;
    }
    navigate('/courses');
  }

  const canEditInstructor = profile?.role === 'admin' || profile?.role === 'super_admin';

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;

  return (
    <div className="page">
      <PageHeader
        title={isNew ? 'New course' : title || 'Course'}
        subtitle={!isNew && course ? course.id : undefined}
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
            Curriculum
          </button>
        </div>
      )}

      {tab === 'details' && (
        <div className="card card-pad" style={{ maxWidth: 760 }}>
          {saveError && <Banner kind="error">{saveError}</Banner>}
          <div className="field">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="field">
            <label>Subtitle</label>
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </div>
          <div className="field">
            <label>Description</label>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="field">
            <label>Thumbnail URL</label>
            <input value={thumbnailUrl} onChange={(e) => setThumbnailUrl(e.target.value)} placeholder="https://…" />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Category</label>
              <select value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setSubcategoryId(''); }}>
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Subcategory (optional)</label>
              <select value={subcategoryId} onChange={(e) => setSubcategoryId(e.target.value)} disabled={!categoryId}>
                <option value="">None</option>
                {subcategories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Instructor</label>
            <select value={instructorId} onChange={(e) => setInstructorId(e.target.value)} disabled={!canEditInstructor}>
              <option value="">Select instructor</option>
              {instructors.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field-row">
            <div className="field">
              <label>Level</label>
              <select value={level} onChange={(e) => setLevel(e.target.value as (typeof LEVELS)[number])}>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Language</label>
              <select value={language} onChange={(e) => setLanguage(e.target.value as (typeof LANGUAGES)[number])}>
                <option value="en">English</option>
                <option value="so">Somali</option>
                <option value="am">Amharic</option>
              </select>
            </div>
          </div>
          <DualPriceInputs etb={priceEtb} usd={priceUsd} onChangeEtb={setPriceEtb} onChangeUsd={setPriceUsd} />
          <div className="field">
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            <div className="field-hint">Published courses are visible in the mobile catalog immediately.</div>
          </div>
          <div className="field">
            <label>Learning outcomes (one per line)</label>
            <textarea rows={3} value={learningOutcomes} onChange={(e) => setLearningOutcomes(e.target.value)} />
          </div>
          <div className="field">
            <label>Requirements (one per line)</label>
            <textarea rows={3} value={requirements} onChange={(e) => setRequirements(e.target.value)} />
          </div>
          <div className="field">
            <label>Tags (comma-separated)</label>
            <input value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>
          <div className="field">
            <label>Exam categories this course prepares for</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {examCategories.map((ec) => (
                <label key={ec.id} className="checkbox-row" style={{ fontWeight: 400 }}>
                  <input
                    type="checkbox"
                    checked={selectedExamCategoryIds.includes(ec.id)}
                    onChange={(e) =>
                      setSelectedExamCategoryIds((prev) =>
                        e.target.checked ? [...prev, ec.id] : prev.filter((x) => x !== ec.id),
                      )
                    }
                  />
                  {ec.label}
                </label>
              ))}
              {examCategories.length === 0 && <span className="text-muted">No exam categories yet.</span>}
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Create course' : 'Save changes'}
          </button>
        </div>
      )}

      {tab === 'curriculum' && !isNew && id && <CourseCurriculumTab courseId={id} />}

      {deleting && (
        <ConfirmDialog
          title="Delete course"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{title}</strong>? This cannot be undone.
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
