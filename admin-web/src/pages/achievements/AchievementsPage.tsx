import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Achievement } from '../../lib/types';
import type { Database } from '../../lib/database.types';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal } from '../../components/ui';

type AchievementKind = Database['public']['Enums']['achievement_kind'];

const KIND_OPTIONS: { value: AchievementKind; label: string }[] = [
  { value: 'streak_milestone', label: 'Streak milestone' },
  { value: 'course_completion', label: 'Course completion' },
  { value: 'quiz_mastery', label: 'Quiz mastery' },
  { value: 'weekly_goal', label: 'Weekly goal' },
  { value: 'first_course', label: 'First course' },
  { value: 'note_taker', label: 'Note taker' },
];

const KIND_LABEL: Record<string, string> = Object.fromEntries(KIND_OPTIONS.map((k) => [k.value, k.label]));

/**
 * achievements = catalog definitions (this page). user_achievements are
 * student-earned junction rows, written only by the trusted system that
 * detects the achievement being earned — never created here, and
 * user_achievements RLS (016_notifications_gamification.sql) stays
 * owner-select-only/no client insert either way.
 */
export function AchievementsPage() {
  const [items, setItems] = useState<Achievement[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Achievement | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Achievement | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    const { data, error: err } = await supabase.from('achievements').select('*').order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setItems(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    setDeleteError(null);
    const { error: err } = await supabase.from('achievements').delete().eq('id', deleting.id);
    setBusy(false);
    if (err) {
      setDeleteError(
        err.message.includes('violates foreign key')
          ? 'Students have already earned this achievement, so it can’t be deleted. Edit its title/description/icon instead.'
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
        title="Achievements"
        subtitle="Gamification catalog students can earn (streaks, course completion, quiz mastery…). Earned records (user_achievements) are written by the app, not here."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            New achievement
          </button>
        }
      />
      {error && <ErrorBlock message={error} onRetry={load} />}
      {!error && !items && <LoadingBlock />}
      {!error && items && items.length === 0 && (
        <EmptyBlock title="No achievements yet" message="Create one (e.g. a 7-day streak badge) to start rewarding students." />
      )}
      {!error && items && items.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Icon</th>
                <th>Title</th>
                <th>Kind</th>
                <th>Description</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td className="mono text-muted">{a.icon}</td>
                  <td>
                    <strong>{a.title}</strong>
                  </td>
                  <td>{KIND_LABEL[a.kind] ?? a.kind}</td>
                  <td className="text-faint">{a.description.length > 80 ? `${a.description.slice(0, 80)}…` : a.description}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing(a)}>
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleting(a)}>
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
        <AchievementFormModal
          item={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete achievement"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete <strong>{deleting.title}</strong>? This cannot be undone.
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

function AchievementFormModal({
  item,
  onClose,
  onSaved,
}: {
  item: Achievement | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [icon, setIcon] = useState(item?.icon ?? '');
  const [kind, setKind] = useState<AchievementKind>(item?.kind ?? 'streak_milestone');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!title.trim() || !description.trim() || !icon.trim()) {
      setError('Title, description, and icon are required.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = { title: title.trim(), description: description.trim(), icon: icon.trim(), kind };
    const { error: err } = item
      ? await supabase.from('achievements').update(payload).eq('id', item.id)
      : await supabase.from('achievements').insert(payload);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    onSaved();
  }

  return (
    <Modal
      title={item ? 'Edit achievement' : 'New achievement'}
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
        <label>Title</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="7-Day Streak" />
      </div>
      <div className="field">
        <label>Description</label>
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Study 7 days in a row." />
      </div>
      <div className="field-row">
        <div className="field">
          <label>Icon (Expo vector-icons name)</label>
          <input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="flame-outline" />
        </div>
        <div className="field">
          <label>Kind</label>
          <select value={kind} onChange={(e) => setKind(e.target.value as AchievementKind)}>
            {KIND_OPTIONS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field-hint">Kind drives which app-side trigger can award this achievement — it doesn’t auto-create earned records.</div>
    </Modal>
  );
}
