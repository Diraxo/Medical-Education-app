import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Lesson, Module } from '../../lib/types';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal } from '../../components/ui';
import { LessonEditorModal } from './LessonEditorModal';

export function CourseCurriculumTab({ courseId }: { courseId: string }) {
  const [modules, setModules] = useState<Module[] | null>(null);
  const [lessonsByModule, setLessonsByModule] = useState<Record<string, Lesson[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [addingModule, setAddingModule] = useState(false);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [deletingModule, setDeletingModule] = useState<Module | null>(null);
  const [moduleError, setModuleError] = useState<string | null>(null);
  const [lessonEditorFor, setLessonEditorFor] = useState<{ moduleId: string; lesson: Lesson | null } | null>(null);
  const [deletingLesson, setDeletingLesson] = useState<Lesson | null>(null);

  async function loadModules() {
    setError(null);
    const { data, error: err } = await supabase.from('modules').select('*').eq('course_id', courseId).order('sort_order');
    if (err) {
      setError(err.message);
      return;
    }
    setModules(data);
  }

  async function loadLessons(moduleId: string) {
    const { data, error: err } = await supabase.from('lessons').select('*').eq('module_id', moduleId).order('sort_order');
    if (!err) setLessonsByModule((prev) => ({ ...prev, [moduleId]: data ?? [] }));
  }

  useEffect(() => {
    loadModules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  function toggleExpand(moduleId: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else {
        next.add(moduleId);
        if (!lessonsByModule[moduleId]) loadLessons(moduleId);
      }
      return next;
    });
  }

  async function handleAddModule() {
    if (!newModuleTitle.trim()) return;
    const { error: err } = await supabase.from('modules').insert({
      course_id: courseId,
      title: newModuleTitle.trim(),
      sort_order: modules?.length ?? 0,
    });
    if (err) {
      setModuleError(err.message);
      return;
    }
    setNewModuleTitle('');
    setAddingModule(false);
    setModuleError(null);
    loadModules();
  }

  async function handleRenameModule() {
    if (!editingModule) return;
    const { error: err } = await supabase
      .from('modules')
      .update({ title: editingModule.title })
      .eq('id', editingModule.id);
    if (err) {
      setModuleError(err.message);
      return;
    }
    setEditingModule(null);
    loadModules();
  }

  async function handleDeleteModule() {
    if (!deletingModule) return;
    const { error: err } = await supabase.from('modules').delete().eq('id', deletingModule.id);
    if (err) {
      setModuleError(
        err.message.includes('violates foreign key')
          ? 'Delete or move this module’s lessons first.'
          : err.message,
      );
      return;
    }
    setDeletingModule(null);
    loadModules();
  }

  async function handleDeleteLesson() {
    if (!deletingLesson) return;
    const { error: err } = await supabase.from('lessons').delete().eq('id', deletingLesson.id);
    if (!err) {
      loadLessons(deletingLesson.module_id);
    }
    setDeletingLesson(null);
  }

  if (error) return <ErrorBlock message={error} onRetry={loadModules} />;
  if (!modules) return <LoadingBlock />;

  return (
    <div>
      {moduleError && <Banner kind="error">{moduleError}</Banner>}
      {modules.length === 0 && (
        <EmptyBlock title="No modules yet" message="Add the first module to start building this course's curriculum." />
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {modules.map((m) => (
          <div className="card" key={m.id}>
            <div
              className="card-pad"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
              onClick={() => toggleExpand(m.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{expanded.has(m.id) ? '▾' : '▸'}</span>
                <strong>{m.title}</strong>
                <span className="text-faint">({lessonsByModule[m.id]?.length ?? '…'})</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setLessonEditorFor({ moduleId: m.id, lesson: null })}
                >
                  Add lesson
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setEditingModule(m)}>
                  Rename
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => setDeletingModule(m)}>
                  Delete
                </button>
              </div>
            </div>
            {expanded.has(m.id) && (
              <div style={{ borderTop: '1px solid var(--color-border)' }}>
                {!lessonsByModule[m.id] && <LoadingBlock />}
                {lessonsByModule[m.id]?.length === 0 && (
                  <div className="state-block">
                    <p>No lessons in this module yet.</p>
                  </div>
                )}
                {lessonsByModule[m.id]?.map((l) => (
                  <div
                    key={l.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 20px',
                      borderBottom: '1px solid var(--color-border)',
                    }}
                  >
                    <div>
                      <strong>{l.title}</strong>{' '}
                      <span className="text-faint">
                        · {l.kind} · {Math.round(l.duration_seconds / 60)} min {l.is_preview ? '· preview' : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setLessonEditorFor({ moduleId: m.id, lesson: l })}
                      >
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeletingLesson(l)}>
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

      <button className="btn btn-secondary" style={{ marginTop: 14 }} onClick={() => setAddingModule(true)}>
        Add module
      </button>

      {addingModule && (
        <Modal
          title="New module"
          onClose={() => setAddingModule(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setAddingModule(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleAddModule}>
                Add
              </button>
            </>
          }
        >
          <div className="field">
            <label>Title</label>
            <input value={newModuleTitle} onChange={(e) => setNewModuleTitle(e.target.value)} autoFocus />
          </div>
        </Modal>
      )}

      {editingModule && (
        <Modal
          title="Rename module"
          onClose={() => setEditingModule(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setEditingModule(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleRenameModule}>
                Save
              </button>
            </>
          }
        >
          <div className="field">
            <label>Title</label>
            <input
              value={editingModule.title}
              onChange={(e) => setEditingModule({ ...editingModule, title: e.target.value })}
              autoFocus
            />
          </div>
        </Modal>
      )}

      {deletingModule && (
        <ConfirmDialog
          title="Delete module"
          message={`Delete "${deletingModule.title}"? Its lessons must be empty or this will fail.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDeleteModule}
          onCancel={() => setDeletingModule(null)}
        />
      )}

      {deletingLesson && (
        <ConfirmDialog
          title="Delete lesson"
          message={`Delete "${deletingLesson.title}"? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDeleteLesson}
          onCancel={() => setDeletingLesson(null)}
        />
      )}

      {lessonEditorFor && (
        <LessonEditorModal
          courseId={courseId}
          moduleId={lessonEditorFor.moduleId}
          lesson={lessonEditorFor.lesson}
          existingCount={lessonsByModule[lessonEditorFor.moduleId]?.length ?? 0}
          onClose={() => setLessonEditorFor(null)}
          onSaved={() => {
            loadLessons(lessonEditorFor.moduleId);
            setLessonEditorFor(null);
          }}
        />
      )}
    </div>
  );
}
