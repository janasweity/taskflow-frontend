import { Link, useNavigate } from 'react-router';
import { FloatingShape } from '../components/Decor';
import { Icon } from '../components/Icon';
import { Button, Checkbox, EmptyState, ErrorState, PriorityChip, ProgressBar, Skeleton, cx } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTasksContext } from '../context/TasksContext';
import { isOverdue, taskProgress } from '../hooks/taskUtils';
import { fmtMinutes, relativeDeadline } from '../lib/date';
import type { TaskNode } from '../types/api';

const RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

/** Most urgent open main task: overdue first, then nearest deadline, then priority. */
function pickFeatured(tree: TaskNode[]): TaskNode | undefined {
  return tree
    .filter((t) => t.status !== 'DONE')
    .sort((a, b) => Number(isOverdue(b)) - Number(isOverdue(a)) || (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999') || RANK[a.priority] - RANK[b.priority])[0];
}

function ClockArt() {
  return (
    <svg viewBox="0 0 140 140" className="h-32 w-32 shrink-0 sm:h-36 sm:w-36" aria-hidden="true">
      <path d="M70 6l12 22 24-8-6 24 24 10-22 14 12 22-25-2-4 25-15-19-15 19-4-25-25 2 12-22-22-14 24-10-6-24 24 8z" fill="#c8efe2" opacity=".9" />
      <circle cx="70" cy="74" r="34" fill="#fff" stroke="#1d4c43" strokeWidth="5" />
      <circle cx="44" cy="44" r="10" fill="#a8d4c7" stroke="#1d4c43" strokeWidth="4" />
      <circle cx="96" cy="44" r="10" fill="#a8d4c7" stroke="#1d4c43" strokeWidth="4" />
      <path d="M70 52v22l14 9" stroke="#1d4c43" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="70" cy="74" r="4" fill="#1d4c43" />
    </svg>
  );
}

function Featured({ node }: { node: TaskNode }) {
  const navigate = useNavigate();
  const late = isOverdue(node);
  return (
    <button onClick={() => navigate(`/tasks/${node.id}`)} className="lift group relative flex w-full items-center gap-4 overflow-hidden rounded-[32px] bg-deep p-6 text-left text-white sm:p-8">
      <FloatingShape kind="ring" size={70} className="-bottom-4 right-40 opacity-70" />
      <FloatingShape kind="ball" size={26} className="right-6 top-6" delay={-2} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-rose-400/90 px-2.5 py-0.5 text-xs font-bold text-white">Up next</span>
          <PriorityChip priority={node.priority} />
        </div>
        <h2 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">{node.title}</h2>
        {node.description && <p className="mt-1 line-clamp-2 text-white/75">{node.description}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {node.deadline && (
            <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold', late ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' : 'bg-white text-deeper')}>
              <Icon name="calendar" size={15} /> {relativeDeadline(node.deadline)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-sm font-bold">
            <Icon name="clock" size={15} /> {fmtMinutes(node.estimatedMinutes)}
          </span>
        </div>
        {node.subtasks.length > 0 && <ProgressBar dark value={taskProgress(node)} className="mt-4 max-w-xs" />}
      </div>
      <ClockArt />
    </button>
  );
}

function Stat({ label, value, tone = 'plain' }: { label: string; value: string; tone?: 'plain' | 'warn' | 'good' }) {
  return (
    <div className={cx('lift rounded-3xl p-4', tone === 'warn' ? 'bg-rose-50 dark:bg-rose-950/40' : tone === 'good' ? 'bg-aqua dark:text-deeper' : 'glass')}>
      <p className={cx('text-3xl font-black tabular-nums', tone === 'warn' && 'text-rose-700 dark:text-rose-300')}>{value}</p>
      <p className={cx('text-sm font-bold text-mut', tone === 'good' && 'dark:text-deep')}>{label}</p>
    </div>
  );
}

function PlanCard({ node }: { node: TaskNode }) {
  const { openEditor, setStatus, pendingIds } = useTasksContext();
  const done = node.subtasks.filter((s) => s.status === 'DONE').length;
  const shown = node.subtasks.slice(0, 4);
  return (
    <article className="lift flex flex-col rounded-[28px] bg-surface p-5">
      <Link to={`/tasks/${node.id}`} className="text-left">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-extrabold leading-tight hover:underline">{node.title}</h3>
          <PriorityChip priority={node.priority} className="shrink-0" />
        </div>
        <p className="mt-0.5 text-sm text-mut">
          {node.subtasks.length ? `${done} out of ${node.subtasks.length}` : 'No steps yet'}
          {node.deadline && <> · <span className={cx(isOverdue(node) && 'font-bold text-rose-700 dark:text-rose-300')}>{relativeDeadline(node.deadline)}</span></>}
        </p>
      </Link>
      <ul className="mt-3 space-y-2">
        {shown.map((s) => (
          <li key={s.id} className="flex items-center gap-2.5">
            <Checkbox checked={s.status === 'DONE'} label={`Mark ${s.title} done`} disabled={pendingIds.has(s.id)} onChange={(v) => void setStatus(s.id, v ? 'DONE' : 'TODO')} />
            <span className={cx('truncate text-sm font-semibold', s.status === 'DONE' && 'text-mut line-through')}>{s.title}</span>
          </li>
        ))}
      </ul>
      {node.subtasks.length > 4 && <p className="mt-2 text-xs font-bold text-mut">+{node.subtasks.length - 4} more</p>}
      {!node.subtasks.length && (
        <button onClick={() => openEditor({ defaults: { parentTaskId: node.id, priority: node.priority } })} className="mt-3 self-start rounded-full bg-mint px-3 py-1.5 text-sm font-bold text-deep dark:text-teal hover:bg-sage/60">
          + Add steps
        </button>
      )}
    </article>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const { tree, stats, status, error, isEmpty, reload, openEditor } = useTasksContext();
  const first = (user?.name || '').split(' ')[0];
  const featured = pickFeatured(tree);
  const plans = tree.filter((t) => t.status !== 'DONE' && t.id !== featured?.id).slice(0, 6);

  return (
    <div className="space-y-8">
      <div>
        {first && <p className="font-bold text-mut">Hi {first},</p>}
        <h1 className="max-w-xl text-4xl font-black leading-[1.05] sm:text-5xl">Organize your tasks efficiently</h1>
      </div>

      {status === 'loading' && !tree.length ? (
        <div className="space-y-4">
          <Skeleton className="h-52" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
        </div>
      ) : status === 'error' ? (
        <ErrorState message={error ?? 'Could not load tasks'} onRetry={reload} />
      ) : isEmpty ? (
        <EmptyState title="No tasks yet" text="Add your first task and break it into small steps." action={<Button onClick={() => openEditor()}><Icon name="plus" size={18} /> Create task</Button>} />
      ) : (
        <>
          {featured ? (
            <Featured node={featured} />
          ) : (
            <div className="rounded-[32px] bg-aqua p-8">
              <h2 className="text-2xl font-black text-deeper">All caught up</h2>
              <p className="mt-1 text-deep">Every task is done. Add something new when you're ready.</p>
            </div>
          )}

          <section aria-label="Overview" className="stagger grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Completed" value={`${stats.completionRate}%`} tone="good" />
            <Stat label="Overdue" value={String(stats.overdue)} tone={stats.overdue ? 'warn' : 'plain'} />
            <Stat label="Due in 24h" value={String(stats.dueSoon)} />
            <Stat label="Time left" value={fmtMinutes(stats.remainingMinutes)} />
          </section>

          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-2xl font-black">My plans</h2>
              <Link to="/tasks" className="flex items-center gap-1 text-sm font-bold text-deep dark:text-teal hover:underline">
                See all <Icon name="chevron" size={16} />
              </Link>
            </div>
            {plans.length ? (
              <div className="stagger grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
                {plans.map((n) => <PlanCard key={n.id} node={n} />)}
              </div>
            ) : (
              <p className="rounded-3xl bg-surface p-5 text-mut">Nothing else open right now.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
