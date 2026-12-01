import { useCallback, useRef, useState } from 'react';
import { api, toUserMessage } from '../api';
import type { CurrentPlan, PlannerPreviewRequest, PlanPreview } from '../types/api';
import { useAsync } from './useAsync';

/**
 * Integration interface for the future AI Planner.
 * Endpoints (/api/planner/preview|apply|current) are UNVERIFIED until the backend ships them.
 * Flow: requestPreview() -> user reviews `preview` -> applyPreview() -> `current` updates.
 */
export interface UsePlannerResult {
  preview: PlanPreview | null;
  previewStatus: 'idle' | 'loading' | 'ready' | 'error';
  applyStatus: 'idle' | 'applying' | 'applied' | 'error';
  error: string | null;
  current: CurrentPlan | null;
  currentLoading: boolean;
  currentError: string | null;
  requestPreview(req?: PlannerPreviewRequest): Promise<PlanPreview | null>;
  applyPreview(): Promise<CurrentPlan | null>;
  discardPreview(): void;
  reloadCurrent(): Promise<void>;
}

export function usePlanner(opts: { loadCurrent?: boolean } = {}): UsePlannerResult {
  const cur = useAsync<CurrentPlan | null>((s) => api.planner.current(s), [], { enabled: opts.loadCurrent ?? false });
  const [preview, setPreview] = useState<PlanPreview | null>(null);
  const [previewStatus, setPreviewStatus] = useState<UsePlannerResult['previewStatus']>('idle');
  const [applyStatus, setApplyStatus] = useState<UsePlannerResult['applyStatus']>('idle');
  const [error, setError] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const { setData } = cur;

  const requestPreview = useCallback(async (req: PlannerPreviewRequest = {}) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setPreviewStatus('loading');
    setApplyStatus('idle');
    setError(null);
    try {
      const p = await api.planner.preview(req, c.signal);
      if (c.signal.aborted) return null;
      setPreview(p);
      setPreviewStatus('ready');
      return p;
    } catch (e) {
      if (c.signal.aborted) return null;
      setError(toUserMessage(e));
      setPreviewStatus('error');
      return null;
    }
  }, []);

  const applyPreview = useCallback(async () => {
    if (!preview) return null;
    setApplyStatus('applying');
    setError(null);
    try {
      const plan = await api.planner.apply({ previewId: preview.previewId });
      setData(plan);
      setApplyStatus('applied');
      return plan;
    } catch (e) {
      setError(toUserMessage(e));
      setApplyStatus('error');
      return null;
    }
  }, [preview, setData]);

  const discardPreview = useCallback(() => {
    ctrl.current?.abort();
    setPreview(null);
    setPreviewStatus('idle');
    setApplyStatus('idle');
    setError(null);
  }, []);

  return {
    preview,
    previewStatus,
    applyStatus,
    error,
    current: cur.data ?? null,
    currentLoading: cur.isLoading,
    currentError: cur.error,
    requestPreview,
    applyPreview,
    discardPreview,
    reloadCurrent: cur.reload,
  };
}
