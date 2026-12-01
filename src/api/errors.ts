export type ApiErrorKind =
  | 'NETWORK' // request never reached the server / no response
  | 'TIMEOUT'
  | 'ABORTED'
  | 'UNAUTHORIZED' // 401
  | 'FORBIDDEN' // 403
  | 'NOT_FOUND' // 404
  | 'VALIDATION' // 400 / 422
  | 'CONFLICT' // 409
  | 'SERVER' // 5xx
  | 'PARSE' // invalid JSON in a success response
  | 'UNKNOWN';

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  /** Field errors or raw error payload from the backend, if any. */
  readonly details?: unknown;

  constructor(message: string, status: number, kind: ApiErrorKind, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.details = details;
  }
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 400 || status === 422) return 'VALIDATION';
  if (status === 409) return 'CONFLICT';
  if (status >= 500) return 'SERVER';
  return 'UNKNOWN';
}

/**
 * Pull a readable message out of common Express error bodies:
 * { message }, { error }, { error: { message } }, { errors: [{ msg | message }] }.
 */
export function extractErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== 'object') return typeof body === 'string' && body ? body : undefined;
  const b = body as Record<string, unknown>;
  if (typeof b.message === 'string') return b.message;
  if (typeof b.error === 'string') return b.error;
  if (b.error && typeof b.error === 'object' && typeof (b.error as Record<string, unknown>).message === 'string') {
    return (b.error as Record<string, string>).message;
  }
  if (Array.isArray(b.errors) && b.errors.length) {
    const first = b.errors[0] as Record<string, unknown>;
    if (typeof first?.msg === 'string') return first.msg;
    if (typeof first?.message === 'string') return first.message;
  }
  return undefined;
}

const FALLBACK: Record<ApiErrorKind, string> = {
  NETWORK: 'Cannot reach the server. Check your connection and try again.',
  TIMEOUT: 'The server took too long to respond. Try again.',
  ABORTED: 'Request cancelled.',
  UNAUTHORIZED: 'Your session has expired. Please log in again.',
  FORBIDDEN: 'You do not have permission to do this.',
  NOT_FOUND: 'The requested item was not found.',
  VALIDATION: 'Some fields are invalid. Please check and try again.',
  CONFLICT: 'This conflicts with existing data.',
  SERVER: 'Something went wrong on the server. Try again later.',
  PARSE: 'Unexpected response from the server.',
  UNKNOWN: 'Something went wrong. Try again.',
};

/** Message safe to show in the UI. Server messages are preferred for 4xx; 5xx uses a generic text. */
export function toUserMessage(e: unknown): string {
  if (isApiError(e)) {
    if (e.kind === 'SERVER') return FALLBACK.SERVER;
    return e.message || FALLBACK[e.kind];
  }
  return FALLBACK.UNKNOWN;
}

export { FALLBACK as ERROR_FALLBACK_MESSAGES };
