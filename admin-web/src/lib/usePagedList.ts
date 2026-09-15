import { useCallback, useEffect, useRef, useState } from 'react';

export interface PagedResult<T> {
  rows: T[];
  count: number;
}

export interface UsePagedListOptions<T> {
  pageSize?: number;
  /** Re-run (and reset to page 1) whenever any value in this array changes — e.g. search text, filters. */
  deps: unknown[];
  fetcher: (params: { from: number; to: number }) => Promise<PagedResult<T>>;
}

/**
 * Server-side pagination for admin tables backed by thousands of rows.
 * Never loads a whole table into the browser — every page issues a ranged
 * Supabase query (`.range(from, to)`) plus an exact count.
 */
export function usePagedList<T>({ pageSize = 25, deps, fetcher }: UsePagedListOptions<T>) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<T[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  // Reset to page 1 whenever filters/search change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setPage(1);
  }, deps);

  const load = useCallback(
    async (targetPage: number) => {
      const id = ++requestId.current;
      setLoading(true);
      setError(null);
      const from = (targetPage - 1) * pageSize;
      const to = from + pageSize - 1;
      try {
        const result = await fetcherRef.current({ from, to });
        if (id !== requestId.current) return;
        setRows(result.rows);
        setCount(result.count);
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err instanceof Error ? err.message : 'Failed to load data.');
        setRows([]);
        setCount(0);
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [pageSize],
  );

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, ...deps]);

  const totalPages = Math.max(1, Math.ceil(count / pageSize));

  return {
    rows,
    count,
    page,
    totalPages,
    pageSize,
    loading,
    error,
    setPage,
    reload: () => load(page),
  };
}
