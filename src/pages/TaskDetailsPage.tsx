import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Toast';
import { Button, Checkbox, EmptyState, ErrorState, PriorityChip, ProgressBar, Skeleton, StatusChip, STATUS_LABEL, cx } from '../components/ui';
import { useTasksContext } from '../context/TasksContext';
import { isOverdue, taskProgress } from '../hooks/taskUtils';
import { fmtMinutes, relativeDeadline } from '../lib/date';
import { TASK_STATUSES } from '../types/api';

export function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { tasks, nodeById, status, error, reload, openEditor, setStatus, createSubtask, deleteTask, pendingIds } = useTasksContext();
  const [newSub, setNewSub] = useState('');
  const [confirm, setConfirm] = useState(false);

  const task = tasks.find((t) => t.id === id);

  if (status === 'loading' && !tasks.length) return <div className="space-y-4"><Skeleton className="h-10 w-40" /><Skeleton className="h-56" /><Skeleton className="h-64" /></div>;
  if (status === 'error') return <ErrorState message={error ?? 'Could not load task'} onRetry={reload} />;
  if (!task)
    return <EmptyState title="Task not found" text="It may have been deleted." action={<Link to="/tasks" className="font-bold text-deep dark:text-teal hover:underline">Back to My Tasks</Link>} />;

  const parent = task.parentTaskId ? tasks.find((t) => t.id === task.parentTaskId) : undefined;
  const node = nodeById.get(task.id);
  const subs = node?.subtasks ?? [];
  const late = isOverdue(task);
  const subMinutes = subs.reduce((s, x) => s + (x.estimatedMinutes ?? 0), 0);

  async function addSub() {
    const v = newSub.trim();
    if (!v || !task) return;
    const r = await createSubtask(task.id, { title: v, priority: task.priority });
    if (r.ok) setNewSub('');
    else toast.show(r.error ?? 'Could not add step', 'error');
  }

  async function onDelete() {
    if (!task) return;
    const r = await deleteTask(task.id);
    if (r.ok) {
      toast.show('Task deleted');
      navigate(parent ? `/tasks/${parent.id}` : '/tasks', { replace: true });
    } else toast.show(r.error ?? 'Could not delete', 'error');
  }

  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap items-center gap-1 text-sm font-bold text-mut" aria-label="Breadcrumb">
        <Link to="/tasks" className="hover:text-deep dark:hover:text-teal">My Tasks</Link>
        {parent && (<><Icon name="chevron" size={14} /><Link to={`/tasks/${parent.id}`} className="hover:text-deep dark:hover:text-teal">{parent.title}</Link></>)}
        <Icon name="chevron" size={14} />
        <span className="truncate text-ink">{task.title}</span>
      </nav>

      {/* Header card */}
      <section className="rounded-[32px] bg-deep p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <PriorityChip priority={task.priority} />
          <StatusChip status={task.status} />
          {late && <span className="rounded-full bg-rose-100 dark:bg-rose-950/60 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:text-rose-300">Overdue</span>}
        </div>
        <h1 className={cx('mt-3 text-3xl font-black leading-tight sm:text-4xl', task.status === 'DONE' && 'line-through opacity-70')}>{task.title}</h1>
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Deadline', task.deadline ? relativeDeadline(task.deadline) : 'No deadline'],
            ['Estimate', fmtMinutes(task.estimatedMinutes)],
            ['Steps', subs.length ? `${subs.filter((s) => s.status === 'DONE').length} of ${subs.length} done` : '—'],
            ['Steps time', subs.length ? fmtMinutes(subMinutes) : '—'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-white/10 p-3">
              <dt className="text-xs font-bold text-white/65">{k}</dt>
              <dd className={cx('font-extrabold', k === 'Deadline' && late && 'text-rose-200')}>{v}</dd>
            </div>
          ))}
        </dl>
        {node && subs.length > 0 && <ProgressBar dark value={taskProgress(node)} className="mt-5" />}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Subtasks */}
        {!task.parentTaskId ? (
          <section className="rounded-[28px] bg-surface p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-black">Subtasks</h2>
              <span className="text-sm font-bold text-mut">{subs.length} step{subs.length === 1 ? '' : 's'}</span>
            </div>
            {subs.length === 0 && <p className="mb-3 rounded-2xl bg-mint/60 p-4 text-sm text-deep dark:text-teal">Break this task into small steps. It makes it easier to start and to plan.</p>}
            <ul className="divide-y divide-line">
              {subs.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-3">
                  <Checkbox checked={s.status === 'DONE'} label={`Mark ${s.title} done`} disabled={pendingIds.has(s.id)} onChange={(v) => void setStatus(s.id, v ? 'DONE' : 'TODO')} />
                  <Link to={`/tasks/${s.id}`} className={cx('min-w-0 flex-1 truncate font-bold hover:underline', s.status === 'DONE' && 'text-mut line-through')}>{s.title}</Link>
                  <span className="hidden text-sm text-mut sm:inline">{fmtMinutes(s.estimatedMinutes)}</span>
                  <StatusChip status={s.status} />
                  <button onClick={() => openEditor({ task: s })} aria-label={`Edit ${s.title}`} className="grid size-9 place-items-center rounded-full text-mut hover:bg-mint hover:text-deep dark:hover:text-teal">
                    <Icon name="edit" size={16} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <input
                value={newSub}
                onChange={(e) => setNewSub(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void addSub()}
                placeholder="Add a step and press Enter"
                aria-label="New subtask"
                maxLength={140}
                className="w-full rounded-full border border-line bg-bg px-4 py-3 text-base outline-none focus:border-teal focus:ring-4 focus:ring-aqua dark:focus:ring-teal/30"
              />
              <Button onClick={() => void addSub()} loading={pendingIds.has('__new__')} aria-label="Add subtask" className="px-4">
                <Icon name="plus" size={18} />
              </Button>
            </div>
          </section>
        ) : (
          <section className="rounded-[28px] bg-surface p-6">
            <h2 className="text-xl font-black">Part of</h2>
            <Link to={`/tasks/${parent?.id}`} className="mt-2 flex items-center justify-between rounded-2xl bg-mint/60 p-4 font-bold text-deep dark:text-teal hover:bg-mint">
              {parent?.title} <Icon name="chevron" size={18} />
            </Link>
          </section>
        )}

        {/* Side: description, status, actions */}
        <aside className="space-y-4">
          <section className="rounded-[28px] bg-surface p-5">
            <h2 className="mb-2 font-black">Description</h2>
            <p className={cx('whitespace-pre-wrap text-sm', task.description ? 'text-ink' : 'text-mut')}>{task.description || 'No description.'}</p>
          </section>
          <section className="rounded-[28px] bg-surface p-5">
            <h2 className="mb-3 font-black">Status</h2>
            <div className="grid gap-2">
              {TASK_STATUSES.map((s) => (
                <button
                  key={s}
                  aria-pressed={task.status === s}
                  disabled={pendingIds.has(task.id)}
                  onClick={() => void setStatus(task.id, s)}
                  className={cx('flex min-h-11 items-center justify-between rounded-full px-4 font-bold transition', task.status === s ? 'bg-deep text-white' : 'bg-bg text-mut hover:bg-mint')}
                >
                  {STATUS_LABEL(s)} {task.status === s && <Icon name="check" size={16} stroke={3} />}
                </button>
              ))}
            </div>
          </section>
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" className="flex-1" onClick={() => openEditor({ task })}>Edit task</Button>
            {confirm ? (
              <div className="flex w-full items-center gap-2 rounded-full bg-rose-50 dark:bg-rose-950/40 p-1 pl-4">
                <span className="flex-1 text-sm font-bold text-rose-800 dark:text-rose-200">Delete{subs.length ? ' with steps' : ''}?</span>
                <Button variant="danger" onClick={() => void onDelete()} loading={pendingIds.has(task.id)}>Yes</Button>
                <Button variant="ghost" onClick={() => setConfirm(false)}>No</Button>
              </div>
            ) : (
              <Button variant="danger" onClick={() => setConfirm(true)}><Icon name="trash" size={16} /> Delete</Button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
