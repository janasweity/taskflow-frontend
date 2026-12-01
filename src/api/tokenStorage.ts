/**
 * JWT storage.
 *
 * The backend contract (JWT in an Authorization: Bearer header) means the browser must hold
 * the token. It is kept in localStorage so a refresh keeps the session. Trade-off: any XSS can
 * read it, so never render untrusted HTML (no dangerouslySetInnerHTML with user/AI content).
 * If the backend later moves to httpOnly cookies, replace this module only.
 *
 * Rule: never console.log / send the token anywhere except the Authorization header.
 */
const KEY = 'taskflow.auth.token';

let memoryToken: string | null = null;

export const tokenStorage = {
  get(): string | null {
    if (memoryToken) return memoryToken;
    try {
      memoryToken = window.localStorage.getItem(KEY);
    } catch {
      /* storage unavailable (private mode / sandbox): memory only */
    }
    return memoryToken;
  },
  set(token: string): void {
    memoryToken = token;
    try {
      window.localStorage.setItem(KEY, token);
    } catch {
      /* ignore */
    }
  },
  clear(): void {
    memoryToken = null;
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};
