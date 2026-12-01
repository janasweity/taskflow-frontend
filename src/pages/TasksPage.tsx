import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { Button, Checkbox, EmptyState, ErrorState, IconButton, PriorityChip, ProgressBar, Skeleton, StatusChip, cx } from '../components/ui';
import { useTasksContext } from '../context/TasksContext';
import { isOverdue, taskProgress } from '../hooks/taskUtils';
import { addDays, fmtMinutes, fmtTime, fmtWeekday, relativeDeadline, sameDay, startOfDay } from '../lib/date';
import type { TaskNode, TaskPriority, TaskStatus } from '../types/api';

type View = 'timeline' | 'all';

function DayStrip({ selected, onSelect, counts }: { selected: Date; onSelect: (d: Date) => void; counts: Map<number, number> }) {
  const today = startOfDay(new Date());
  const days = useMemo(() => Array.from({ length: 17 }, (_, i) => addDays(today, i - 3)), [today.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [selected]);
  return (
    <div ref={ref} className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:px-0">
      {days.map((d) => {
        const on = sameDay(d, selected);
        const isToday = sameDay(d, today);
        const n = counts.get(d.getTime()) ?? 0;
        return (
          <button
            key={d.getTime()}
            aria-pressed={on}
            onClick={() => onSelect(d)}
            className={cx('relative flex h-14 shrink-0 snap-center items-center justify-center gap-1.5 rounded-full px-4 font-bold transition', on ? 'bg-aqua px-5 text-deeper ring-2 ring-sage' : 'bg-surface text-mut hover:bg-mint')}
          >
            {on || isToday ? (
              <span>{isToday ? 'Today' : fmtWeekday(d)}, {d.getDate()} {d.toLocaleDateString('en-GB', { month: 'short' })}</span>
            ) : (
              <span className="tabular-nums">{d.getDate()}</span>
            )}
            {n > 0 && <span className={cx('absolute bottom-1.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full', on ? 'bg-deep' : 'bg-teal')} />}
          </button>
        );
      })}
    </div>
  );
}

function Timeline({ day }: { day: Date }) {
  const { tasks, nodeById, openEditor } = useTasksContext();
  const items = tasks
    .filter((t) => t.deadline && sameDay(new Date(t.deadline), day))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));

  return (
    <div className="rounded-[32px] bg-deep p-4 sm:p-6">
      {items.length === 0 ? (
        <div className="py-10 text-center text-white/80">
          <p className="text-lg font-extrabold text-white">Nothing due this day</p>
          <p className="text-sm">Enjoy the space, or plan something.</p>
          <Button variant="light" className="mt-4" onClick={() => { const d = new Date(day); d.setHours(17, 0, 0, 0); openEditor({ defaults: { deadline: d.toISOString() } }); }}>
            <Icon name="plus" size={18} /> Add task for this day
          </Button>
        </div>
      ) : (
        <ol className="stagger relative space-y-3">
          {items.map((t) => {
            const node = nodeById.get(t.id);
            const done = t.status === 'DONE';
            return (
              <li key={t.id} className="flex gap-3 sm:gap-5">
                <time className="w-12 shrink-0 pt-4 text-sm font-bold tabular-nums text-white/70">{fmtTime(t.deadline!)}</time>
                <Link to={`/tasks/${t.id}`} className={cx('block min-w-0 flex-1 rounded-3xl p-4 text-left transition', done ? 'bg-white/5' : 'bg-white/10 hover:bg-white/15')}>
                  <div className="flex items-center justify-between gap-2">
                    <PriorityChip priority={t.priority} />
                    {isOverdue(t) && <span className="rounded-full bg-rose-100 dark:bg-rose-950/60 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:text-rose-300">Overdue</span>}
                    {done && <span className="rounded-full bg-aqua px-2.5 py-0.5 text-xs font-bold text-deeper">Done</span>}
                  </div>
                  <p className={cx('mt-2 text-lg font-extrabold text-white', done && 'line-through opacity-60')}>{t.title}</p>
                  <p className="text-sm text-white/65">{fmtMinutes(t.estimatedMinutes)}{node?.subtasks.length ? ` · ${node.subtasks.length} steps` : ''}</p>
                  {node && node.subtasks.length > 0 && <ProgressBar dark value={taskProgress(node)} className="mt-3" />}
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function TaskRow({ node }: { node: TaskNode }) {
  const { openEditor, setStatus, pendingIds } = useTasksContext();
  const [open, setOpen] = useState(false);
  const done = node.status === 'DONE';
  const late = isOverdue(node);
  return (
    <li className="lift rounded-3xl bg-surface p-4">
      <div className="flex items-start gap-3">
        <div className="pt-0.5">
          <Checkbox checked={done} label={`Mark ${node.title} ${done ? 'not done' : 'done'}`} disabled={pendingIds.has(node.id)} onChange={(v) => void setStatus(node.id, v ? 'DONE' : 'TODO')} />
        </div>
        <Link to={`/tasks/${node.id}`} className="min-w-0 flex-1 text-left">
          <p className={cx('font-extrabold', done && 'text-mut line-through')}>{node.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-mut">
            <PriorityChip priority={node.priority} />
            <StatusChip status={node.status} />
            {node.deadline && <span className={cx('font-semibold', late && 'text-rose-700 dark:text-rose-300')}>{relativeDeadline(node.deadline)}</span>}
            <span className="inline-flex items-center gap-1"><Icon name="clock" size={14} /> {fmtMinutes(node.estimatedMinutes)}</span>
          </div>
          {node.subtasks.length > 0 && <ProgressBar value={taskProgress(node)} className="mt-3 max-w-sm" />}
        </Link>
        {node.subtasks.length > 0 && (
          <IconButton label={open ? 'Hide steps' : 'Show steps'} aria-expanded={open} onClick={() => setOpen((o) => !o)} className="size-10 border-0 bg-mint">
            <Icon name="chevron" size={18} className={cx('transition', open ? '-rotate-90' : 'rotate-90')} />
          </IconButton>
        )}
      </div>
      {open && (
        <ul className="ml-9 mt-3 space-y-2 border-l-2 border-line pl-4">
          {node.subtasks.map((s) => (
            <li key={s.id} className="flex items-center gap-2.5">
              <Checkbox checked={s.status === 'DONE'} label={`Mark ${s.title} done`} disabled={pendingIds.has(s.id)} onChange={(v) => void setStatus(s.id, v ? 'DONE' : 'TODO')} />
              <Link to={`/tasks/${s.id}`} className={cx('text-left text-sm font-semibold hover:underline', s.status === 'DONE' && 'text-mut line-through')}>{s.title}</Link>
            </li>
          ))}
          <li>
            <button onClick={() => openEditor({ defaults: { parentTaskId: node.id, priority: node.priority } })} className="text-sm font-bold text-deep dark:text-teal hover:underline">+ Add step</button>
          </li>
        </ul>
      )}
    </li>
  );
}

const STATUS_FILTERS: { v: TaskStatus | 'ALL'; label: string }[] = [
  { v: 'ALL', label: 'All' },
  { v: 'TODO', label: 'To do' },
  { v: 'IN_PROGRESS', label: 'In progress' },
  { v: 'DONE', label: 'Done' },
];

function AllTasks() {
  const { tree } = useTasksContext();
  const [q, setQ] = useState('');
  const [st, setSt] = useState<TaskStatus | 'ALL'>('ALL');
  const [pr, setPr] = useState<TaskPriority | 'ALL'>('ALL');
  const list = tree.filter(
    (n) =>
      (st === 'ALL' || n.status === st) &&
      (pr === 'ALL' || n.priority === pr) &&
      (!q || (n.title + ' ' + (n.description ?? '') + ' ' + n.subtasks.map((s) => s.title).join(' ')).toLowerCase().includes(q.toLowerCase())),
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search tasks</span>
          <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mut" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks and steps" className="w-full rounded-full border border-line bg-surface py-3 pl-11 pr-4 text-base outline-none focus:border-teal focus:ring-4 focus:ring-aqua dark:focus:ring-teal/30" />
        </label>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {STATUS_FILTERS.map((f) => (
            <button key={f.v} aria-pressed={st === f.v} onClick={() => setSt(f.v)} className={cx('min-h-11 shrink-0 rounded-full px-4 text-sm font-bold', st === f.v ? 'bg-deep text-white' : 'bg-surface text-mut hover:bg-mint')}>
              {f.label}
            </button>
          ))}
          <select value={pr} onChange={(e) => setPr(e.target.value as TaskPriority | 'ALL')} aria-label="Filter by priority" className="min-h-11 shrink-0 rounded-full border-0 bg-surface px-4 text-sm font-bold text-mut">
            <option value="ALL">Any priority</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>
      {list.length ? (
        <ul className="stagger space-y-3">{list.map((n) => <TaskRow key={n.id} node={n} />)}</ul>
      ) : (
        <p className="rounded-3xl bg-surface p-6 text-center text-mut">No tasks match these filters.</p>
      )}
    </div>
  );
}

export function TasksPage() {
  const { tasks, status, error, isEmpty, reload, openEditor } = useTasksContext();
  const [view, setView] = useState<View>('all');
  const [day, setDay] = useState(() => startOfDay(new Date()));

  const counts = useMemo(() => {
    const m = new Map<number, number>();
    for (const t of tasks) if (t.deadline && t.status !== 'DONE') {
      const k = startOfDay(new Date(t.deadline)).getTime();
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [tasks]);
  const todayCount = counts.get(startOfDay(new Date()).getTime()) ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black sm:text-5xl">My Tasks</h1>
          <p className="mt-1 text-mut">You have <b className="text-ink">{todayCount} task{todayCount === 1 ? '' : 's'}</b> due today</p>
        </div>
        <IconButton label="New task" onClick={() => openEditor()} className="size-14">
          <Icon name="plus" size={24} />
        </IconButton>
      </div>

      <div role="tablist" aria-label="View" className="inline-grid grid-cols-2 gap-1 rounded-full bg-surface p-1">
        {(['all', 'timeline'] as View[]).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cx('min-h-10 rounded-full px-5 text-sm font-bold', view === v ? 'bg-deep text-white' : 'text-mut hover:bg-mint')}>
            {v === 'timeline' ? 'By deadline' : 'All tasks'}
          </button>
        ))}
      </div>

      {status === 'loading' && !tasks.length ? (
        <div className="space-y-3"><Skeleton className="h-14" /><Skeleton className="h-72" /></div>
      ) : status === 'error' ? (
        <ErrorState message={error ?? 'Could not load tasks'} onRetry={reload} />
      ) : isEmpty ? (
        <EmptyState title="No tasks yet" text="Create a task with a deadline and it will show up on your timeline." action={<Button onClick={() => openEditor()}><Icon name="plus" size={18} /> Create task</Button>} />
      ) : view === 'timeline' ? (
        <>
          <DayStrip selected={day} onSelect={setDay} counts={counts} />
          <Timeline day={day} />
        </>
      ) : (
        <AllTasks />
      )}
    </div>
  );
}
