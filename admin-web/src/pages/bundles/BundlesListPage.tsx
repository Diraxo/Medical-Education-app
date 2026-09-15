import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { CourseBundle } from '../../lib/types';
import { formatDualPrice } from '../../lib/types';
import { PageHeader } from '../../components/Layout';
import { EmptyBlock, ErrorBlock, LoadingBlock } from '../../components/ui';

export function BundlesListPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<CourseBundle[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('course_bundles')
      .select('*')
      .order('starts_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setRows(data);
      });
  }, []);

  return (
    <div className="page">
      <PageHeader
        title="Bundles"
        subtitle="Multi-course discount bundles. Buying one grants Enrollment in each included course."
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/bundles/new')}>
            New bundle
          </button>
        }
      />
      {error && <ErrorBlock message={error} />}
      {!error && !rows && <LoadingBlock />}
      {!error && rows && rows.length === 0 && <EmptyBlock title="No bundles yet" />}
      {!error && rows && rows.length > 0 && (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Mode</th>
                <th>Course count</th>
                <th>Price</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="row-clickable" onClick={() => navigate(`/bundles/${b.id}`)}>
                  <td>
                    <strong>{b.title}</strong>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{b.mode.replace('_', ' ')}</td>
                  <td>{b.course_count}</td>
                  <td>{formatDualPrice(b.bundle_price_etb, b.bundle_price_usd)}</td>
                  <td>
                    <span className={`badge badge-${b.is_active ? 'success' : 'neutral'}`}>{b.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
