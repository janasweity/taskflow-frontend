const DAY = 86_400_000;

export const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();

export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const fmtShortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
export const fmtWeekday = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short' });

/** "Today 14:00", "Tomorrow", "In 3 days", "2 days overdue". */
export function relativeDeadline(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const diff = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / DAY);
  if (d < now) {
    if (diff === 0) return `Overdue · ${fmtTime(iso)}`;
    return `${-diff} day${diff === -1 ? '' : 's'} overdue`;
  }
  if (diff === 0) return `Today · ${fmtTime(iso)}`;
  if (diff === 1) return `Tomorrow · ${fmtTime(iso)}`;
  if (diff < 7) return `In ${diff} days`;
  return fmtShortDate(iso);
}

export function fmtMinutes(m: number | null | undefined): string {
  if (!m) return '—';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`;
}

/** ISO -> value for <input type="datetime-local"> in local time. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export const fromLocalInput = (v: string): string | null => (v ? new Date(v).toISOString() : null);
