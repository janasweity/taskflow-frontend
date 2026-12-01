import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { TaskModal } from '../components/TaskModal';
import { useTasks } from '../hooks/useTasks';
import type { UseTasksResult } from '../hooks/useTasks';
import type { CreateTaskInput, ID, Task, TaskNode } from '../types/api';

export interface EditorState {
  task?: Task;
  defaults?: Partial<CreateTaskInput>;
}

export interface TasksContextValue extends UseTasksResult {
  nodeById: ReadonlyMap<ID, TaskNode>;
  openEditor(state?: EditorState): void;
}

const Ctx = createContext<TasksContextValue | null>(null);

/** One shared task store for all signed-in pages + the global create/edit modal. */
export function TasksProvider({ children }: { children: ReactNode }) {
  const t = useTasks();
  const [editor, setEditor] = useState<EditorState | null>(null);
  const nodeById = useMemo(() => new Map(t.tree.map((n) => [n.id, n])), [t.tree]);
  const openEditor = useCallback((s: EditorState = {}) => setEditor(s), []);
  const value = useMemo(() => ({ ...t, nodeById, openEditor }), [t, nodeById, openEditor]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {editor && <TaskModal key={editor.task?.id ?? 'new'} state={editor} onClose={() => setEditor(null)} />}
    </Ctx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTasksContext(): TasksContextValue {
  const c = useContext(Ctx);
  if (!c) throw new Error('useTasksContext must be used inside <TasksProvider>');
  return c;
}
