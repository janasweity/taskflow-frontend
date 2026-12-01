import type { Task, TaskNode, TaskPriority } from '../types/api';

const PRIORITY_RANK: Record<TaskPriority, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };

/** Default sort: unfinished first, then nearest deadline, then highest priority. */
export function compareTasks(a: Task, b: Task): number {
  const doneA = a.status === 'DONE' ? 1 : 0;
  const doneB = b.status === 'DONE' ? 1 : 0;
  if (doneA !== doneB) return doneA - doneB;
  const da = a.deadline ?? '9999';
  const db = b.deadline ?? '9999';
  if (da !== db) return da.localeCompare(db);
  return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
}

/** Groups a flat task list into main tasks with their subtasks. Orphan subtasks are shown as main tasks. */
export function buildTaskTree(tasks: Task[]): TaskNode[] {
  const ids = new Set(tasks.map((t) => t.id));
  const children = new Map<string, Task[]>();
  const roots: Task[] = [];
  for (const t of tasks) {
    if (t.parentTaskId && ids.has(t.parentTaskId)) {
      const list = children.get(t.parentTaskId) ?? [];
      list.push(t);
      children.set(t.parentTaskId, list);
    } else roots.push(t);
  }
  return roots.sort(compareTasks).map((r) => ({ ...r, subtasks: (children.get(r.id) ?? []).sort(compareTasks) }));
}

export function isOverdue(t: Task, now: Date = new Date()): boolean {
  return t.status !== 'DONE' && !!t.deadline && new Date(t.deadline) < now;
}

export function isDueSoon(t: Task, hours = 24, now: Date = new Date()): boolean {
  if (t.status === 'DONE' || !t.deadline) return false;
  const ms = new Date(t.deadline).getTime() - now.getTime();
  return ms >= 0 && ms <= hours * 3_600_000;
}

/** Progress of a main task from its subtasks (0–1). No subtasks: 0 or 1 by status. */
export function taskProgress(node: TaskNode): number {
  if (!node.subtasks.length) return node.status === 'DONE' ? 1 : 0;
  return node.subtasks.filter((s) => s.status === 'DONE').length / node.subtasks.length;
}

export interface TaskStats {
  total: number;
  done: number;
  inProgress: number;
  todo: number;
  overdue: number;
  dueSoon: number;
  /** Sum of estimatedMinutes for unfinished tasks. */
  remainingMinutes: number;
  /** 0–100 */
  completionRate: number;
}

export function computeStats(tasks: Task[], now: Date = new Date()): TaskStats {
  const s: TaskStats = { total: tasks.length, done: 0, inProgress: 0, todo: 0, overdue: 0, dueSoon: 0, remainingMinutes: 0, completionRate: 0 };
  for (const t of tasks) {
    if (t.status === 'DONE') s.done++;
    else {
      if (t.status === 'IN_PROGRESS') s.inProgress++;
      else s.todo++;
      s.remainingMinutes += t.estimatedMinutes ?? 0;
      if (isOverdue(t, now)) s.overdue++;
      else if (isDueSoon(t, 24, now)) s.dueSoon++;
    }
  }
  s.completionRate = s.total ? Math.round((s.done / s.total) * 100) : 0;
  return s;
}
