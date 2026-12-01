import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import mobileTasks from '../assets/illustrations/mobile-tasks.svg';
import { BackgroundBlobs, FloatingShape } from '../components/Decor';
import { Icon } from '../components/Icon';
import { cx } from '../components/ui';

const KEY = 'taskflow.onboarded';
let seenInMemory = false; // fallback when storage is unavailable
// eslint-disable-next-line react-refresh/only-export-components
export function hasOnboarded(): boolean {
  if (seenInMemory) return true;
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
function markOnboarded() {
  seenInMemory = true;
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* ignore */
  }
}

function ArtTasks() {
  return (
    <div className="relative mx-auto h-full w-full max-w-sm">
      <FloatingShape kind="ring" size={86} className="right-2 top-4" />
      <FloatingShape kind="ball" size={34} className="left-6 top-16" delay={-2} />
      <FloatingShape kind="pill" size={70} className="bottom-10 left-0" delay={-4} rotate={-20} />
      <img src={mobileTasks} alt="" className="relative h-full w-full object-contain p-6" />
    </div>
  );
}

function ArtReminders() {
  const rows = [
    { t: 'Client meeting', s: 'Overdue · 10:00', tone: 'bg-rose-100 text-rose-700' },
    { t: 'Networks quiz', s: 'Today · 14:00', tone: 'bg-amber-100 text-amber-800' },
    { t: 'Project report', s: 'In 2 days', tone: 'bg-aqua text-deeper' },
  ];
  return (
    <div className="relative mx-auto flex h-full w-full max-w-sm items-center justify-center">
      <FloatingShape kind="ball" size={56} className="right-6 top-6" />
      <FloatingShape kind="ring" size={64} className="bottom-6 left-4" delay={-3} />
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
      <FloatingShape kind="ring" size={96} className="left-2 top-2" delay={-1} />
      <FloatingShape kind="pill" size={80} className="bottom-8 right-2" delay={-3} rotate={25} />
      <div className="relative w-64 rounded-[28px] bg-deep p-4 text-white shadow-2xl">
        <p className="flex items-center gap-2 text-xs font-bold text-aqua"><Icon name="sparkle" size={14} /> Suggested plan</p>
        {[
          ['09:00', 'Write report', 'On track', 'bg-aqua text-deeper'],
          ['11:00', 'SQL schema', 'Moved', 'bg-amber-100 text-amber-800'],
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

export function OnboardingPage() {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const go = (n: number) => track.current?.children[n]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  const finish = () => {
    markOnboarded();
    navigate('/login', { replace: true });
  };

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setI(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener('scroll', onScroll, { passive: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(Math.min(SLIDES.length - 1, Math.round(el.scrollLeft / el.clientWidth) + 1));
      if (e.key === 'ArrowLeft') go(Math.max(0, Math.round(el.scrollLeft / el.clientWidth) - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const last = i === SLIDES.length - 1;

  return (
    <div className="relative flex min-h-dvh items-center justify-center p-0 sm:p-6">
      <BackgroundBlobs />
      <div className="glass relative flex h-dvh w-full max-w-md flex-col overflow-hidden sm:h-[min(820px,92dvh)] sm:rounded-[40px] sm:shadow-2xl">
        <div className="flex items-center justify-between px-6 pt-6">
          <span className="flex items-center gap-2 font-black">
            <span className="grid size-8 place-items-center rounded-xl bg-deep text-aqua"><Icon name="check" size={16} stroke={3} /></span>
            TaskFlow
          </span>
          {!last && <button onClick={finish} className="min-h-11 rounded-full px-4 text-sm font-bold text-mut hover:bg-white/60">Skip</button>}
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
              <button key={n} role="tab" aria-selected={i === n} aria-label={`Slide ${n + 1}`} onClick={() => go(n)} className={cx('h-2 rounded-full transition-all', i === n ? 'w-8 bg-deep' : 'w-2 bg-sage')} />
            ))}
          </div>
          <button
            onClick={() => (last ? finish() : go(i + 1))}
            aria-label={last ? 'Get started' : 'Next'}
            className={cx('flex h-16 items-center justify-center gap-2 rounded-full bg-ink font-extrabold text-white shadow-xl transition-all hover:bg-deeper', last ? 'px-7' : 'w-20')}
          >
            {last && 'Get started'} <Icon name="chevron" size={24} stroke={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
