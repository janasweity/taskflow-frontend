/**
 * "Redirect back after login" helpers.
 * ProtectedRoute's fallback (SignedOutRedirect in App.tsx) puts the page the user
 * wanted into router state as `{ from: location }`; onboarding and the login/register
 * pages pass it along, and after a successful sign-in we navigate there.
 */

export interface FromState {
  from?: { pathname?: unknown; search?: unknown; hash?: unknown };
}

const GUEST_PATHS = ['/login', '/register', '/welcome'];

/** Keep only the `from` part of router state so it can be forwarded between guest pages. */
export function forwardFrom(state: unknown): FromState | undefined {
  const from = (state as FromState | null | undefined)?.from;
  return from ? { from } : undefined;
}

/** Where to go after login/register. Only same-app paths are accepted; defaults to "/". */
export function postLoginPath(state: unknown): string {
  const from = (state as FromState | null | undefined)?.from;
  const p = from?.pathname;
  if (typeof p !== 'string' || !p.startsWith('/') || p.startsWith('//') || GUEST_PATHS.includes(p)) return '/';
  const search = typeof from?.search === 'string' ? from.search : '';
  const hash = typeof from?.hash === 'string' ? from.hash : '';
  return p + search + hash;
}
