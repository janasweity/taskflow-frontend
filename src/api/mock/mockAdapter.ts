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
        const mine = tasks.filter((t) => t.userId === u.id);
        // Plan "leaf" work: subtasks, or main tasks without open subtasks (avoids double-counting).
        const hasOpenSubs = new Set(mine.filter((t) => t.parentTaskId && t.status !== 'DONE').map((t) => t.parentTaskId));
        const byId = new Map(mine.map((t) => [t.id, t]));
        const open = mine
          .filter((t) => t.status !== 'DONE' && !hasOpenSubs.has(t.id))
          .filter((t) => !req.taskIds || req.taskIds.includes(t.id) || (t.parentTaskId && req.taskIds.includes(t.parentTaskId)))
          .map((t) => {
            const parent = t.parentTaskId ? byId.get(t.parentTaskId) : undefined;
            return { t, deadline: t.deadline ?? parent?.deadline ?? null, priority: parent?.priority ?? t.priority, title: parent ? `${parent.title}: ${t.title}` : t.title };
          })
          .sort(
            (a, b) =>
              (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999') ||
              PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority],
          );

        const perDay = Math.max(15, req.availableMinutes ?? 240); // UNVERIFIED semantics: minutes available per day
        const DAY_START = 9, DAY_END = 21, GAP = 10;
        const start = new Date(req.startDate ?? Date.now());
        start.setSeconds(0, 0);
        start.setMinutes(Math.ceil(start.getMinutes() / 5) * 5);
        let day = new Date(start);
        if (day.getHours() < DAY_START) day.setHours(DAY_START, 0);
        if (day.getHours() >= DAY_END) { day.setDate(day.getDate() + 1); day.setHours(DAY_START, 0); }
        let cursor = day.getTime();
        let left = perDay;
        let dayIndex = 0;
        const firstDay = new Date(cursor).toDateString();
        const nextDay = () => {
          const d = new Date(cursor);
          d.setDate(d.getDate() + 1);
          d.setHours(DAY_START, 0, 0, 0);
          cursor = d.getTime();
          left = perDay;
          dayIndex++;
        };

        const items: PlanItem[] = [];
        const atRisk: string[] = [];
        for (const o of open) {
          const mins = o.t.estimatedMinutes ?? 30;
          let guard = 0;
          while ((mins > left || new Date(cursor + mins * 60_000).getHours() >= DAY_END) && guard++ < 14) nextDay();
          if (guard >= 14) { atRisk.push(o.t.id); continue; }
          const s0 = new Date(cursor), e0 = new Date(cursor + mins * 60_000);
          const late = !!o.deadline && e0.toISOString() > o.deadline;
          const overdueAlready = !!o.deadline && o.deadline < start.toISOString();
          if (late) atRisk.push(o.t.id);
          const moved = s0.toDateString() !== firstDay;
          const weekday = s0.toLocaleDateString('en-GB', { weekday: 'long' });
          const due = o.deadline ? new Date(o.deadline).toLocaleDateString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : null;
          let reason: string;
          if (overdueAlready) reason = `Already overdue, so it goes first to limit the delay.`;
          else if (late) reason = `Not enough free time before the deadline (${due}). Consider more time or a later deadline.`;
          else if (moved) reason = `Today is full, so it moves to ${weekday}. Still finishes before ${due ?? 'any deadline'}.`;
          else if (o.priority === 'HIGH') reason = `High priority${due ? ` and due ${due}` : ''}: scheduled early while your energy is fresh.`;
          else reason = due ? `Due ${due}; placed in order of deadline.` : `No deadline, so it fills remaining free time.`;
          items.push({
            taskId: o.t.id,
            title: o.title,
            scheduledStart: s0.toISOString(),
            scheduledEnd: e0.toISOString(),
            change: late || overdueAlready ? 'DEFER' : moved ? 'MOVE' : 'KEEP',
            reason,
          });
          cursor = e0.getTime() + GAP * 60_000;
          left -= mins;
        }
        void dayIndex;
        const days = new Set(items.map((i) => new Date(i.scheduledStart).toDateString())).size;
        const preview: PlanPreview = {
          previewId: uid(),
          generatedAt: nowIso(),
          items,
          atRiskTaskIds: atRisk,
          warnings: atRisk.length ? [`${atRisk.length} task${atRisk.length > 1 ? 's' : ''} may miss the deadline with ${Math.round(perDay / 6) / 10}h a day.`] : [],
          summary: `Planned ${items.length} task${items.length === 1 ? '' : 's'} over ${days} day${days === 1 ? '' : 's'} with ${Math.round(perDay / 6) / 10}h of focus time per day${req.note ? `, taking into account: “${req.note.slice(0, 80)}”` : ''}.`,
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
