import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { Checkbox, EmptyState, ErrorState, ProgressBar, Skeleton, cx } from '../components/ui';
import { useTasksContext } from '../context/TasksContext';
import { usePlanner } from '../hooks/usePlanner';
import { fmtShortDate, fmtTime } from '../lib/date';
import { ChangeChip, groupByDay } from './PlannerPage';

export function SchedulePage() {
  const { current, currentLoading, currentError, reloadCurrent } = usePlanner({ loadCurrent: true });
  const { tasks, setStatus, pendingIds } = useTasksContext();
  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const days = useMemo(() => (current ? groupByDay(current.items) : []), [current]);
  const todayKey = new Date().toDateString();
  const [picked, setPicked] = useState<string | null>(null);
  const sel = picked ?? (days.find((d) => d.date.toDateString() === todayKey) ?? days[0])?.date.toDateString();
  const day = days.find((d) => d.date.toDateString() === sel);

  const items = current?.items ?? [];
  const done = items.filter((i) => byId.get(i.taskId)?.status === 'DONE').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black sm:text-5xl">My Schedule</h1>
          <p className="mt-1 text-mut">
            {current ? <>Plan applied {fmtShortDate(current.appliedAt)} at {fmtTime(current.appliedAt)}</> : 'Your time plan, after you apply an AI plan.'}
          </p>
        </div>
        {current && (
          <Link to="/planner" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-aqua px-5 font-bold text-deeper hover:bg-sage dark:hover:bg-teal">
            <Icon name="sparkle" size={18} /> Re-plan
          </Link>
        )}
      </div>

      {currentLoading && !current ? (
        <div className="space-y-3"><Skeleton className="h-14" /><Skeleton className="h-80" /></div>
      ) : currentError ? (
        <ErrorState message={currentError} onRetry={() => void reloadCurrent()} />
      ) : !current || !items.length ? (
        <EmptyState
          title="No schedule yet"
          text="Let the AI Planner arrange your unfinished tasks, then apply the plan to see it here."
          action={<Link to="/planner" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-deep px-5 font-bold text-white hover:bg-deeper"><Icon name="sparkle" size={18} /> Open AI Planner</Link>}
        />
      ) : (
        <>
          <div className="rounded-3xl bg-surface p-4">
            <div className="mb-2 flex items-center justify-between text-sm font-bold">
              <span>Plan progress</span>
              <span className="text-mut">{done} of {items.length} done</span>
            </div>
            <ProgressBar value={items.length ? done / items.length : 0} />
          </div>

          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:px-0">
            {days.map((d) => {
              const k = d.date.toDateString();
              const on = k === sel;
              return (
                <button key={k} aria-pressed={on} onClick={() => setPicked(k)} className={cx('flex h-14 shrink-0 items-center gap-2 rounded-full px-5 font-bold transition', on ? 'bg-aqua text-deeper ring-2 ring-sage' : 'bg-surface text-mut hover:bg-mint')}>
                  {k === todayKey ? 'Today' : d.date.toLocaleDateString('en-GB', { weekday: 'short' })}, {d.date.getDate()} {d.date.toLocaleDateString('en-GB', { month: 'short' })}
                  <span className={cx('grid size-6 place-items-center rounded-full text-xs', on ? 'bg-deep text-white' : 'bg-mint text-deep dark:text-teal')}>{d.items.length}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-[32px] bg-deep p-4 sm:p-6">
            <ol className="stagger space-y-3">
              {day?.items.map((i) => {
                const t = byId.get(i.taskId);
                const isDone = t?.status === 'DONE';
                return (
                  <li key={i.taskId} className="flex gap-3 sm:gap-5">
                    <time className="w-14 shrink-0 pt-4 text-sm font-bold tabular-nums text-white/80">
                      {fmtTime(i.scheduledStart)}
                      <span className="block text-xs text-white/50">{fmtTime(i.scheduledEnd)}</span>
                    </time>
                    <div className={cx('flex min-w-0 flex-1 gap-3 rounded-3xl p-4', isDone ? 'bg-white/5' : 'bg-white/10')}>
                      {t && (
                        <div className="pt-0.5">
                          <Checkbox checked={isDone} label={`Mark ${i.title} done`} disabled={pendingIds.has(t.id)} onChange={(v) => void setStatus(t.id, v ? 'DONE' : 'TODO')} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {t ? (
                            <Link to={`/tasks/${t.id}`} className={cx('text-lg font-extrabold text-white hover:underline', isDone && 'line-through opacity-60')}>{i.title}</Link>
                          ) : (
                            <span className="text-lg font-extrabold text-white/60 line-through">{i.title}</span>
                          )}
                          <ChangeChip change={i.change} />
                        </div>
                        <p className="mt-1 text-sm text-white/65">{t ? i.reason : 'This task was deleted after the plan was applied.'}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </>
      )}
    </div>
  );
}
