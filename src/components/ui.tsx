import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { TaskPriority, TaskStatus } from '../types/api';
import { Icon } from './Icon';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export { cx };

type BtnVariant = 'primary' | 'soft' | 'ghost' | 'danger' | 'light';
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-deep text-white hover:bg-deeper',
  soft: 'bg-mint text-deep dark:text-teal hover:bg-sage/60',
  ghost: 'bg-transparent text-ink hover:bg-mint/60',
  danger: 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/70',
  light: 'bg-aqua text-deeper hover:bg-white',
};

export function Button({ variant = 'primary', loading, className, children, disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx('inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold transition disabled:cursor-not-allowed disabled:opacity-60', BTN[variant], className)}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button {...rest} aria-label={label} title={label} className={cx('glass relative grid size-11 place-items-center rounded-full text-ink transition hover:bg-white dark:hover:bg-mint', className)}>
      {children}
    </button>
  );
}

const PRIORITY: Record<TaskPriority, { label: string; cls: string }> = {
  LOW: { label: 'Low', cls: 'bg-aqua text-deeper' },
  MEDIUM: { label: 'Medium', cls: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200' },
  HIGH: { label: 'High', cls: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' },
};
export const PRIORITY_LABEL = (p: TaskPriority) => PRIORITY[p].label;

export function PriorityChip({ priority, className }: { priority: TaskPriority; className?: string }) {
  return <span className={cx('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-bold', PRIORITY[priority].cls, className)}>{PRIORITY[priority].label}</span>;
}

const STATUS: Record<TaskStatus, { label: string; cls: string }> = {
  TODO: { label: 'To do', cls: 'bg-line text-mut' },
  IN_PROGRESS: { label: 'In progress', cls: 'bg-sage/60 text-deeper dark:text-aqua' },
  DONE: { label: 'Done', cls: 'bg-deep text-white' },
};
export const STATUS_LABEL = (s: TaskStatus) => STATUS[s].label;
export function StatusChip({ status }: { status: TaskStatus }) {
  return <span className={cx('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-bold', STATUS[status].cls)}>{STATUS[status].label}</span>;
}

export function ProgressBar({ value, dark, className }: { value: number; dark?: boolean; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <div className={cx('h-1.5 flex-1 overflow-hidden rounded-full', dark ? 'bg-white/20' : 'bg-line')} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={cx('h-full rounded-full transition-all', dark ? 'bg-aqua' : 'bg-teal')} style={{ width: `${pct}%` }} />
      </div>
      <span className={cx('w-9 text-right text-xs font-bold tabular-nums', dark ? 'text-white/80' : 'text-mut')}>{pct}%</span>
    </div>
  );
}

export function Checkbox({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2 transition disabled:opacity-50', checked ? 'border-deep bg-deep text-white' : 'border-sage bg-surface hover:border-teal dark:border-teal/60')}
    >
      {checked && <span className="animate-check grid place-items-center"><Icon name="check" size={14} stroke={3} /></span>}
    </button>
  );
}

export function Spinner({ size = 24, className }: { size?: number; className?: string }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', className)} style={{ width: size, height: size }} aria-label="Loading" />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-3xl bg-mint/70', className)} />;
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-sage bg-surface/60 px-6 py-10 text-center">
      <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r="34" fill="var(--color-mint)" />
        <rect x="22" y="18" width="28" height="36" rx="6" fill="var(--color-surface)" stroke="var(--color-teal)" strokeWidth="2.5" />
        <path d="M29 30h14M29 37h14M29 44h8" stroke="var(--color-sage)" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <h3 className="mt-3 text-lg font-extrabold">{title}</h3>
      {text && <p className="mt-1 max-w-xs text-sm text-mut">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-3xl bg-rose-50 dark:bg-rose-950/40 px-6 py-8 text-center text-rose-800 dark:text-rose-200">
      <Icon name="alert" size={28} />
      <p className="mt-2 font-bold">{message}</p>
      {onRetry && (
        <Button variant="danger" className="mt-4" onClick={onRetry}>
          <Icon name="refresh" size={16} /> Try again
        </Button>
      )}
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  return <span className={cx('grid size-12 shrink-0 place-items-center rounded-full bg-sage text-lg font-extrabold text-deeper dark:bg-teal ring-4 ring-surface', className)}>{initials || '?'}</span>;
}
