import { useCallback, useMemo, useState } from 'react';
import { api, toUserMessage } from '../api';
import type { CreateTaskInput, ID, Task, TaskNode, TaskStatus, UpdateTaskInput } from '../types/api';
import { buildTaskTree, computeStats } from './taskUtils';
import type { TaskStats } from './taskUtils';
import { useAsync } from './useAsync';
import type { AsyncStatus } from './useAsync';

export interface MutationResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface UseTasksResult {
  // --- data / states ---
  status: AsyncStatus;
  isLoading: boolean;
  error: string | null;
  /** Flat list as returned by GET /api/tasks. */
  tasks: Task[];
  /** Main tasks with subtasks attached, sorted. */
  tree: TaskNode[];
  stats: TaskStats;
  /** Loaded successfully and there are no tasks → show empty state. */
  isEmpty: boolean;
  /** Ids with a mutation in flight (disable their controls). */
  pendingIds: ReadonlySet<ID>;
  /** Last mutation error, for a toast. */
  mutationError: string | null;
  // --- actions ---
  reload(): Promise<void>;
  createTask(input: CreateTaskInput): Promise<MutationResult<Task>>;
  createSubtask(parentId: ID, input: Omit<CreateTaskInput, 'parentTaskId'>): Promise<MutationResult<Task>>;
  updateTask(id: ID, patch: UpdateTaskInput): Promise<MutationResult<Task>>;
  setStatus(id: ID, status: TaskStatus): Promise<MutationResult<Task>>;
  deleteTask(id: ID): Promise<MutationResult<void>>;
  clearMutationError(): void;
}

/** Loads the current user's tasks (GET /api/tasks) and exposes CRUD with local state sync. */
export function useTasks(opts: { enabled?: boolean } = {}): UseTasksResult {
  const q = useAsync<Task[]>((signal) => api.tasks.list(signal), [], opts);
  const [pending, setPending] = useState<Set<ID>>(new Set());
  const [mutationError, setMutationError] = useState<string | null>(null);
  const { setData } = q;

  const track = useCallback(async <T,>(id: ID, fn: () => Promise<T>): Promise<MutationResult<T>> => {
    setPending((p) => new Set(p).add(id));
    setMutationError(null);
    try {
      return { ok: true, data: await fn() };
    } catch (e) {
      const msg = toUserMessage(e);
      setMutationError(msg);
      return { ok: false, error: msg };
    } finally {
      setPending((p) => {
        const n = new Set(p);
        n.delete(id);
        return n;
      });
    }
  }, []);

  const createTask = useCallback(
    (input: CreateTaskInput) =>
      track('__new__', async () => {
        const t = await api.tasks.create(input);
        setData((prev) => [...(prev ?? []), t]);
        return t;
      }),
    [track, setData],
  );

  const createSubtask = useCallback(
    (parentId: ID, input: Omit<CreateTaskInput, 'parentTaskId'>) => createTask({ ...input, parentTaskId: parentId }),
    [createTask],
  );

  const updateTask = useCallback(
    (id: ID, patch: UpdateTaskInput) =>
      track(id, async () => {
        const t = await api.tasks.update(id, patch);
        setData((prev) => (prev ?? []).map((x) => (x.id === id ? t : x)));
        return t;
      }),
    [track, setData],
  );

  const setStatus = useCallback((id: ID, status: TaskStatus) => updateTask(id, { status }), [updateTask]);

  const deleteTask = useCallback(
    (id: ID) =>
      track(id, async () => {
        await api.tasks.remove(id);
        // Also drop subtasks locally; backend cascade behaviour is UNVERIFIED, reload() to resync if needed.
        setData((prev) => (prev ?? []).filter((x) => x.id !== id && x.parentTaskId !== id));
      }),
    [track, setData],
  );

  const tasks = useMemo(() => q.data ?? [], [q.data]);
  const tree = useMemo(() => buildTaskTree(tasks), [tasks]);
  const stats = useMemo(() => computeStats(tasks), [tasks]);

  return {
    status: q.status,
    isLoading: q.isLoading,
    error: q.error,
    tasks,
    tree,
    stats,
    isEmpty: q.status === 'success' && tasks.length === 0,
    pendingIds: pending,
    mutationError,
    reload: q.reload,
    createTask,
    createSubtask,
    updateTask,
    setStatus,
    deleteTask,
    clearMutationError: () => setMutationError(null),
  };
}

/** Single task (GET /api/tasks/:id), e.g. for a details page. */
export function useTask(id: ID | undefined) {
  return useAsync<Task>((signal) => api.tasks.get(id as ID, signal), [id], { enabled: !!id });
}
