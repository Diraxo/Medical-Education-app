import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Lesson, Resource, VideoSource } from '../../lib/types';
import { Banner, ConfirmDialog, Modal } from '../../components/ui';

type LessonKind = 'video' | 'article' | 'assignment';
type VideoProvider = 'mock_local' | 'mock_remote' | 'cloudflare_stream';

export function LessonEditorModal({
  courseId,
  moduleId,
  lesson,
  existingCount,
  onClose,
  onSaved,
}: {
  courseId: string;
  moduleId: string;
  lesson: Lesson | null;
  existingCount: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(lesson?.title ?? '');
  const [kind, setKind] = useState<LessonKind>(lesson?.kind ?? 'video');
  const [durationSeconds, setDurationSeconds] = useState(lesson?.duration_seconds ?? 0);
  const [articleBody, setArticleBody] = useState(lesson?.article_body ?? '');
  const [isPreview, setIsPreview] = useState(lesson?.is_preview ?? false);
  const [sortOrder, setSortOrder] = useState(lesson?.sort_order ?? existingCount);

  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [videoProvider, setVideoProvider] = useState<VideoProvider>('mock_remote');
  const [videoRef, setVideoRef] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [captionsAvailable, setCaptionsAvailable] = useState(false);

  const [resources, setResources] = useState<Resource[] | null>(null);
  const [newResourceTitle, setNewResourceTitle] = useState('');
  const [newResourceKind, setNewResourceKind] = useState<Resource['kind']>('pdf');
  const [newResourceUri, setNewResourceUri] = useState('');
  const [deletingResource, setDeletingResource] = useState<Resource | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lesson?.video_source_id) {
      supabase
        .from('video_sources')
        .select('*')
        .eq('id', lesson.video_source_id)
        .single()
        .then(({ data }) => {
          if (data) {
            setVideoSource(data);
            setVideoProvider(data.provider);
            setVideoRef(data.provider_ref);
            setPosterUrl(data.poster_url ?? '');
            setCaptionsAvailable(data.captions_available);
          }
        });
    }
    if (lesson) {
      supabase
        .from('resources')
        .select('*')
        .eq('lesson_id', lesson.id)
        .order('sort_order')
        .then(({ data }) => setResources(data ?? []));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id]);

  async function handleSave() {
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    setError(null);

    let videoSourceId: string | null = lesson?.video_source_id ?? null;
    if (kind === 'video' && videoRef.trim()) {
      const videoPayload = {
        provider: videoProvider,
        provider_ref: videoRef.trim(),
        duration_seconds: durationSeconds,
        poster_url: posterUrl.trim() || null,
        captions_available: captionsAvailable,
      };
      if (videoSource) {
        const { error: err } = await supabase.from('video_sources').update(videoPayload).eq('id', videoSource.id);
        if (err) {
          setSaving(false);
          setError(err.message);
          return;
        }
        videoSourceId = videoSource.id;
      } else {
        const { data, error: err } = await supabase.from('video_sources').insert(videoPayload).select('id').single();
        if (err) {
          setSaving(false);
          setError(err.message);
          return;
        }
        videoSourceId = data.id;
      }
    }

    const payload = {
      module_id: moduleId,
      course_id: courseId,
      title: title.trim(),
      sort_order: sortOrder,
      kind,
      duration_seconds: durationSeconds,
      video_source_id: kind === 'video' ? videoSourceId : null,
      article_body: kind === 'article' ? articleBody.trim() || null : null,
      is_preview: isPreview,
    };

    const { error: err } = lesson
      ? await supabase.from('lessons').update(payload).eq('id', lesson.id)
      : await supabase.from('lessons').insert(payload);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    onSaved();
  }

  async function handleAddResource() {
    if (!lesson || !newResourceTitle.trim() || !newResourceUri.trim()) return;
    const { error: err } = await supabase.from('resources').insert({
      lesson_id: lesson.id,
      title: newResourceTitle.trim(),
      kind: newResourceKind,
      uri: newResourceUri.trim(),
      sort_order: resources?.length ?? 0,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setNewResourceTitle('');
    setNewResourceUri('');
    const { data } = await supabase.from('resources').select('*').eq('lesson_id', lesson.id).order('sort_order');
    setResources(data ?? []);
  }

  async function handleDeleteResource() {
    if (!deletingResource || !lesson) return;
    await supabase.from('resources').delete().eq('id', deletingResource.id);
    setDeletingResource(null);
    const { data } = await supabase.from('resources').select('*').eq('lesson_id', lesson.id).order('sort_order');
    setResources(data ?? []);
  }

  return (
    <Modal
      title={lesson ? 'Edit lesson' : 'New lesson'}
      onClose={onClose}
      width={620}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      }
    >
      {error && <Banner kind="error">{error}</Banner>}
      <div className="field">
        <label>Title</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
      </div>
      <div className="field-row">
        <div className="field">
          <label>Kind</label>
          <select value={kind} onChange={(e) => setKind(e.target.value as LessonKind)}>
            <option value="video">Video</option>
            <option value="article">Article</option>
            <option value="assignment">Assignment</option>
          </select>
        </div>
        <div className="field">
          <label>Duration (seconds)</label>
          <input type="number" min={0} value={durationSeconds} onChange={(e) => setDurationSeconds(Number(e.target.value))} />
        </div>
      </div>

      {kind === 'video' && (
        <>
          <div className="field-row">
            <div className="field">
              <label>Video provider</label>
              <select value={videoProvider} onChange={(e) => setVideoProvider(e.target.value as VideoProvider)}>
                <option value="cloudflare_stream">Cloudflare Stream</option>
                <option value="mock_remote">Mock (remote URL)</option>
                <option value="mock_local">Mock (local)</option>
              </select>
            </div>
            <div className="field">
              <label>{videoProvider === 'cloudflare_stream' ? 'Stream video UID' : 'Video reference / URL'}</label>
              <input value={videoRef} onChange={(e) => setVideoRef(e.target.value)} />
            </div>
          </div>
          <div className="field-hint" style={{ marginTop: -8, marginBottom: 14 }}>
            {videoProvider === 'cloudflare_stream'
              ? 'Upload the file in Cloudflare Stream first, then paste its video UID here — actual upload wiring is pending Cloudflare credentials (see admin-web README).'
              : 'A mock/remote playback reference — never a service credential.'}
          </div>
          <div className="field-row">
            <div className="field">
              <label>Poster image URL</label>
              <input value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} />
            </div>
            <div className="field">
              <label>Captions</label>
              <div className="checkbox-row" style={{ marginTop: 8 }}>
                <input
                  type="checkbox"
                  id="captions"
                  checked={captionsAvailable}
                  onChange={(e) => setCaptionsAvailable(e.target.checked)}
                />
                <label htmlFor="captions">Captions available</label>
              </div>
            </div>
          </div>
        </>
      )}

      {kind === 'article' && (
        <div className="field">
          <label>Article body</label>
          <textarea rows={6} value={articleBody} onChange={(e) => setArticleBody(e.target.value)} />
        </div>
      )}

      <div className="field-row">
        <div className="field">
          <label>Sort order</label>
          <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Preview</label>
          <div className="checkbox-row" style={{ marginTop: 8 }}>
            <input type="checkbox" id="preview" checked={isPreview} onChange={(e) => setIsPreview(e.target.checked)} />
            <label htmlFor="preview">Viewable without enrollment</label>
          </div>
        </div>
      </div>

      {lesson && (
        <>
          <div className="section-title">Resources</div>
          {resources === null && <p className="text-muted">Loading…</p>}
          {resources?.map((r) => (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
              <span>
                {r.title} <span className="text-faint">({r.kind})</span>
              </span>
              <button className="btn btn-danger btn-sm" onClick={() => setDeletingResource(r)}>
                Remove
              </button>
            </div>
          ))}
          <div className="field-row" style={{ marginTop: 8 }}>
            <div className="field">
              <label>New resource title</label>
              <input value={newResourceTitle} onChange={(e) => setNewResourceTitle(e.target.value)} />
            </div>
            <div className="field">
              <label>Kind</label>
              <select value={newResourceKind} onChange={(e) => setNewResourceKind(e.target.value as Resource['kind'])}>
                <option value="pdf">PDF</option>
                <option value="slides">Slides</option>
                <option value="worksheet">Worksheet</option>
                <option value="link">Link</option>
                <option value="doc">Doc</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>URI (R2 key or URL)</label>
            <input value={newResourceUri} onChange={(e) => setNewResourceUri(e.target.value)} />
          </div>
          <button className="btn btn-secondary btn-sm" onClick={handleAddResource}>
            Add resource
          </button>
        </>
      )}

      {!lesson && (
        <div className="field-hint">Save this lesson first, then reopen it to attach resources.</div>
      )}

      {deletingResource && (
        <ConfirmDialog
          title="Remove resource"
          message={`Remove "${deletingResource.title}"?`}
          confirmLabel="Remove"
          danger
          onConfirm={handleDeleteResource}
          onCancel={() => setDeletingResource(null)}
        />
      )}
    </Modal>
  );
}
