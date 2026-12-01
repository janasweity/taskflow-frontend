import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useTasksContext } from '../context/TasksContext';
import type { EditorState } from '../context/TasksContext';
import { fromLocalInput, toLocalInput } from '../lib/date';
import { TASK_PRIORITIES, TASK_STATUSES } from '../types/api';
import type { TaskPriority, TaskStatus } from '../types/api';
import { Icon } from './Icon';
import { useToast } from './Toast';
import { Button, Checkbox, PRIORITY_LABEL, STATUS_LABEL, cx } from './ui';

const field = 'w-full rounded-2xl border border-line bg-surface px-4 py-3 text-base outline-none transition focus:border-teal focus:ring-4 focus:ring-aqua dark:focus:ring-teal/30';
const label = 'mb-1.5 block text-sm font-bold text-mut';

function Segmented<T extends string>({ options, value, onChange, render, name }: { options: readonly T[]; value: T; onChange: (v: T) => void; render: (v: T) => string; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid gap-1 rounded-full bg-mint p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={cx('min-h-10 rounded-full px-2 text-sm font-bold transition', value === o ? 'bg-deep text-white shadow' : 'text-deep dark:text-teal hover:bg-white/60 dark:hover:bg-white/10')}
        >
          {render(o)}
        </button>
      ))}
    </div>
  );
}

