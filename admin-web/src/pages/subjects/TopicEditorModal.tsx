import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Topic, VideoSource } from '../../lib/types';
import { Banner, Modal } from '../../components/ui';
import { QuestionPicker } from '../../components/QuestionPicker';

type TopicKind = 'video' | 'article' | 'interactive';
type VideoProvider = 'mock_local' | 'mock_remote' | 'cloudflare_stream';

export function TopicEditorModal({
  subjectId,
  courseId,
  chapterId,
  topic,
  existingCount,
  onClose,
  onSaved,
}: {
  subjectId: string;
  courseId: string | null;
  chapterId: string;
  topic: Topic | null;
  existingCount: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [section, setSection] = useState<'content' | 'questions'>('content');
  const [title, setTitle] = useState(topic?.title ?? '');
  const [kind, setKind] = useState<TopicKind>(topic?.kind ?? 'article');
  const [durationSeconds, setDurationSeconds] = useState(topic?.duration_seconds ?? 0);
  const [articleBody, setArticleBody] = useState(topic?.article_body ?? '');
  const [isPreview, setIsPreview] = useState(topic?.is_preview ?? false);
  const [sortOrder, setSortOrder] = useState(topic?.sort_order ?? existingCount);

  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [videoProvider, setVideoProvider] = useState<VideoProvider>('mock_remote');
  const [videoRef, setVideoRef] = useState('');

  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (topic?.video_source_id) {
      supabase
        .from('video_sources')
        .select('*')
        .eq('id', topic.video_source_id)
        .single()
        .then(({ data }) => {
          if (data) {
            setVideoSource(data);
            setVideoProvider(data.provider);
            setVideoRef(data.provider_ref);
          }
        });
    }
    if (topic) {
      supabase
        .from('topic_questions')
        .select('question_id')
        .eq('topic_id', topic.id)
        .then(({ data }) => setSelectedQuestionIds(new Set((data ?? []).map((r) => r.question_id))));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic?.id]);

  async function handleSave() {
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    setSaving(true);
    setError(null);

    let videoSourceId: string | null = topic?.video_source_id ?? null;
    if (kind === 'video' && videoRef.trim()) {
      const videoPayload = { provider: videoProvider, provider_ref: videoRef.trim(), duration_seconds: durationSeconds };
      if (videoSource) {
        await supabase.from('video_sources').update(videoPayload).eq('id', videoSource.id);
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
      chapter_id: chapterId,
      subject_id: subjectId,
      course_id: courseId,
      title: title.trim(),
      sort_order: sortOrder,
      kind,
      duration_seconds: durationSeconds,
      video_source_id: kind === 'video' ? videoSourceId : null,
      article_body: kind !== 'video' ? articleBody.trim() || null : null,
      is_preview: isPreview,
    };

    let topicId = topic?.id;
    if (topic) {
      const { error: err } = await supabase.from('topics').update(payload).eq('id', topic.id);
      if (err) {
        setSaving(false);
        setError(err.message);
        return;
      }
    } else {
      const { data, error: err } = await supabase.from('topics').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        setError(err.message);
        return;
      }
      topicId = data.id;
    }

    await supabase.from('topic_questions').delete().eq('topic_id', topicId!);
    if (selectedQuestionIds.size > 0) {
      await supabase
        .from('topic_questions')
        .insert(Array.from(selectedQuestionIds).map((questionId) => ({ topic_id: topicId!, question_id: questionId })));
    }

    setSaving(false);
    onSaved();
  }

  return (
    <Modal
      title={topic ? 'Edit topic' : 'New topic'}
      onClose={onClose}
      width={680}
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
      <div className="tabs">
        <button className={`tab${section === 'content' ? ' active' : ''}`} onClick={() => setSection('content')}>
          Content
        </button>
        <button className={`tab${section === 'questions' ? ' active' : ''}`} onClick={() => setSection('questions')}>
          Questions ({selectedQuestionIds.size})
        </button>
      </div>

      {section === 'content' && (
        <>
          <div className="field">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Kind</label>
              <select value={kind} onChange={(e) => setKind(e.target.value as TopicKind)}>
                <option value="article">Article</option>
                <option value="video">Video</option>
                <option value="interactive">Interactive</option>
              </select>
            </div>
            <div className="field">
              <label>Duration (seconds)</label>
              <input type="number" min={0} value={durationSeconds} onChange={(e) => setDurationSeconds(Number(e.target.value))} />
            </div>
          </div>
          {kind === 'video' ? (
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
          ) : (
            <div className="field">
              <label>Body</label>
              <textarea rows={5} value={articleBody} onChange={(e) => setArticleBody(e.target.value)} />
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
                <input type="checkbox" id="topic-preview" checked={isPreview} onChange={(e) => setIsPreview(e.target.checked)} />
                <label htmlFor="topic-preview">Viewable without access</label>
              </div>
            </div>
          </div>
        </>
      )}

      {section === 'questions' && (
        <QuestionPicker
          selectedIds={selectedQuestionIds}
          onToggle={(id) =>
            setSelectedQuestionIds((prev) => {
              const next = new Set(prev);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              return next;
            })
          }
        />
      )}
    </Modal>
  );
}
