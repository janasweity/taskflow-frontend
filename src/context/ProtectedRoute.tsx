import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';

export interface ProtectedRouteProps {
  children: ReactNode;
  /** Shown while the stored session is being verified (GET /api/auth/me). FE-1 supplies the UI. */
  loading?: ReactNode;
  /**
   * Shown when signed out. Router-agnostic: pass a redirect element, e.g.
   *   react-router: <Navigate to="/login" replace />
   *   no router:    <LoginPage />
   */
  fallback: ReactNode;
}

/** Renders children only for authenticated users. Contains no styling (UI is owned by FE-1). */
export function ProtectedRoute({ children, loading = null, fallback }: ProtectedRouteProps) {
  const { status } = useAuth();
  if (status === 'checking') return <>{loading}</>;
  if (status !== 'authenticated') return <>{fallback}</>;
  return <>{children}</>;
}

/** Hook form, for custom route guards. */
export function useRequireAuth() {
  const { status, user } = useAuth();
  return { isChecking: status === 'checking', isAuthenticated: status === 'authenticated', user };
}
