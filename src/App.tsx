import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { Spinner } from './components/ui';
import { useAuth } from './context/AuthContext';
import { ProtectedRoute } from './context/ProtectedRoute';
import { TasksProvider } from './context/TasksContext';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { OnboardingPage, hasOnboarded } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { PlannerPage } from './pages/PlannerPage';
import { SchedulePage } from './pages/SchedulePage';
import { TaskDetailsPage } from './pages/TaskDetailsPage';
import { TasksPage } from './pages/TasksPage';

const FullPageSpinner = () => (
  <div className="grid min-h-dvh place-items-center text-deep">
    <Spinner size={36} />
  </div>
);

/** Evaluated at redirect time (not when App first rendered). */
function SignedOutRedirect() {
  return <Navigate to={hasOnboarded() ? '/login' : '/welcome'} replace />;
}

/** Signed-in users skip the login/register pages. */
function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === 'checking') return <FullPageSpinner />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/welcome" element={<GuestOnly><OnboardingPage /></GuestOnly>} />
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route
        element={
          <ProtectedRoute loading={<FullPageSpinner />} fallback={<SignedOutRedirect />}>
            <TasksProvider>
              <AppLayout />
            </TasksProvider>
          </ProtectedRoute>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="tasks/:id" element={<TaskDetailsPage />} />
        <Route path="planner" element={<PlannerPage />} />
        <Route path="schedule" element={<SchedulePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
