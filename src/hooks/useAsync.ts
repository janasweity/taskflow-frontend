import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiError, toUserMessage } from '../api';

/**
 * Standard async state used by every data hook. FE-1 components render from this:
 *   status 'loading' -> spinner/skeleton, 'error' -> error message + retry, 'success' + empty -> empty state.
 */
export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';

export interface AsyncState<T> {
  status: AsyncStatus;
  data: T | undefined;
  /** UI-ready message, null when no error. */
  error: string | null;
}

export interface UseAsyncResult<T> extends AsyncState<T> {
  isLoading: boolean;
  /** Re-run the loader. */
  reload(): Promise<void>;
  /** Replace data locally (after a mutation) without refetching. */
  setData(update: T | ((prev: T | undefined) => T)): void;
}

/** Runs `loader` on mount and whenever `deps` change; aborts stale requests. */
export function useAsync<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
  opts: { enabled?: boolean } = {},
): UseAsyncResult<T> {
  const { enabled = true } = opts;
  const [state, setState] = useState<AsyncState<T>>({ status: enabled ? 'loading' : 'idle', data: undefined, error: null });
  const ctrl = useRef<AbortController | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const reload = useCallback(async () => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const data = await loaderRef.current(c.signal);
      if (!c.signal.aborted) setState({ status: 'success', data, error: null });
    } catch (e) {
      if (c.signal.aborted || (isApiError(e) && e.kind === 'ABORTED')) return;
      setState((s) => ({ ...s, status: 'error', error: toUserMessage(e) }));
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void reload();
    return () => ctrl.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, reload, ...deps]);

  const setData = useCallback((update: T | ((prev: T | undefined) => T)) => {
    setState((s) => ({
      ...s,
      status: 'success',
      data: typeof update === 'function' ? (update as (p: T | undefined) => T)(s.data) : update,
    }));
  }, []);

  return { ...state, isLoading: state.status === 'loading', reload, setData };
}
