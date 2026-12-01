import { beforeEach, describe, expect, it } from 'vitest';
import { createMockAdapter } from '../mock/mockAdapter';
import { tokenStorage } from '../tokenStorage';
import { buildTaskTree, computeStats } from '../../hooks/taskUtils';

describe('mock adapter follows the API contract', () => {
  beforeEach(() => tokenStorage.clear());

  it('auth + task CRUD + subtasks + planner', async () => {
    const api = createMockAdapter();
    await expect(api.tasks.list()).rejects.toMatchObject({ status: 401 });
    const { token, user } = await api.auth.register({ email: 'a@b.c', password: 'pw' });
    tokenStorage.set(token);
    expect((await api.auth.me()).email).toBe(user.email);
    expect(JSON.stringify(await api.auth.me())).not.toContain('pw');

    const main = await api.tasks.create({ title: 'Report', deadline: '2030-01-02T00:00:00.000Z', estimatedMinutes: 60, priority: 'HIGH' });
    const sub = await api.tasks.create({ title: 'Outline', parentTaskId: main.id, estimatedMinutes: 20 });
    await api.tasks.update(sub.id, { status: 'DONE' });
    const all = await api.tasks.list();
    const tree = buildTaskTree(all);
    expect(tree).toHaveLength(1);
    expect(tree[0].subtasks[0].status).toBe('DONE');
    expect(computeStats(all).completionRate).toBe(50);

    const p = await api.planner.preview({ availableMinutes: 90 });
    expect(p.items.map((i) => i.taskId)).toEqual([main.id]);
    const cur = await api.planner.apply({ previewId: p.previewId });
    expect((await api.planner.current())?.id).toBe(cur.id);

    await api.tasks.remove(main.id);
    expect(await api.tasks.list()).toEqual([]);
    await expect(api.tasks.get(main.id)).rejects.toMatchObject({ kind: 'NOT_FOUND' });
  });
});
