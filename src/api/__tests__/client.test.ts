import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { __setFetch, apiRequest, onUnauthorized, unwrap } from '../client';
import { ApiError, toUserMessage } from '../errors';
import { normalizeAuthResponse } from '../http';
import { tokenStorage } from '../tokenStorage';

const json = (status: number, body: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('apiRequest', () => {
  beforeEach(() => tokenStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('sends JSON body and Bearer token', async () => {
    tokenStorage.set('abc.def.ghi');
    const f = vi.fn(async (..._a: Parameters<typeof fetch>) => json(200, { ok: 1 }));
    __setFetch(f as unknown as typeof fetch);
    await apiRequest('/api/tasks', { method: 'POST', body: { title: 'x' } });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('/api/tasks');
    const h = init!.headers as Record<string, string>;
    expect(h.Authorization).toBe('Bearer abc.def.ghi');
    expect(h['Content-Type']).toBe('application/json');
    expect(init!.body).toBe('{"title":"x"}');
  });

  it('omits token when auth:false', async () => {
    tokenStorage.set('t');
    const f = vi.fn(async (..._a: Parameters<typeof fetch>) => json(200, {}));
    __setFetch(f as unknown as typeof fetch);
    await apiRequest('/api/auth/login', { method: 'POST', body: {}, auth: false });
    expect((f.mock.calls[0][1]!.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('maps 422 with Express message to VALIDATION ApiError', async () => {
    __setFetch((async () => json(422, { errors: [{ msg: 'Title required' }] })) as typeof fetch);
    await expect(apiRequest('/api/tasks')).rejects.toMatchObject({ kind: 'VALIDATION', status: 422, message: 'Title required' });
  });

  it('fires onUnauthorized on 401', async () => {
    const spy = vi.fn();
    const off = onUnauthorized(spy);
    __setFetch((async () => json(401, { message: 'jwt expired' })) as typeof fetch);
    await expect(apiRequest('/api/auth/me')).rejects.toBeInstanceOf(ApiError);
    expect(spy).toHaveBeenCalledOnce();
    off();
  });

  it('maps network failure and 204', async () => {
    __setFetch((async () => { throw new TypeError('fail'); }) as typeof fetch);
    await expect(apiRequest('/x')).rejects.toMatchObject({ kind: 'NETWORK' });
    __setFetch((async () => new Response(null, { status: 204 })) as typeof fetch);
    await expect(apiRequest('/x', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('hides server error details from users', () => {
    expect(toUserMessage(new ApiError('stack trace...', 500, 'SERVER'))).not.toContain('stack');
  });
});

describe('response normalization (UNVERIFIED shapes)', () => {
  it('unwraps {data}, {tasks} and raw arrays', () => {
    expect(unwrap([1], 'tasks')).toEqual([1]);
    expect(unwrap({ tasks: [1] }, 'tasks')).toEqual([1]);
    expect(unwrap({ data: { tasks: [2] } }, 'tasks')).toEqual([2]);
  });
  it('normalizes auth response and rejects bad shapes', () => {
    const user = { id: '1', email: 'a@b.c' };
    expect(normalizeAuthResponse({ token: 't', user })).toEqual({ token: 't', user });
    expect(normalizeAuthResponse({ data: { accessToken: 't', user } }).token).toBe('t');
    expect(() => normalizeAuthResponse({ user })).toThrow(ApiError);
  });
});
