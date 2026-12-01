import { USE_MOCK_API } from './config';
import { httpAdapter } from './http';
import { createMockAdapter } from './mock/mockAdapter';
export { DEMO_CREDENTIALS } from './mock/mockAdapter';
import type { ApiAdapter } from './types';

/** The single entry point UI code should use. Switch with VITE_USE_MOCK_API. */
export const api: ApiAdapter = USE_MOCK_API ? createMockAdapter({ seed: true }) : httpAdapter;

export { ApiError, isApiError, toUserMessage } from './errors';
export type { ApiErrorKind } from './errors';
export { onUnauthorized } from './client';
export { tokenStorage } from './tokenStorage';
export type { ApiAdapter, AuthApi, TasksApi, PlannerApi } from './types';
export { USE_MOCK_API } from './config';
