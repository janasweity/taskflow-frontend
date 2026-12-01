import { cx } from './ui';

/** Soft blurred colour blobs behind glass surfaces (decorative). */
export function BackgroundBlobs() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="animate-blob absolute -left-24 -top-24 size-[420px] rounded-full bg-aqua/80 blur-3xl" />
      <div className="animate-blob absolute -right-32 top-1/3 size-[480px] rounded-full bg-sage/50 blur-3xl" style={{ animationDelay: '-5s' }} />
      <div className="animate-blob absolute -bottom-40 left-1/3 size-[420px] rounded-full bg-mint blur-3xl" style={{ animationDelay: '-9s' }} />
    </div>
  );
}

type ShapeKind = 'ring' | 'ball' | 'pill';
/** Floating 3D-looking shape. Position it with className (absolute + top/left...). */
export function FloatingShape({ kind, size, className, delay = 0, rotate = 0 }: { kind: ShapeKind; size: number; className?: string; delay?: number; rotate?: number }) {
  const h = kind === 'pill' ? size * 0.42 : size;
  return (
    <span
      aria-hidden="true"
      className={cx('animate-float pointer-events-none absolute block', `shape-${kind}`, className)}
      style={{ width: size, height: h, animationDelay: `${delay}s`, ['--r' as string]: `${rotate}deg` }}
    />
  );
}
