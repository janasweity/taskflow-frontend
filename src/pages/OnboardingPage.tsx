import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import mobileTasks from '../assets/illustrations/mobile-tasks.svg';
import { BackgroundBlobs, FloatingShape } from '../components/Decor';
import { Icon } from '../components/Icon';
import { ThemeToggle } from '../components/ThemeToggle';
import { cx } from '../components/ui';
import { forwardFrom } from '../lib/authRedirect';

function ArtTasks() {
  return (
    <div className="relative mx-auto h-full w-full max-w-sm">
      <FloatingShape kind="ring" size={120} className="-right-2 top-0" depth={1} />
      <FloatingShape kind="ball" size={48} className="left-4 top-14" delay={-2} depth={0.3} />
      <FloatingShape kind="pill" size={98} className="bottom-8 -left-2" delay={-4} rotate={-20} depth={0.6} />
      <img src={mobileTasks} alt="" className="relative h-full w-full object-contain p-6" />
    </div>
  );
}

function ArtReminders() {
  const rows = [
    { t: 'Client meeting', s: 'Overdue · 10:00', tone: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300' },
    { t: 'Networks quiz', s: 'Today · 14:00', tone: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200' },
    { t: 'Project report', s: 'In 2 days', tone: 'bg-aqua text-deeper' },
  ];
  return (
    <div className="relative mx-auto flex h-full w-full max-w-sm items-center justify-center">
      <FloatingShape kind="ball" size={78} className="right-2 top-2" depth={0.3} />
      <FloatingShape kind="ring" size={90} className="bottom-2 left-0" delay={-3} depth={1} />
      <div className="relative w-64 space-y-3">
        <div className="animate-float mx-auto mb-2 grid size-16 place-items-center rounded-3xl bg-deep text-aqua shadow-xl" style={{ ['--r' as string]: '-8deg' }}>
          <Icon name="bell" size={30} />
        </div>
        {rows.map((r, i) => (
          <div key={r.t} className="glass flex items-center gap-3 rounded-2xl p-3 shadow-lg" style={{ transform: `translateX(${(i - 1) * 14}px)` }}>
            <span className={cx('grid size-9 place-items-center rounded-full', r.tone)}><Icon name={i === 0 ? 'alert' : 'clock'} size={16} /></span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-extrabold">{r.t}</span>
              <span className="text-xs font-bold text-mut">{r.s}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ArtPlanner() {
  return (
    <div className="relative mx-auto flex h-full w-full max-w-sm items-center justify-center">
      <FloatingShape kind="ring" size={134} className="-left-2 top-0" delay={-1} depth={1} />
      <FloatingShape kind="pill" size={112} className="bottom-6 right-0" delay={-3} rotate={25} depth={0.6} />
      <div className="relative w-64 rounded-[28px] bg-deep p-4 text-white shadow-2xl">
        <p className="flex items-center gap-2 text-xs font-bold text-aqua"><Icon name="sparkle" size={14} /> Suggested plan</p>
        {[
          ['09:00', 'Write report', 'On track', 'bg-aqua text-deeper'],
          ['11:00', 'SQL schema', 'Moved', 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200'],
          ['14:00', 'Quiz practice', 'On track', 'bg-aqua text-deeper'],
        ].map(([time, t, chip, cls]) => (
          <div key={t} className="glass-dark mt-2 flex items-center gap-3 rounded-2xl p-3">
            <span className="w-10 text-xs font-bold text-white/70">{time}</span>
            <span className="flex-1 text-sm font-extrabold">{t}</span>
            <span className={cx('rounded-full px-2 py-0.5 text-[10px] font-bold', cls)}>{chip}</span>
          </div>
        ))}
      </div>
      <span className="animate-float absolute right-10 top-10 grid size-12 place-items-center rounded-2xl bg-aqua text-deep shadow-lg" style={{ animationDelay: '-2s' }}>
        <Icon name="sparkle" size={24} />
      </span>
    </div>
  );
}

const SLIDES = [
  { art: <ArtTasks />, title: 'Create and check daily tasks', text: 'Break big tasks into small steps, then tick them off one by one.' },
  { art: <ArtReminders />, title: 'Never miss a deadline', text: 'Smart in-app reminders for overdue tasks and what is due soon.' },
  { art: <ArtPlanner />, title: 'Life changes. Your plan should too.', text: 'When your day goes off track, the AI planner reorganizes the rest of your week.' },
];

const clampSlide = (n: number) => Math.max(0, Math.min(SLIDES.length - 1, n));
const stepHash = (n: number) => `#step-${n + 1}`;
/** "#step-2" -> 1; anything else -> null. */
function slideFromHash(hash: string): number | null {
  const m = /^#step-(\d+)$/.exec(hash);
  if (!m) return null;
  const n = Number(m[1]) - 1;
  return n >= 0 && n < SLIDES.length ? n : null;
}

/**
 * Each slide is its own history entry (/welcome#step-1..3), so the browser
 * Back button walks back through the slides. The URL hash is the source of
 * truth; swipe, dots, arrow button and keyboard all push a new hash, and the
 * track scrolls to whatever the hash says (including after Back/Forward).
 */
export function OnboardingPage() {
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  // Keep "redirect back after login" info while moving between slides and on to /login.
  const fromState = forwardFrom(state);
  const fromRef = useRef(fromState);
  useLayoutEffect(() => {
    fromRef.current = fromState;
  });
  const hashSlide = slideFromHash(hash);
  const current = hashSlide ?? 0;
  const [i, setI] = useState(current); // visual index (follows the finger while swiping)
  const track = useRef<HTMLDivElement>(null);
  const currentRef = useRef(current);
  const firstScroll = useRef(true);
  useLayoutEffect(() => {
    currentRef.current = current;
  }, [current]);

  const go = useCallback(
    (n: number) => {
      const next = clampSlide(n);
      if (next !== currentRef.current) navigate({ pathname: '/welcome', hash: stepHash(next) }, { state: fromRef.current });
    },
    [navigate],
  );
  // Skip / Get started: normal push, so Back returns to the slide you left from.
  const finish = () => navigate('/login', { state: fromState });

  // Normalize a missing/invalid hash to #step-1 without adding a history entry.
  useEffect(() => {
    if (hashSlide === null) navigate({ pathname: '/welcome', hash: stepHash(0) }, { replace: true, state: fromRef.current });
  }, [hashSlide, navigate]);

  // Hash -> scroll position.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    setI(current);
    const left = current * el.clientWidth;
    if (Math.abs(el.scrollLeft - left) > 1) {
      el.scrollTo({ left, behavior: firstScroll.current ? 'instant' : 'smooth' });
    }
    firstScroll.current = false;
  }, [current]);

  // Scroll position -> hash (when a swipe settles), plus keyboard arrows.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const indexNow = () => clampSlide(Math.round(el.scrollLeft / el.clientWidth));
    let settle: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      setI(indexNow());
      clearTimeout(settle);
      settle = setTimeout(() => go(indexNow()), 150);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(currentRef.current + 1);
      if (e.key === 'ArrowLeft') go(currentRef.current - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(settle);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, [go]);

  const last = i === SLIDES.length - 1;

  return (
    <div className="relative flex min-h-dvh items-center justify-center p-0 sm:p-6">
      <BackgroundBlobs />
      {/* Absolutely positioned (wrapper inside ThemeToggle), so it is not a flex item and the card stays centered. */}
      <ThemeToggle pinned />
      <div className="glass relative flex h-dvh w-full max-w-md flex-col overflow-hidden sm:h-[min(820px,92dvh)] sm:rounded-[40px] sm:shadow-2xl">
        {/* Below sm the card fills the screen, so leave room on the right for the pinned theme toggle. */}
        <div className="flex min-h-11 items-center justify-between pl-6 pr-[4.5rem] pt-6 sm:pr-6">
          <span className="flex items-center gap-2 font-black">
            <span className="grid size-8 place-items-center rounded-xl bg-deep text-aqua"><Icon name="check" size={16} stroke={3} /></span>
            TaskFlow
          </span>
          {!last && <button onClick={finish} className="min-h-11 rounded-full px-4 text-sm font-bold text-mut hover:bg-white/60 dark:hover:bg-white/10">Skip</button>}
        </div>

        <div ref={track} className="no-scrollbar flex flex-1 snap-x snap-mandatory overflow-x-auto" aria-roledescription="carousel">
          {SLIDES.map((s, n) => (
            <section key={n} aria-label={`${n + 1} of ${SLIDES.length}`} className="flex w-full shrink-0 snap-start flex-col px-6">
              <div className="min-h-0 flex-1 py-4">{s.art}</div>
              <div className={cx('pb-4', i === n && 'animate-fade-up')}>
                <h1 className="text-[34px] font-black leading-[1.05] text-balance">{s.title}</h1>
                <p className="mt-3 text-lg text-mut">{s.text}</p>
              </div>
            </section>
          ))}
        </div>

        <div className="flex items-center justify-between px-6 pb-8 pt-2">
          <div className="flex gap-1.5" role="tablist" aria-label="Slides">
            {SLIDES.map((_, n) => (
              <button key={n} role="tab" aria-selected={i === n} aria-label={`Slide ${n + 1}`} onClick={() => go(n)} className={cx('h-2 rounded-full transition-all', i === n ? 'w-8 bg-deep dark:bg-teal' : 'w-2 bg-sage')} />
            ))}
          </div>
          <button
            onClick={() => (last ? finish() : go(i + 1))}
            aria-label={last ? 'Get started' : 'Next'}
            className={cx('flex h-16 items-center justify-center gap-2 rounded-full bg-ink font-extrabold text-white dark:bg-deep shadow-xl transition-all hover:bg-deeper', last ? 'px-7' : 'w-20')}
          >
            {last && 'Get started'} <Icon name="chevron" size={24} stroke={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
