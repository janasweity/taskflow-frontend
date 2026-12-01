/**
 * In-memory mock adapter for development while the backend is unfinished.
 * Implements the SAME ApiAdapter interface and endpoint semantics as the HTTP adapter.
 * Enable with VITE_USE_MOCK_API=true. Data resets on page reload. Not for production.
 */
import type { CurrentPlan, PlanItem, PlanPreview, Task, User } from '../../types/api';
import { ApiError } from '../errors';
import { tokenStorage } from '../tokenStorage';
import type { ApiAdapter } from '../types';

const LATENCY_MS = 250;
const PRIORITY_RANK = { HIGH: 3, MEDIUM: 2, LOW: 1 } as const;

const wait = (signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, LATENCY_MS);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new ApiError('Request cancelled', 0, 'ABORTED'));
    });
  });

const nowIso = () => new Date().toISOString();
const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));

export const DEMO_CREDENTIALS = { email: 'demo@taskflow.dev', password: 'demo1234' } as const;

export function createMockAdapter(opts: { seed?: boolean } = {}): ApiAdapter {
  const users = new Map<string, User & { password: string }>();
  const tokens = new Map<string, string>(); // token -> userId
  let tasks: Task[] = [];
  const previews = new Map<string, PlanPreview>();
  let current: CurrentPlan | null = null;

  if (opts.seed) {
    const demo = { id: 'demo-user', email: DEMO_CREDENTIALS.email, name: 'Sara Ahmad', createdAt: nowIso(), password: DEMO_CREDENTIALS.password };
    users.set(demo.id, demo);
    tasks = demoTasks(demo.id);
  }

  function requireUser(): User {
    const token = tokenStorage.get();
    const userId = token ? tokens.get(token) : undefined;
    const user = userId ? users.get(userId) : undefined;
    if (!user) throw new ApiError('Not authenticated', 401, 'UNAUTHORIZED');
    const { password: _pw, ...safe } = user;
    void _pw;
    return safe;
  }

  function issue(user: User) {
    const token = `mock.${uid()}`;
    tokens.set(token, user.id);
    return { token, user };
  }

  function ownTask(id: string): Task {
    const u = requireUser();
    const t = tasks.find((x) => x.id === id && x.userId === u.id);
    if (!t) throw new ApiError('Task not found', 404, 'NOT_FOUND');
    return t;
  }

  return {
    kind: 'mock',
    auth: {
      async register(input, signal) {
        await wait(signal);
        if (!input.email || !input.password) throw new ApiError('Email and password are required', 400, 'VALIDATION');
        if ([...users.values()].some((u) => u.email === input.email)) throw new ApiError('Email already registered', 409, 'CONFLICT');
        const user = { id: uid(), email: input.email, name: input.name ?? null, createdAt: nowIso(), password: input.password };
        users.set(user.id, user);
        const { password: _pw, ...safe } = user;
        void _pw;
        return issue(safe);
      },
      async login(input, signal) {
        await wait(signal);
        const u = [...users.values()].find((x) => x.email === input.email && x.password === input.password);
        if (!u) throw new ApiError('Invalid email or password', 401, 'UNAUTHORIZED');
        const { password: _pw, ...safe } = u;
        void _pw;
        return issue(safe);
      },
      async me(signal) {
        await wait(signal);
        return requireUser();
      },
    },
    tasks: {
      async list(signal) {
        await wait(signal);
        const u = requireUser();
        return tasks.filter((t) => t.userId === u.id).map((t) => ({ ...t }));
      },
      async get(id, signal) {
        await wait(signal);
        return { ...ownTask(id) };
      },
      async create(input, signal) {
        await wait(signal);
        const u = requireUser();
        if (!input.title?.trim()) throw new ApiError('Title is required', 400, 'VALIDATION');
        if (input.parentTaskId) ownTask(input.parentTaskId);
        const t: Task = {
          id: uid(),
          userId: u.id,
          parentTaskId: input.parentTaskId ?? null,
          title: input.title.trim(),
          description: input.description ?? null,
          deadline: input.deadline ?? null,
          estimatedMinutes: input.estimatedMinutes ?? null,
          priority: input.priority ?? 'MEDIUM',
          status: input.status ?? 'TODO',
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
        tasks.push(t);
        return { ...t };
      },
      async update(id, patch, signal) {
        await wait(signal);
        const t = ownTask(id);
        if (patch.title !== undefined && !patch.title.trim()) throw new ApiError('Title is required', 400, 'VALIDATION');
        Object.assign(t, patch, { updatedAt: nowIso() });
        return { ...t };
      },
      async remove(id, signal) {
        await wait(signal);
        ownTask(id);
        // Deleting a main task also removes its subtasks (assumed cascade; UNVERIFIED on backend).
        tasks = tasks.filter((t) => t.id !== id && t.parentTaskId !== id);
      },
    },
    planner: {
      async preview(req, signal) {
        await wait(signal);
        const u = requireUser();
        const open = tasks
          .filter((t) => t.userId === u.id && t.status !== 'DONE')
          .filter((t) => !req.taskIds || req.taskIds.includes(t.id))
          .sort(
            (a, b) =>
              (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999') ||
              PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority],
          );
        let cursor = new Date(req.startDate ?? Date.now()).getTime();
        let budget = req.availableMinutes ?? Infinity;
        const items: PlanItem[] = [];
        const atRisk: string[] = [];
        for (const t of open) {
          const mins = t.estimatedMinutes ?? 30;
          if (mins > budget) {
            atRisk.push(t.id);
            continue;
          }
          const start = new Date(cursor);
          const end = new Date(cursor + mins * 60_000);
          const late = t.deadline ? end.toISOString() > t.deadline : false;
          if (late) atRisk.push(t.id);
          items.push({
            taskId: t.id,
            title: t.title,
            scheduledStart: start.toISOString(),
            scheduledEnd: end.toISOString(),
            change: 'KEEP',
            reason: t.deadline
              ? `[mock] Ordered by deadline (${t.deadline.slice(0, 10)}) then ${t.priority} priority.`
              : `[mock] No deadline; placed after dated tasks (${t.priority} priority).`,
          });
          cursor = end.getTime();
          budget -= mins;
        }
        const preview: PlanPreview = {
          previewId: uid(),
          generatedAt: nowIso(),
          items,
          atRiskTaskIds: atRisk,
          warnings: atRisk.length ? [`${atRisk.length} task(s) may miss their deadline or exceed available time.`] : [],
          summary: `[mock] Scheduled ${items.length} of ${open.length} unfinished task(s).`,
        };
        previews.set(preview.previewId, preview);
        return preview;
      },
      async apply(req, signal) {
        await wait(signal);
        requireUser();
        const p = previews.get(req.previewId);
        if (!p) throw new ApiError('Preview not found or expired', 404, 'NOT_FOUND');
        current = { id: uid(), appliedAt: nowIso(), items: p.items };
        return current;
      },
      async current(signal) {
        await wait(signal);
        requireUser();
        return current;
      },
    },
  };
}

/** Demo data relative to today, so the preview always looks "in use". */
function demoTasks(userId: string): Task[] {
  const at = (dayOffset: number, h: number, m = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  const out: Task[] = [];
  const add = (
    title: string,
    o: Partial<Task> & { subs?: [string, boolean][] } = {},
  ) => {
    const { subs, ...rest } = o;
    const t: Task = {
      id: uid(), userId, parentTaskId: null, title, description: null, deadline: null, estimatedMinutes: 30,
      priority: 'MEDIUM', status: 'TODO', createdAt: nowIso(), updatedAt: nowIso(), ...rest,
    };
    out.push(t);
    subs?.forEach(([st, done]) =>
      out.push({ ...t, id: uid(), parentTaskId: t.id, title: st, description: null, deadline: null, estimatedMinutes: 15, priority: t.priority, status: done ? 'DONE' : 'TODO' }),
    );
  };
  add('Client meeting', { deadline: at(0, 10), priority: 'HIGH', estimatedMinutes: 60, description: 'Review the homepage draft with the client' });
  add('Prepare for networks quiz', { deadline: at(0, 14), estimatedMinutes: 90, status: 'IN_PROGRESS', subs: [['Review slides 1–4', true], ['Solve practice set', false], ['Subnetting examples', false]] });
  add('Groceries', { deadline: at(0, 18), priority: 'LOW', estimatedMinutes: 45, subs: [['Apples', true], ['Wheat bread', true], ['Soy milk', false], ['Chicken fillet', false]] });
  add('Respond to emails', { deadline: at(1, 12), priority: 'LOW', estimatedMinutes: 30 });
  add('Final project report', { deadline: at(2, 23, 59), priority: 'HIGH', estimatedMinutes: 240, status: 'IN_PROGRESS', description: 'Database course: ERD, schema and write-up', subs: [['ERD diagram', true], ['SQL schema', false], ['Write report', false], ['Presentation slides', false]] });
  add('Plan weekend trip', { deadline: at(5, 20), estimatedMinutes: 60, subs: [['Book hotel', true], ['Convert currency', false], ['Pack suitcase', false]] });
  add('Pay internet bill', { deadline: at(-1, 17), estimatedMinutes: 10 });
  add('Gym session', { deadline: at(-1, 19), priority: 'LOW', estimatedMinutes: 60, status: 'DONE' });
  return out;
}
