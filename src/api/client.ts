import { API_BASE_URL, REQUEST_TIMEOUT_MS } from './config';
import { ApiError, extractErrorMessage, kindFromStatus } from './errors';
import { tokenStorage } from './tokenStorage';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  /** Serialized as JSON. */
  body?: unknown;
  /** Attach the stored JWT (default true). */
  auth?: boolean;
  signal?: AbortSignal;
  timeoutMs?: number;
}

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

/** AuthContext subscribes here so any 401 on an authenticated call logs the user out. */
export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

/** Injectable for tests. */
let fetchImpl: typeof fetch = (...args) => fetch(...args);
export function __setFetch(f: typeof fetch): void {
  fetchImpl = f;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal, timeoutMs = REQUEST_TIMEOUT_MS } = opts;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = tokenStorage.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  // Combine caller abort + timeout.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const onCallerAbort = () => controller.abort();
  signal?.addEventListener('abort', onCallerAbort);

  let res: Response;
  try {
    res = await fetchImpl(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    if (timedOut) throw new ApiError('Request timed out', 0, 'TIMEOUT');
    if (signal?.aborted) throw new ApiError('Request cancelled', 0, 'ABORTED');
    throw new ApiError('Network error', 0, 'NETWORK');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (res.ok) throw new ApiError('Invalid JSON in response', res.status, 'PARSE');
      data = text;
    }
  }

  if (!res.ok) {
    const kind = kindFromStatus(res.status);
    if (kind === 'UNAUTHORIZED' && auth) unauthorizedListeners.forEach((l) => l());
    throw new ApiError(extractErrorMessage(data) ?? `Request failed (${res.status})`, res.status, kind, data);
  }

  return data as T;
}

/**
 * UNVERIFIED response envelopes: accept either the raw value or { data: value } / { [key]: value }.
 * Kept in one place so it can be tightened once the backend contract is confirmed.
 */
export function unwrap<T>(raw: unknown, key?: string): T {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const r = raw as Record<string, unknown>;
    if (key && key in r) return r[key] as T;
    if ('data' in r) return unwrap<T>(r.data, key);
  }
  return raw as T;
}