export function TaskModal({ state, onClose }: { state: EditorState; onClose: () => void }) {
  const { tasks, nodeById, createTask, createSubtask, updateTask, deleteTask, setStatus, pendingIds } = useTasksContext();
  const toast = useToast();
  const editing = state.task;
  const d = state.defaults ?? {};

  const [title, setTitle] = useState(editing?.title ?? d.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? d.description ?? '');
  const [deadline, setDeadline] = useState(toLocalInput(editing?.deadline ?? d.deadline ?? null));
  const est = editing?.estimatedMinutes ?? d.estimatedMinutes ?? 30;
  const [hours, setHours] = useState(String(Math.floor(est / 60)));
  const [mins, setMins] = useState(String(est % 60));
  const [priority, setPriority] = useState<TaskPriority>(editing?.priority ?? d.priority ?? 'MEDIUM');
  const [status, setStatusVal] = useState<TaskStatus>(editing?.status ?? 'TODO');
  const [draftSubs, setDraftSubs] = useState<string[]>([]);
  const [newSub, setNewSub] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  const parentId = editing?.parentTaskId ?? d.parentTaskId ?? null;
  const parent = parentId ? tasks.find((t) => t.id === parentId) : undefined;
  const isMain = !parentId;
  const subtasks = editing ? (nodeById.get(editing.id)?.subtasks ?? []) : [];

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function validate() {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = 'Give your task a title';
    const h = Number(hours || 0);
    const m = Number(mins || 0);
    if (!Number.isFinite(h) || h < 0 || h > 200) e.est = 'Hours must be between 0 and 200';
    if (!Number.isFinite(m) || m < 0 || m > 59) e.est = 'Minutes must be between 0 and 59';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const total = Number(hours || 0) * 60 + Number(mins || 0);
    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      deadline: fromLocalInput(deadline),
      estimatedMinutes: total || null,
      priority,
    };
    const res = editing ? await updateTask(editing.id, { ...payload, status }) : await createTask({ ...payload, parentTaskId: parentId });
    if (res.ok && !editing && res.data && draftSubs.length) {
      for (const s of draftSubs) await createSubtask(res.data.id, { title: s, priority });
    }
    setSaving(false);
    if (res.ok) {
      toast.show(editing ? 'Task updated' : parentId ? 'Subtask added' : 'Task created');
      onClose();
    } else toast.show(res.error ?? 'Could not save', 'error');
  }

  async function addSub() {
    const v = newSub.trim();
    if (!v) return;
    if (editing) {
      const r = await createSubtask(editing.id, { title: v, priority: editing.priority });
      if (!r.ok) toast.show(r.error ?? 'Could not add subtask', 'error');
    } else setDraftSubs((l) => [...l, v]);
    setNewSub('');
  }

  async function onDelete() {
    if (!editing) return;
    const r = await deleteTask(editing.id);
    if (r.ok) {
      toast.show('Task deleted');
      onClose();
    } else toast.show(r.error ?? 'Could not delete', 'error');
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-deeper/40 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="tm-title" className="animate-pop max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-bg p-6 shadow-2xl sm:rounded-[32px]">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="tm-title" className="text-2xl font-black">{editing ? 'Edit task' : parentId ? 'New subtask' : 'New task'}</h2>
            {parent && <p className="text-sm text-mut">Subtask of <b className="text-ink">{parent.title}</b></p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full bg-surface hover:bg-mint">
            <Icon name="x" />
          </button>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="tm-t" className={label}>Title</label>
            <input id="tm-t" ref={titleRef} className={cx(field, errors.title && 'border-rose-400')} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Finish project report" maxLength={140} aria-invalid={!!errors.title} />
            {errors.title && <p className="mt-1 text-sm font-semibold text-rose-700 dark:text-rose-300">{errors.title}</p>}
          </div>
          <div>
            <label htmlFor="tm-d" className={label}>Description <span className="font-semibold">(optional)</span></label>
            <textarea id="tm-d" className={cx(field, 'min-h-20 resize-y')} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tm-dl" className={label}>Deadline</label>
              <input id="tm-dl" type="datetime-local" className={field} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            <div>
              <span className={label}>Estimated time</span>
              <div className="flex gap-2">
                <label className="relative flex-1">
                  <span className="sr-only">Hours</span>
                  <input type="number" inputMode="numeric" min={0} max={200} className={cx(field, 'pr-9')} value={hours} onChange={(e) => setHours(e.target.value)} />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-mut">h</span>
                </label>
                <label className="relative flex-1">
                  <span className="sr-only">Minutes</span>
                  <input type="number" inputMode="numeric" min={0} max={59} step={5} className={cx(field, 'pr-9')} value={mins} onChange={(e) => setMins(e.target.value)} />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-mut">m</span>
                </label>
              </div>
              {errors.est && <p className="mt-1 text-sm font-semibold text-rose-700 dark:text-rose-300">{errors.est}</p>}
            </div>
          </div>
          <div>
            <span className={label}>Priority</span>
            <Segmented name="Priority" options={TASK_PRIORITIES} value={priority} onChange={setPriority} render={PRIORITY_LABEL} />
          </div>
          {editing && (
            <div>
              <span className={label}>Status</span>
              <Segmented name="Status" options={TASK_STATUSES} value={status} onChange={setStatusVal} render={STATUS_LABEL} />
            </div>
          )}

          {isMain && (
            <div className="rounded-3xl bg-surface p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-extrabold">Subtasks</span>
                <span className="text-sm text-mut">
                  {editing ? `${subtasks.filter((s) => s.status === 'DONE').length} of ${subtasks.length}` : `${draftSubs.length} added`}
                </span>
              </div>
              <ul className="space-y-1">
                {editing
                  ? subtasks.map((s) => (
                      <li key={s.id} className="flex items-center gap-3 py-1">
                        <Checkbox checked={s.status === 'DONE'} label={`Mark ${s.title} done`} disabled={pendingIds.has(s.id)} onChange={(v) => void setStatus(s.id, v ? 'DONE' : 'TODO')} />
                        <span className={cx('flex-1 font-semibold', s.status === 'DONE' && 'text-mut line-through')}>{s.title}</span>
                        <button type="button" onClick={() => void deleteTask(s.id)} aria-label={`Delete ${s.title}`} className="grid size-9 place-items-center rounded-full text-mut hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300">
                          <Icon name="trash" size={16} />
                        </button>
                      </li>
                    ))
                  : draftSubs.map((s, i) => (
                      <li key={i} className="flex items-center gap-3 py-1">
                        <span className="size-6 rounded-full border-2 border-sage" />
                        <span className="flex-1 font-semibold">{s}</span>
                        <button type="button" onClick={() => setDraftSubs((l) => l.filter((_, j) => j !== i))} aria-label={`Remove ${s}`} className="grid size-9 place-items-center rounded-full text-mut hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300">
                          <Icon name="x" size={16} />
                        </button>
                      </li>
                    ))}
              </ul>
              <div className="mt-2 flex gap-2">
                <input
                  className={cx(field, 'py-2')}
                  placeholder="Add a step…"
                  value={newSub}
                  onChange={(e) => setNewSub(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void addSub();
                    }
                  }}
                  aria-label="New subtask title"
                  maxLength={140}
                />
                <Button type="button" variant="soft" onClick={() => void addSub()} aria-label="Add subtask" className="px-4">
                  <Icon name="plus" size={18} />
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" loading={saving} className="flex-1">
              {editing ? 'Save changes' : 'Create task'}
            </Button>
            {editing &&
              (confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">Delete{subtasks.length ? ' with subtasks' : ''}?</span>
                  <Button type="button" variant="danger" onClick={() => void onDelete()} loading={pendingIds.has(editing.id)}>Yes</Button>
                  <Button type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>No</Button>
                </div>
              ) : (
                <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}>
                  <Icon name="trash" size={16} /> Delete
                </Button>
              ))}
          </div>
        </form>
      </div>
    </div>
  );
}
