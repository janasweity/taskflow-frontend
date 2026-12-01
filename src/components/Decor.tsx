import { useEffect } from 'react';
import { cx } from './ui';

/** Soft blurred colour blobs behind glass surfaces (decorative). */
export function BackgroundBlobs() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden dark:opacity-25">
      <div className="animate-blob absolute -left-24 -top-24 size-[420px] rounded-full bg-aqua blur-3xl" />
      <div className="animate-blob absolute -right-32 top-1/3 size-[480px] rounded-full bg-sage/80 blur-3xl" style={{ animationDelay: '-4s' }} />
      <div className="animate-blob absolute -bottom-40 left-1/3 size-[420px] rounded-full bg-mint blur-3xl" style={{ animationDelay: '-7s' }} />
      <div className="animate-blob absolute -left-32 top-2/3 size-[340px] rounded-full bg-teal/30 blur-3xl" style={{ animationDelay: '-2s' }} />
    </div>
  );
}

/* ---------- Mouse parallax (one shared listener for every shape) ---------- */

let parallaxUsers = 0;
let detachParallax: (() => void) | null = null;

function parallaxAllowed(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  // No parallax on touch devices or for users who asked for less motion.
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function attachParallax(): () => void {
  const root = document.documentElement;
  let frame = 0;
  let x = 0;
  let y = 0;
  const onMove = (e: MouseEvent) => {
    x = (e.clientX / window.innerWidth) * 2 - 1;
    y = (e.clientY / window.innerHeight) * 2 - 1;
    if (frame) return; // requestAnimationFrame throttle
    frame = requestAnimationFrame(() => {
      frame = 0;
      root.style.setProperty('--mx', x.toFixed(3));
      root.style.setProperty('--my', y.toFixed(3));
    });
  };
  window.addEventListener('mousemove', onMove, { passive: true });
  return () => {
    window.removeEventListener('mousemove', onMove);
    cancelAnimationFrame(frame);
    root.style.removeProperty('--mx');
    root.style.removeProperty('--my');
  };
}

/** Ref-counted: the listener exists only while at least one parallax shape is mounted. */
function useSharedParallax(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    parallaxUsers += 1;
    if (parallaxUsers === 1 && parallaxAllowed()) detachParallax = attachParallax();
    return () => {
      parallaxUsers -= 1;
      if (parallaxUsers === 0 && detachParallax) {
        detachParallax();
        detachParallax = null;
      }
    };
  }, [enabled]);
}

type ShapeKind = 'ring' | 'ball' | 'pill';
/**
 * Floating 3D-looking shape. Position it with className (absolute + top/left...).
 * `depth` (0.2-1) turns on mouse parallax: the shape shifts up to depth * 30px.
 * Parallax sits on the outer wrapper, the float animation on the inner element.
 */
export function FloatingShape({
  kind,
  size,
  className,
  delay = 0,
  rotate = 0,
  depth,
}: {
  kind: ShapeKind;
  size: number;
  className?: string;
  delay?: number;
  rotate?: number;
  depth?: number;
}) {
  const h = kind === 'pill' ? size * 0.42 : size;
  const d = depth === undefined ? undefined : Math.min(1, Math.max(0.2, depth));
  useSharedParallax(d !== undefined);
  return (
    <span
      aria-hidden="true"
      className={cx('pointer-events-none absolute block', d !== undefined && 'parallax', className)}
      style={{ width: size, height: h, ['--depth' as string]: d }}
    >
      <span
        className={cx('animate-float block size-full', `shape-${kind}`)}
        style={{ animationDelay: `${delay}s`, ['--r' as string]: `${rotate}deg` }}
      />
    </span>
  );
}
