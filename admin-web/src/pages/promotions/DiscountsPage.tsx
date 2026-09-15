import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Discount } from '../../lib/types';
import { toDateInputValue } from '../../lib/types';
import { fetchCourseOptions, fetchTestOptions, type Option } from '../../lib/options';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, EmptyBlock, ErrorBlock, LoadingBlock, Modal } from '../../components/ui';

export function DiscountsPage() {
  const [rows, setRows] = useState<Discount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Discount | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Discount | null>(null);

  async function load() {
    setError(null);
    const { data, error: err } = await supabase.from('discounts').select('*').order('start_date', { ascending: false });
    if (err) setError(err.message);
    else setRows(data);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete() {
    if (!deleting) return;
    await supabase.from('discounts').delete().eq('id', deleting.id);
    setDeleting(null);
    load();
  }

  return (
    <div className="page">
      <PageHeader
        title="Discounts"
        subtitle="Percentage or fixed-amount price reductions applied to specific courses/tests. ETB and USD are always independent."
        actions={
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            New discount
          </button>
        }
      />
      {error && <ErrorBlock message={error} onRetry={load} />}
      {!error && !rows && <LoadingBlock />}
      {!error && rows && rows.length === 0 && <EmptyBlock title="No discounts yet" />}
      {!error && rows && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kind</th>
                <th>Value</th>
                <th>Window</th>
                <th>Usage</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td style={{ textTransform: 'capitalize' }}>{d.kind}</td>
                  <td>{d.kind === 'percentage' ? `${d.percent_value}%` : `${d.fixed_value_etb} ETB / $${d.fixed_value_usd}`}</td>
                  <td className="text-muted">
                    {new Date(d.start_date).toLocaleDateString()} → {new Date(d.end_date).toLocaleDateString()}
                  </td>
                  <td>
                    {d.usage_count}
                    {d.usage_limit ? ` / ${d.usage_limit}` : ''}
                  </td>
                  <td>
                    <span className={`badge badge-${d.is_active ? 'success' : 'neutral'}`}>{d.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing(d)}>
                        Edit
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleting(d)}>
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
        <DiscountFormModal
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
          title="Delete discount"
          message="Delete this discount? Courses/tests referencing it as their active_discount_id will need a new one set."
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function DiscountFormModal({ item, onClose, onSaved }: { item: Discount | null; onClose: () => void; onSaved: () => void }) {
  const [kind, setKind] = useState<'percentage' | 'fixed'>(item?.kind ?? 'percentage');
  const [percentValue, setPercentValue] = useState(item?.percent_value ?? 10);
  const [fixedEtb, setFixedEtb] = useState(item?.fixed_value_etb ?? 0);
  const [fixedUsd, setFixedUsd] = useState(item?.fixed_value_usd ?? 0);
  const [startDate, setStartDate] = useState(toDateInputValue(item?.start_date) || new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    toDateInputValue(item?.end_date) || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  );
  const [usageLimit, setUsageLimit] = useState<number | ''>(item?.usage_limit ?? '');
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [courses, setCourses] = useState<Option[]>([]);
  const [tests, setTests] = useState<Option[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCourseOptions().then(setCourses);
    fetchTestOptions().then(setTests);
    if (item) {
      supabase
        .from('discount_courses')
        .select('course_id')
        .eq('discount_id', item.id)
        .then(({ data }) => setSelectedCourseIds((data ?? []).map((r) => r.course_id)));
      supabase
        .from('discount_tests')
        .select('test_id')
        .eq('discount_id', item.id)
        .then(({ data }) => setSelectedTestIds((data ?? []).map((r) => r.test_id)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSave() {
    if (kind === 'percentage' && (percentValue < 0 || percentValue > 100)) {
      setError('Percent value must be between 0 and 100.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      kind,
      percent_value: kind === 'percentage' ? percentValue : null,
      fixed_value_etb: kind === 'fixed' ? fixedEtb : null,
      fixed_value_usd: kind === 'fixed' ? fixedUsd : null,
      start_date: new Date(`${startDate}T00:00:00`).toISOString(),
      end_date: new Date(`${endDate}T23:59:59`).toISOString(),
      usage_limit: usageLimit === '' ? null : usageLimit,
      is_active: isActive,
    };

    let discountId = item?.id;
    if (item) {
      const { error: err } = await supabase.from('discounts').update(payload).eq('id', item.id);
      if (err) {
        setSaving(false);
        setError(err.message);
        return;
      }
    } else {
      const { data, error: err } = await supabase.from('discounts').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        setError(err.message);
        return;
      }
      discountId = data.id;
    }

    await supabase.from('discount_courses').delete().eq('discount_id', discountId!);
    if (selectedCourseIds.length > 0) {
      await supabase.from('discount_courses').insert(selectedCourseIds.map((courseId) => ({ discount_id: discountId!, course_id: courseId })));
    }
    await supabase.from('discount_tests').delete().eq('discount_id', discountId!);
    if (selectedTestIds.length > 0) {
      await supabase.from('discount_tests').insert(selectedTestIds.map((testId) => ({ discount_id: discountId!, test_id: testId })));
    }

    setSaving(false);
    onSaved();
  }

  return (
    <Modal
      title={item ? 'Edit discount' : 'New discount'}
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
        <label>Kind</label>
        <select value={kind} onChange={(e) => setKind(e.target.value as 'percentage' | 'fixed')}>
          <option value="percentage">Percentage</option>
          <option value="fixed">Fixed amount</option>
        </select>
      </div>
      {kind === 'percentage' ? (
        <div className="field">
          <label>Percent off (0–100)</label>
          <input type="number" min={0} max={100} value={percentValue} onChange={(e) => setPercentValue(Number(e.target.value))} />
        </div>
      ) : (
        <div className="field-row">
          <div className="field">
            <label>Amount off (ETB)</label>
            <input type="number" min={0} value={fixedEtb} onChange={(e) => setFixedEtb(Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Amount off (USD)</label>
            <input type="number" min={0} value={fixedUsd} onChange={(e) => setFixedUsd(Number(e.target.value))} />
          </div>
        </div>
      )}
      <div className="field-row">
        <div className="field">
          <label>Start date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="field">
          <label>End date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Usage limit (optional)</label>
          <input type="number" min={0} value={usageLimit} onChange={(e) => setUsageLimit(e.target.value === '' ? '' : Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Status</label>
          <div className="checkbox-row" style={{ marginTop: 8 }}>
            <input type="checkbox" id="discount-active" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            <label htmlFor="discount-active">Active</label>
          </div>
        </div>
      </div>
      <div className="field">
        <label>Applies to courses</label>
        <div style={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {courses.map((c) => (
            <label key={c.id} className="checkbox-row" style={{ fontWeight: 400 }}>
              <input
                type="checkbox"
                checked={selectedCourseIds.includes(c.id)}
                onChange={(e) =>
                  setSelectedCourseIds((prev) => (e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)))
                }
              />
              {c.label}
            </label>
          ))}
        </div>
      </div>
      <div className="field">
        <label>Applies to tests (optional)</label>
        <div style={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {tests.map((t) => (
            <label key={t.id} className="checkbox-row" style={{ fontWeight: 400 }}>
              <input
                type="checkbox"
                checked={selectedTestIds.includes(t.id)}
                onChange={(e) =>
                  setSelectedTestIds((prev) => (e.target.checked ? [...prev, t.id] : prev.filter((x) => x !== t.id)))
                }
              />
              {t.label}
            </label>
          ))}
        </div>
      </div>
    </Modal>
  );
}
