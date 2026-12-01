import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { USE_MOCK_API } from '../api';
import { Icon } from '../components/Icon';
import { useToast } from '../components/Toast';
import { Button, Checkbox, ErrorState, PriorityChip, Skeleton, cx } from '../components/ui';
import { useTasksContext } from '../context/TasksContext';
import { usePlanner } from '../hooks/usePlanner';
import { fmtMinutes, fmtTime } from '../lib/date';
import type { ID, PlanChangeType, PlanItem } from '../types/api';

const PRESETS = [60, 120, 240, 360];

const CHANGE: Record<PlanChangeType, { label: string; cls: string }> = {
  KEEP: { label: 'On track', cls: 'bg-aqua text-deeper' },
  MOVE: { label: 'Moved', cls: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200' },
  DEFER: { label: 'At risk', cls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' },
  SPLIT: { label: 'Split', cls: 'bg-sage/60 text-deeper dark:text-aqua' },
};
export function ChangeChip({ change }: { change: PlanChangeType }) {
  return <span className={cx('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-bold', CHANGE[change].cls)}>{CHANGE[change].label}</span>;
}

/** Groups plan items by calendar day, in order. */
export function groupByDay(items: PlanItem[]) {
  const m = new Map<string, PlanItem[]>();
  for (const i of [...items].sort((a, b) => a.scheduledStart.localeCompare(b.scheduledStart))) {
    const k = new Date(i.scheduledStart).toDateString();
    m.set(k, [...(m.get(k) ?? []), i]);
  }
  return [...m.entries()].map(([k, list]) => ({ date: new Date(k), items: list }));
}

const dayTitle = (d: Date) => {
  const t = new Date();
  const tm = new Date();
  tm.setDate(tm.getDate() + 1);
  if (d.toDateString() === t.toDateString()) return 'Today';
  if (d.toDateString() === tm.toDateString()) return 'Tomorrow';
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
};

export function PlannerPage() {
  const { tree, tasks } = useTasksContext();
  const planner = usePlanner();
  const toast = useToast();
  const navigate = useNavigate();

  const open = tree.filter((t) => t.status !== 'DONE');
  const [minutes, setMinutes] = useState(240);
  const [from, setFrom] = useState<'now' | 'tomorrow'>('now');
  const [note, setNote] = useState('');
  const [excluded, setExcluded] = useState<Set<ID>>(new Set());
  const selected = open.filter((t) => !excluded.has(t.id));
  const tasksById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  async function generate() {
    const start = new Date();
    if (from === 'tomorrow') {
      start.setDate(start.getDate() + 1);
      start.setHours(9, 0, 0, 0);
    }
    await planner.requestPreview({ availableMinutes: minutes, startDate: start.toISOString(), note: note.trim() || undefined, taskIds: selected.map((t) => t.id) });
  }

  async function apply() {
    const plan = await planner.applyPreview();
    if (plan) {
      toast.show('Plan applied to your schedule');
      navigate('/schedule');
    } else toast.show('Could not apply the plan', 'error');
  }

  const p = planner.preview;
  const days = p ? groupByDay(p.items) : [];
  const unscheduled = p ? p.atRiskTaskIds.filter((id) => !p.items.some((i) => i.taskId === id)) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-3 text-4xl font-black sm:text-5xl">
          AI Planner <span className="grid size-11 place-items-center rounded-2xl bg-aqua text-deep"><Icon name="sparkle" size={24} /></span>
        </h1>
        <p className="mt-2 max-w-xl text-mut">Plans changed? Tell the planner how much time you have, and it reorganizes your unfinished work around deadlines and priorities.</p>
        {USE_MOCK_API && <p className="mt-3 inline-block rounded-full bg-amber-100 dark:bg-amber-950/60 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-200">Demo mode: plans are generated locally until the AI backend is connected.</p>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Inputs */}
        <section className="space-y-5 rounded-[28px] bg-surface p-5 sm:p-6 lg:sticky lg:top-6">
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="pl-min" className="font-extrabold">Focus time per day</label>
              <span className="text-2xl font-black text-deep dark:text-teal tabular-nums">{fmtMinutes(minutes)}</span>
            </div>
            <input id="pl-min" type="range" min={30} max={600} step={15} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="mt-2 w-full accent-[var(--color-deep)]" />
            <div className="mt-2 flex gap-2">
              {PRESETS.map((m) => (
                <button key={m} onClick={() => setMinutes(m)} aria-pressed={minutes === m} className={cx('min-h-9 flex-1 rounded-full text-sm font-bold', minutes === m ? 'bg-deep text-white' : 'bg-mint text-deep dark:text-teal hover:bg-sage/60')}>
                  {m / 60}h
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="font-extrabold">Start from</span>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-full bg-mint p-1" role="radiogroup" aria-label="Start from">
              {(['now', 'tomorrow'] as const).map((v) => (
                <button key={v} role="radio" aria-checked={from === v} onClick={() => setFrom(v)} className={cx('min-h-10 rounded-full text-sm font-bold', from === v ? 'bg-deep text-white' : 'text-deep dark:text-teal')}>
                  {v === 'now' ? 'Right now' : 'Tomorrow 9:00'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="pl-note" className="font-extrabold">What changed? <span className="text-sm font-semibold text-mut">(optional)</span></label>
            <textarea id="pl-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={3} placeholder="e.g. I'm sick today, I only have the evening free" className="mt-2 w-full resize-y rounded-2xl border border-line bg-bg px-4 py-3 text-base outline-none focus:border-teal focus:ring-4 focus:ring-aqua dark:focus:ring-teal/30" />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="font-extrabold">Tasks to plan</span>
              <button className="text-sm font-bold text-deep dark:text-teal hover:underline" onClick={() => setExcluded(excluded.size ? new Set() : new Set(open.map((t) => t.id)))}>
                {excluded.size ? 'Select all' : 'Select none'}
              </button>
            </div>
            <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto pr-1">
              {open.map((t) => (
                <li key={t.id} className="flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-bg">
                  <Checkbox
                    checked={!excluded.has(t.id)}
                    label={`Include ${t.title}`}
                    onChange={(v) => setExcluded((s) => { const n = new Set(s); if (v) n.delete(t.id); else n.add(t.id); return n; })}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{t.title}</span>
                  <PriorityChip priority={t.priority} />
                </li>
              ))}
              {!open.length && <li className="text-sm text-mut">No unfinished tasks to plan.</li>}
            </ul>
          </div>

          <Button className="w-full" onClick={() => void generate()} loading={planner.previewStatus === 'loading'} disabled={!selected.length}>
            <Icon name="sparkle" size={18} /> {p ? 'Regenerate plan' : 'Generate plan'}
          </Button>
        </section>

        {/* Result */}
        <section aria-live="polite" className="min-w-0">
          {planner.previewStatus === 'idle' && (
            <div className="flex flex-col items-center rounded-[32px] border-2 border-dashed border-sage bg-surface/60 px-6 py-14 text-center">
              <span className="grid size-16 place-items-center rounded-3xl bg-aqua text-deep"><Icon name="sparkle" size={32} /></span>
              <h2 className="mt-4 text-xl font-black">Your suggested plan appears here</h2>
              <p className="mt-1 max-w-sm text-mut">Nothing changes until you review it and press <b>Apply plan</b>.</p>
            </div>
          )}
          {planner.previewStatus === 'loading' && (
            <div className="space-y-3">
              <p className="flex items-center gap-2 font-bold text-deep dark:text-teal"><Icon name="sparkle" size={18} /> Analyzing deadlines, priorities and your free time…</p>
              <Skeleton className="h-24" /><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" />
            </div>
          )}
          {planner.previewStatus === 'error' && <ErrorState message={planner.error ?? 'Could not generate a plan'} onRetry={() => void generate()} />}
          {planner.previewStatus === 'ready' && p && (
            <div className="space-y-4">
              <div className="rounded-[28px] bg-deep p-5 text-white">
                <p className="flex items-center gap-2 text-sm font-bold text-aqua"><Icon name="sparkle" size={16} /> Suggested plan</p>
                <p className="mt-1 text-lg font-extrabold leading-snug">{p.summary}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-full bg-white/15 px-3 py-1">{p.items.length} scheduled</span>
                  <span className="rounded-full bg-white/15 px-3 py-1">{p.items.filter((i) => i.change === 'MOVE').length} moved</span>
                  <span className={cx('rounded-full px-3 py-1', p.atRiskTaskIds.length ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' : 'bg-white/15')}>{p.atRiskTaskIds.length} at risk</span>
                </div>
              </div>
              {p.warnings.map((w) => (
                <p key={w} role="alert" className="flex items-start gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-4 text-sm font-bold text-rose-800 dark:text-rose-200"><Icon name="alert" size={18} /> {w}</p>
              ))}

              {days.map((d) => (
                <div key={d.date.toDateString()}>
                  <h3 className="mb-2 text-lg font-black">{dayTitle(d.date)}</h3>
                  <ol className="stagger space-y-2">
                    {d.items.map((i) => (
                      <li key={i.taskId} className="lift flex gap-3 rounded-3xl bg-surface p-4">
                        <div className="w-14 shrink-0 text-sm font-extrabold tabular-nums text-deep dark:text-teal">
                          {fmtTime(i.scheduledStart)}
                          <span className="block text-xs font-bold text-mut">{fmtTime(i.scheduledEnd)}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-extrabold">{i.title}</p>
                            <ChangeChip change={i.change} />
                          </div>
                          <p className="mt-1 flex items-start gap-1.5 text-sm text-mut"><Icon name="sparkle" size={14} className="mt-0.5 shrink-0 text-teal" /> {i.reason}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}

              {unscheduled.length > 0 && (
                <div className="rounded-3xl bg-rose-50 dark:bg-rose-950/40 p-4">
                  <p className="font-extrabold text-rose-800 dark:text-rose-200">Couldn't fit</p>
                  <ul className="mt-1 list-disc pl-5 text-sm text-rose-800 dark:text-rose-200">{unscheduled.map((id) => <li key={id}>{tasksById.get(id)?.title ?? 'Task'}</li>)}</ul>
                </div>
              )}

              <div className="sticky bottom-24 z-10 flex flex-wrap gap-2 rounded-full bg-surface/95 p-2 shadow-lg ring-1 ring-line backdrop-blur md:bottom-4">
                <Button className="flex-1" onClick={() => void apply()} loading={planner.applyStatus === 'applying'}><Icon name="check" size={18} /> Apply plan</Button>
                <Button variant="ghost" onClick={planner.discardPreview}>Discard</Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
