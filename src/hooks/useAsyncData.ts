import { useCallback, useEffect, useRef, useState } from 'react';

export interface AsyncDataState<T> {
  data: T | undefined;
  loading: boolean;
  error: Error | undefined;
  refetch: () => void;
}

/**
 * Wraps any repository call with loading/error/data state so screens get a
 * consistent shape to render skeletons, error states, and empty states from
 * (Section 22 of the spec) instead of each screen inventing its own.
 */
export function useAsyncData<T>(fn: () => Promise<T>, deps: ReadonlyArray<unknown> = []): AsyncDataState<T> {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error>();
  const requestId = useRef(0);

  const load = useCallback(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError(undefined);
    fn()
      .then((result) => {
        if (requestId.current === id) setData(result);
      })
      .catch((e) => {
        if (requestId.current === id) setError(e instanceof Error ? e : new Error('Unknown error'));
      })
      .finally(() => {
        if (requestId.current === id) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, refetch: load };
}
