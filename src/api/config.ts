/**
 * Frontend API configuration.
 * Only the PUBLIC backend URL is read here. Never put secrets in VITE_* variables:
 * they are bundled into the browser JavaScript.
 */
const rawBase = import.meta.env.VITE_API_BASE_URL ?? '';

/** Backend origin without trailing slash. Empty string = same origin (e.g. Vite dev proxy). */
export const API_BASE_URL = rawBase.replace(/\/+$/, '');

/** When true, the app uses the in-memory mock adapter instead of HTTP. */
export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API === 'true';

/** Default request timeout in ms. */
export const REQUEST_TIMEOUT_MS = 15_000;
