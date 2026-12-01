/**
 * Typed props contract between FE-2 (logic, this branch) and FE-1 (UI components).
 * FE-1 owns the components and their look; these types only define the data/callbacks
 * FE-2's hooks will pass in. Change only by agreement between FE-1 and FE-2.
 */
import type { TaskStats } from '../hooks/taskUtils';
import type { AsyncStatus } from '../hooks/useAsync';
import type { MutationResult } from '../hooks/useTasks';
import type {
  CreateTaskInput,
  ID,
  LoginInput,
  PlannerPreviewRequest,
  PlanPreview,
  RegisterInput,
  Task,
  TaskNode,
  TaskStatus,
  UpdateTaskInput,
} from './api';

/** Every data view receives one of these to render loading / error / empty states consistently. */
export interface ViewState {
  status: AsyncStatus;
  error: string | null;
  isEmpty: boolean;
  onRetry(): void;
}

export interface LoginFormProps {
  submitting: boolean;
  error: string | null;
  onSubmit(input: LoginInput): Promise<boolean>;
  onClearError(): void;
}

export interface RegisterFormProps {
  submitting: boolean;
  error: string | null;
  onSubmit(input: RegisterInput): Promise<boolean>;
  onClearError(): void;
}

export interface TaskListProps extends ViewState {
  tasks: TaskNode[];
  pendingIds: ReadonlySet<ID>;
  onToggleStatus(id: ID, status: TaskStatus): Promise<MutationResult<Task>>;
  onEdit(task: Task): void;
  onDelete(id: ID): Promise<MutationResult<void>>;
  onAddSubtask(parentId: ID): void;
}

export interface TaskFormProps {
  /** undefined = create mode. */
  initial?: Task;
  parentTaskId?: ID | null;
  submitting: boolean;
  error: string | null;
  onSubmit(input: CreateTaskInput | UpdateTaskInput): Promise<MutationResult<Task>>;
  onCancel(): void;
}

export interface DashboardStatsProps extends Pick<ViewState, 'status' | 'error'> {
  stats: TaskStats;
}

export interface PlannerPanelProps {
  preview: PlanPreview | null;
  previewStatus: 'idle' | 'loading' | 'ready' | 'error';
  applyStatus: 'idle' | 'applying' | 'applied' | 'error';
  error: string | null;
  /** Lookup to show task titles/deadlines next to plan items. */
  tasksById: ReadonlyMap<ID, Task>;
  onRequestPreview(req: PlannerPreviewRequest): void;
  onApply(): void;
  onDiscard(): void;
}
