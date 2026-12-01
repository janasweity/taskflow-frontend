/**
 * Shared domain + API types for TaskFlow AI (FE-002).
 *
 * Fields follow the task brief. Items marked UNVERIFIED are assumptions
 * that must be confirmed against the Express backend before final integration.
 */

/** UNVERIFIED: ids are assumed to be strings (e.g. UUID). Change here only if the backend uses numbers. */
export type ID = string;

/** ISO-8601 date-time string, e.g. "2026-12-01T09:00:00.000Z". */
export type ISODateString = string;

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface User {
  id: ID;
  email: string;
  /** UNVERIFIED: optional display name. */
  name?: string | null;
  createdAt?: ISODateString;
}

export interface Task {
  id: ID;
  userId: ID;
  /** null = main task; otherwise the id of the parent (subtask). */
  parentTaskId: ID | null;
  title: string;
  description: string | null;
  deadline: ISODateString | null;
  estimatedMinutes: number | null;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Main task with its subtasks attached (built on the client, see buildTaskTree). */
export interface TaskNode extends Task {
  subtasks: Task[];
}

// ---------- Auth ----------

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  /** UNVERIFIED: whether the backend accepts/requires a name. */
  name?: string;
}

/** UNVERIFIED: login/register assumed to return { token, user }. Normalized in api/auth.ts. */
export interface AuthResponse {
  token: string;
  user: User;
}

// ---------- Tasks ----------

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  deadline?: ISODateString | null;
  estimatedMinutes?: number | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  parentTaskId?: ID | null;
}

export type UpdateTaskInput = Partial<CreateTaskInput>;

// ---------- AI Planner (future, UNVERIFIED shapes) ----------

export interface PlannerPreviewRequest {
  /** Minutes the user can still work, per day or for the planning window. */
  availableMinutes?: number;
  /** Start of the planning window; defaults to now on the backend. */
  startDate?: ISODateString;
  /** Free-text context, e.g. "I'm sick today". */
  note?: string;
  /** Restrict planning to these tasks; omit = all unfinished tasks. */
  taskIds?: ID[];
}

export type PlanChangeType = 'KEEP' | 'MOVE' | 'DEFER' | 'SPLIT';

export interface PlanItem {
  taskId: ID;
  title: string;
  scheduledStart: ISODateString;
  scheduledEnd: ISODateString;
  change: PlanChangeType;
  /** Human-readable explanation of why the AI placed/moved this task. */
  reason: string;
}

export interface PlanPreview {
  /** Pass back to /planner/apply. */
  previewId: ID;
  generatedAt: ISODateString;
  items: PlanItem[];
  /** Tasks that could not fit before their deadline. */
  atRiskTaskIds: ID[];
  warnings: string[];
  summary: string;
}

export interface PlannerApplyRequest {
  previewId: ID;
}

export interface CurrentPlan {
  id: ID;
  appliedAt: ISODateString;
  items: PlanItem[];
}
