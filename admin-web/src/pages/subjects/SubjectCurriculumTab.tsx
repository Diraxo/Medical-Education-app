import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Chapter, Topic } from '../../lib/types';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal, StatusBadge } from '../../components/ui';
import { TopicEditorModal } from './TopicEditorModal';

export function SubjectCurriculumTab({ subjectId, courseId }: { subjectId: string; courseId: string | null }) {
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [topicsByChapter, setTopicsByChapter] = useState<Record<string, Topic[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [addingChapter, setAddingChapter] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [deletingChapter, setDeletingChapter] = useState<Chapter | null>(null);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [topicEditorFor, setTopicEditorFor] = useState<{ chapterId: string; topic: Topic | null } | null>(null);
  const [deletingTopic, setDeletingTopic] = useState<Topic | null>(null);

  async function loadChapters() {
    setError(null);
    const { data, error: err } = await supabase.from('chapters').select('*').eq('subject_id', subjectId).order('sort_order');
    if (err) {
      setError(err.message);
      return;
    }
    setChapters(data);
  }

  async function loadTopics(chapterId: string) {
    const { data, error: err } = await supabase.from('topics').select('*').eq('chapter_id', chapterId).order('sort_order');
    if (!err) setTopicsByChapter((prev) => ({ ...prev, [chapterId]: data ?? [] }));
  }

  useEffect(() => {
    loadChapters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]);

  function toggleExpand(chapterId: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(chapterId)) next.delete(chapterId);
      else {
        next.add(chapterId);
        if (!topicsByChapter[chapterId]) loadTopics(chapterId);
      }
      return next;
    });
  }

  async function handleAddChapter() {
    if (!newChapterTitle.trim()) return;
    const { error: err } = await supabase.from('chapters').insert({
      subject_id: subjectId,
      course_id: courseId,
      title: newChapterTitle.trim(),
      sort_order: chapters?.length ?? 0,
    });
    if (err) {
      setChapterError(err.message);
      return;
    }
    setNewChapterTitle('');
    setAddingChapter(false);
    setChapterError(null);
    loadChapters();
  }

  async function handleSaveChapter() {
    if (!editingChapter) return;
    const { error: err } = await supabase
      .from('chapters')
      .update({ title: editingChapter.title, status: editingChapter.status })
      .eq('id', editingChapter.id);
    if (err) {
      setChapterError(err.message);
      return;
    }
    setEditingChapter(null);
    loadChapters();
  }

  async function handleDeleteChapter() {
    if (!deletingChapter) return;
    const { error: err } = await supabase.from('chapters').delete().eq('id', deletingChapter.id);
    if (err) {
      setChapterError(err.message.includes('violates foreign key') ? 'Remove this chapter’s topics first.' : err.message);
      return;
    }
    setDeletingChapter(null);
    loadChapters();
  }

  async function handleDeleteTopic() {
    if (!deletingTopic) return;
    const { error: err } = await supabase.from('topics').delete().eq('id', deletingTopic.id);
    if (!err) loadTopics(deletingTopic.chapter_id);
    setDeletingTopic(null);
  }

  if (error) return <ErrorBlock message={error} onRetry={loadChapters} />;
  if (!chapters) return <LoadingBlock />;

  return (
    <div>
      {chapterError && <Banner kind="error">{chapterError}</Banner>}
      {chapters.length === 0 && (
        <EmptyBlock title="No chapters yet" message="Add the first chapter to start building this subject's tree." />
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {chapters.map((c) => (
          <div className="card" key={c.id}>
            <div
              className="card-pad"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
              onClick={() => toggleExpand(c.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{expanded.has(c.id) ? '▾' : '▸'}</span>
                <strong>{c.title}</strong>
                <StatusBadge status={c.status} />
                <span className="text-faint">({topicsByChapter[c.id]?.length ?? '…'} topics)</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setTopicEditorFor({ chapterId: c.id, topic: null })}
                >
                  Add topic
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setEditingChapter(c)}>
                  Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => setDeletingChapter(c)}>
                  Delete
                </button>
              </div>
            </div>
            {expanded.has(c.id) && (
              <div style={{ borderTop: '1px solid var(--color-border)' }}>
                {!topicsByChapter[c.id] && <LoadingBlock />}
                {topicsByChapter[c.id]?.length === 0 && (
                  <div className="state-block">
                    <p>No topics in this chapter yet.</p>
                  </div>
                )}
                {topicsByChapter[c.id]?.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 20px',
                      borderBottom: '1px solid var(--color-border)',
                    }}
                  >
                    <div>
                      <strong>{t.title}</strong>{' '}
                      <span className="text-faint">
                        · {t.kind} {t.is_preview ? '· preview' : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setTopicEditorFor({ chapterId: c.id, topic: t })}
                      >
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeletingTopic(t)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <button className="btn btn-secondary" style={{ marginTop: 14 }} onClick={() => setAddingChapter(true)}>
        Add chapter
      </button>

      {addingChapter && (
        <Modal
          title="New chapter"
          onClose={() => setAddingChapter(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setAddingChapter(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleAddChapter}>
                Add
              </button>
            </>
          }
        >
          <div className="field">
            <label>Title</label>
            <input value={newChapterTitle} onChange={(e) => setNewChapterTitle(e.target.value)} autoFocus />
          </div>
        </Modal>
      )}

      {editingChapter && (
        <Modal
          title="Edit chapter"
          onClose={() => setEditingChapter(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setEditingChapter(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSaveChapter}>
                Save
              </button>
            </>
          }
        >
          <div className="field">
            <label>Title</label>
            <input
              value={editingChapter.title}
              onChange={(e) => setEditingChapter({ ...editingChapter, title: e.target.value })}
              autoFocus
            />
          </div>
          <div className="field">
            <label>Status</label>
            <select
              value={editingChapter.status}
              onChange={(e) => setEditingChapter({ ...editingChapter, status: e.target.value as Chapter['status'] })}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
        </Modal>
      )}

      {deletingChapter && (
        <ConfirmDialog
          title="Delete chapter"
          message={`Delete "${deletingChapter.title}"? Its topics must be empty or this will fail.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDeleteChapter}
          onCancel={() => setDeletingChapter(null)}
        />
      )}

      {deletingTopic && (
        <ConfirmDialog
          title="Delete topic"
          message={`Delete "${deletingTopic.title}"? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDeleteTopic}
          onCancel={() => setDeletingTopic(null)}
        />
      )}

      {topicEditorFor && (
        <TopicEditorModal
          subjectId={subjectId}
          courseId={courseId}
          chapterId={topicEditorFor.chapterId}
          topic={topicEditorFor.topic}
          existingCount={topicsByChapter[topicEditorFor.chapterId]?.length ?? 0}
          onClose={() => setTopicEditorFor(null)}
          onSaved={() => {
            loadTopics(topicEditorFor.chapterId);
            setTopicEditorFor(null);
          }}
        />
      )}
    </div>
  );
}
