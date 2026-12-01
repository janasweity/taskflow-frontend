import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { api, onUnauthorized, tokenStorage, toUserMessage } from '../api';
import type { LoginInput, RegisterInput, User } from '../types/api';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  /** True while login/register is in flight. */
  submitting: boolean;
  /** Last login/register error, ready to display. */
  error: string | null;
  login(input: LoginInput): Promise<boolean>;
  register(input: RegisterInput): Promise<boolean>;
  logout(): void;
  clearError(): void;
  /** Re-fetch the current user (GET /api/auth/me). */
  refreshUser(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() => (tokenStorage.get() ? 'checking' : 'unauthenticated'));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const refreshUser = useCallback(async () => {
    if (!tokenStorage.get()) {
      setStatus('unauthenticated');
      return;
    }
    try {
      const me = await api.auth.me();
      if (mounted.current) {
        setUser(me);
        setStatus('authenticated');
      }
    } catch {
      // Invalid/expired token or network failure on startup: treat as signed out.
      if (mounted.current) logout();
    }
  }, [logout]);

  // Restore session on load.
  useEffect(() => {
    mounted.current = true;
    void refreshUser();
    return () => {
      mounted.current = false;
    };
  }, [refreshUser]);

  // Any 401 from an authenticated request ends the session.
  useEffect(() => onUnauthorized(logout), [logout]);

  const run = useCallback(async (fn: () => ReturnType<typeof api.auth.login>) => {
    setSubmitting(true);
    setError(null);
    try {
      const { token, user } = await fn();
      tokenStorage.set(token);
      setUser(user);
      setStatus('authenticated');
      return true;
    } catch (e) {
      setError(toUserMessage(e));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const login = useCallback((input: LoginInput) => run(() => api.auth.login(input)), [run]);
  const register = useCallback((input: RegisterInput) => run(() => api.auth.register(input)), [run]);
  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, submitting, error, login, register, logout, clearError, refreshUser }),
    [user, status, submitting, error, login, register, logout, clearError, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
