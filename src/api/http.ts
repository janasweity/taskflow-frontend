import type { AuthResponse, CurrentPlan, PlanPreview, Task, User } from '../types/api';
import { apiRequest, unwrap } from './client';
import { ApiError } from './errors';
import type { ApiAdapter } from './types';

/**
 * UNVERIFIED: auth response shape. Accepts { token, user } (expected) or { accessToken, user },
 * optionally wrapped in { data }. Fails loudly instead of guessing further.
 */
export function normalizeAuthResponse(raw: unknown): AuthResponse {
  const r = unwrap<Record<string, unknown>>(raw) ?? {};
  const token = (r.token ?? r.accessToken) as unknown;
  const user = r.user as User | undefined;
  if (typeof token !== 'string' || !token || !user) {
    throw new ApiError('Unexpected auth response from server', 200, 'PARSE');
  }
  return { token, user };
}

const enc = encodeURIComponent;

export const httpAdapter: ApiAdapter = {
  kind: 'http',
  auth: {
    async register(input, signal) {
      return normalizeAuthResponse(await apiRequest('/api/auth/register', { method: 'POST', body: input, auth: false, signal }));
    },
    async login(input, signal) {
      return normalizeAuthResponse(await apiRequest('/api/auth/login', { method: 'POST', body: input, auth: false, signal }));
    },
    async me(signal) {
      return unwrap<User>(await apiRequest('/api/auth/me', { signal }), 'user');
    },
  },
  tasks: {
    async list(signal) {
      const v = unwrap<Task[]>(await apiRequest('/api/tasks', { signal }), 'tasks');
      if (!Array.isArray(v)) throw new ApiError('Unexpected tasks response', 200, 'PARSE');
      return v;
    },
    async get(id, signal) {
      return unwrap<Task>(await apiRequest(`/api/tasks/${enc(id)}`, { signal }), 'task');
    },
    async create(input, signal) {
      return unwrap<Task>(await apiRequest('/api/tasks', { method: 'POST', body: input, signal }), 'task');
    },
    async update(id, patch, signal) {
      return unwrap<Task>(await apiRequest(`/api/tasks/${enc(id)}`, { method: 'PATCH', body: patch, signal }), 'task');
    },
    async remove(id, signal) {
      await apiRequest<void>(`/api/tasks/${enc(id)}`, { method: 'DELETE', signal });
    },
  },
  planner: {
    async preview(req, signal) {
      return unwrap<PlanPreview>(await apiRequest('/api/planner/preview', { method: 'POST', body: req, signal }), 'preview');
    },
    async apply(req, signal) {
      return unwrap<CurrentPlan>(await apiRequest('/api/planner/apply', { method: 'POST', body: req, signal }), 'plan');
    },
    async current(signal) {
      try {
        return unwrap<CurrentPlan | null>(await apiRequest('/api/planner/current', { signal }), 'plan') ?? null;
      } catch (e) {
        if (e instanceof ApiError && e.kind === 'NOT_FOUND') return null;
        throw e;
      }
    },
  },
};
