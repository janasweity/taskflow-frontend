import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { BackgroundBlobs } from './Decor';
import { ThemeToggle } from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useTasksContext } from '../context/TasksContext';
import { isDueSoon, isOverdue } from '../hooks/taskUtils';
import { relativeDeadline } from '../lib/date';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useToast } from './Toast';
import { Avatar, IconButton, cx } from './ui';

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Dashboard', icon: 'home' },
  { to: '/tasks', label: 'My Tasks', icon: 'list' },
  { to: '/planner', label: 'AI Planner', icon: 'sparkle' },
  { to: '/schedule', label: 'My Schedule', icon: 'calendar' },
];

function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('flex items-center gap-2 text-xl font-black', className)}>
      <span className="grid size-9 place-items-center rounded-2xl bg-deep text-aqua">
        <Icon name="check" size={20} stroke={3} />
      </span>
      TaskFlow
    </span>
  );
}

function NotificationsBell() {
  const { tasks, status } = useTasksContext();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const warned = useRef(false);

  const overdue = tasks.filter((t) => isOverdue(t));
  const soon = tasks.filter((t) => isDueSoon(t));
  const items = [...overdue.map((t) => ({ t, kind: 'overdue' as const })), ...soon.map((t) => ({ t, kind: 'soon' as const }))];

  // One in-app reminder per session after the first successful load.
  useEffect(() => {
    if (status !== 'success' || warned.current) return;
    warned.current = true;
    if (overdue.length) toast.show(`You have ${overdue.length} overdue task${overdue.length > 1 ? 's' : ''}`, 'info');
    else if (soon.length) toast.show(`${soon.length} task${soon.length > 1 ? 's are' : ' is'} due in the next 24 hours`, 'info');
  }, [status, overdue.length, soon.length, toast]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <IconButton label={`Notifications (${items.length})`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Icon name="bell" />
        {items.length > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-rose-500 ring-2 ring-surface" />}
      </IconButton>
      {open && (
        <div className="glass animate-pop absolute right-0 top-14 z-30 w-[min(340px,calc(100vw-32px))] rounded-3xl p-3 shadow-xl">
          <p className="px-2 pb-2 font-extrabold">Notifications</p>
          {items.length === 0 ? (
            <p className="px-2 pb-3 text-sm text-mut">You're all caught up. Nothing overdue or due soon.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {items.map(({ t, kind }) => (
                <li key={t.id}>
                  <button
                    onClick={() => {
                      setOpen(false);
                      navigate(`/tasks/${t.id}`);
                    }}
                    className="flex w-full items-start gap-3 rounded-2xl p-2 text-left hover:bg-mint/60"
                  >
                    <span className={cx('mt-0.5 grid size-8 shrink-0 place-items-center rounded-full', kind === 'overdue' ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200')}>
                      <Icon name={kind === 'overdue' ? 'alert' : 'clock'} size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{t.title}</span>
                      <span className={cx('text-xs font-semibold', kind === 'overdue' ? 'text-rose-700 dark:text-rose-300' : 'text-mut')}>{relativeDeadline(t.deadline!)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { openEditor } = useTasksContext();
  const navigate = useNavigate();
  const location = useLocation();
  const name = user?.name || user?.email || 'You';

  return (
    <div className="min-h-dvh md:flex">
      <BackgroundBlobs />
      {/* Desktop sidebar */}
      <aside className="glass sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 border-y-0 border-l-0 p-6 md:flex">
        <Logo />
        <nav className="flex flex-col gap-1" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cx('flex min-h-12 items-center gap-3 rounded-full px-4 font-bold transition', isActive ? 'bg-deep text-white' : 'text-mut hover:bg-mint hover:text-ink')}>
              <Icon name={n.icon} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => openEditor()} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-aqua font-extrabold text-deeper hover:bg-sage dark:hover:bg-teal">
          <Icon name="plus" /> New task
        </button>
        <div className="mt-auto rounded-3xl bg-mint/80 p-4">
          <p className="truncate font-extrabold">{name}</p>
          <p className="truncate text-sm text-mut">{user?.email}</p>
          <button onClick={logout} className="mt-3 flex items-center gap-2 text-sm font-bold text-deep dark:text-teal hover:underline">
            <Icon name="logout" size={16} /> Log out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="mx-auto flex max-w-6xl items-center gap-3 px-5 pt-6 md:px-10 md:pt-8">
          <Avatar name={name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-extrabold leading-tight">{name}</p>
            <span className="mt-1 inline-block rounded-full bg-aqua px-2.5 py-0.5 text-xs font-bold text-deeper">Free account</span>
          </div>
          <ThemeToggle />
          <IconButton label="My Schedule" onClick={() => navigate('/schedule')}>
            <Icon name="calendar" />
          </IconButton>
          <NotificationsBell />
          <IconButton label="Log out" onClick={logout} className="md:hidden">
            <Icon name="logout" />
          </IconButton>
        </header>
        <main className="mx-auto max-w-6xl px-5 pb-32 pt-6 md:px-10 md:pb-12">
          <div key={location.pathname} className="animate-fade-up">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav aria-label="Main" className="fixed inset-x-4 bottom-4 z-20 flex items-center justify-around glass rounded-full p-2 shadow-lg md:hidden">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cx('flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center rounded-full text-[11px] font-bold', isActive ? 'text-deep dark:text-teal' : 'text-mut')}>
            <Icon name={n.icon} /> <span className="max-w-full truncate">{n.label.replace('My ', '')}</span>
          </NavLink>
        ))}
      </nav>
      {/* Floating add button */}
      <button onClick={() => openEditor()} aria-label="New task" className="fixed bottom-24 right-5 z-20 grid size-16 place-items-center rounded-full bg-deep text-white shadow-xl transition hover:bg-deeper md:hidden">
        <Icon name="plus" size={28} />
      </button>
    </div>
  );
}
