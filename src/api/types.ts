import type {
  AuthResponse,
  CreateTaskInput,
  CurrentPlan,
  ID,
  LoginInput,
  PlannerApplyRequest,
  PlannerPreviewRequest,
  PlanPreview,
  RegisterInput,
  Task,
  UpdateTaskInput,
  User,
} from '../types/api';

/**
 * One interface, two implementations (HTTP + mock). Both follow the SAME endpoint contract,
 * so the mock never becomes a second API design.
 */
export interface AuthApi {
  /** POST /api/auth/register */
  register(input: RegisterInput, signal?: AbortSignal): Promise<AuthResponse>;
  /** POST /api/auth/login */
  login(input: LoginInput, signal?: AbortSignal): Promise<AuthResponse>;
  /** GET /api/auth/me */
  me(signal?: AbortSignal): Promise<User>;
}

export interface TasksApi {
  /** GET /api/tasks */
  list(signal?: AbortSignal): Promise<Task[]>;
  /** GET /api/tasks/:id */
  get(id: ID, signal?: AbortSignal): Promise<Task>;
  /** POST /api/tasks */
  create(input: CreateTaskInput, signal?: AbortSignal): Promise<Task>;
  /** PATCH /api/tasks/:id */
  update(id: ID, patch: UpdateTaskInput, signal?: AbortSignal): Promise<Task>;
  /** DELETE /api/tasks/:id */
  remove(id: ID, signal?: AbortSignal): Promise<void>;
}

/** Future AI planner. All three endpoints are UNVERIFIED until the backend ships them. */
export interface PlannerApi {
  /** POST /api/planner/preview — returns a proposal, changes nothing. */
  preview(req: PlannerPreviewRequest, signal?: AbortSignal): Promise<PlanPreview>;
  /** POST /api/planner/apply — commits a previewed plan. */
  apply(req: PlannerApplyRequest, signal?: AbortSignal): Promise<CurrentPlan>;
  /** GET /api/planner/current — null when no plan has been applied. */
  current(signal?: AbortSignal): Promise<CurrentPlan | null>;
}

export interface ApiAdapter {
  kind: 'http' | 'mock';
  auth: AuthApi;
  tasks: TasksApi;
  planner: PlannerApi;
}
