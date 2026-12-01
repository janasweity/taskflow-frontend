import { useState } from 'react';
import type { ChangeEvent, FormEvent, InputHTMLAttributes, ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { DEMO_CREDENTIALS, USE_MOCK_API } from '../api';
import mobileTasks from '../assets/illustrations/mobile-tasks.svg';
import { BackgroundBlobs, FloatingShape } from '../components/Decor';
import { Icon } from '../components/Icon';
import { ThemeToggle } from '../components/ThemeToggle';
import { Button, cx } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { forwardFrom, postLoginPath } from '../lib/authRedirect';

const field = 'w-full rounded-2xl border border-line bg-surface px-4 py-3 text-base outline-none transition focus:border-teal focus:ring-4 focus:ring-aqua dark:focus:ring-teal/30 sm:min-h-[52px]';
const submitBtn = 'w-full sm:min-h-[52px]';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// UNVERIFIED: must match backend validation
const PASSWORD_MIN_LENGTH = 8;

function Logo({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-xl font-black">
      <span className={cx('grid size-9 place-items-center rounded-2xl', onDark ? 'bg-aqua text-deeper' : 'bg-deep text-aqua')}><Icon name="check" size={20} stroke={3} /></span>
      TaskFlow
    </span>
  );
}

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      {/* Outside the grid and absolutely positioned, so it never takes a grid cell. */}
      <ThemeToggle pinned />
      {/* Exactly 2 grid children: the green panel and the form section. */}
      <div className="grid min-h-dvh md:grid-cols-2">
        <section className="relative hidden min-h-dvh overflow-hidden bg-deep p-12 text-white md:flex md:flex-col">
          <Logo onDark />
          <h1 className="mt-auto max-w-md text-5xl font-black leading-[1.05]">Organize your tasks efficiently.</h1>
          <p className="mt-4 max-w-sm text-lg text-white/75">Main tasks, small steps, clear deadlines, so you always know what to do next.</p>
          {/* 4 moving shapes max per screen. Depths: ring 1, pill 0.6, balls 0.3. */}
          <FloatingShape kind="ring" size={154} className="right-8 top-6" depth={1} />
          <FloatingShape kind="ball" size={62} className="left-1/2 top-24" delay={-3} depth={0.3} />
          <FloatingShape kind="pill" size={126} className="bottom-40 right-8" delay={-5} rotate={-18} depth={0.6} />
          <FloatingShape kind="ball" size={30} className="bottom-64 left-12" delay={-1.5} depth={0.3} />
          <img src={mobileTasks} alt="" className="pointer-events-none absolute left-1/2 top-1/2 w-[78%] max-w-md -translate-x-1/2 -translate-y-[62%] drop-shadow-2xl" />
        </section>
        <section className="relative flex flex-col items-center justify-center overflow-hidden p-6">
          <BackgroundBlobs />
          {/* The green panel (with the logo) is hidden below md, so show the logo here instead. */}
          <div className="mb-6 md:hidden"><Logo /></div>
          {/* Mobile keeps max-w-sm / p-6 / text-3xl / 44px controls; sm and up get the bigger card. */}
          <div className="glass animate-fade-up w-full max-w-sm rounded-[32px] p-6 shadow-xl sm:max-w-md sm:p-10">
            <h2 className="text-3xl font-black sm:text-4xl">{title}</h2>
            <p className="mt-1 text-mut">{subtitle}</p>
            {children}
          </div>
        </section>
      </div>
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-sm font-semibold text-rose-700 dark:text-rose-300">{msg}</p> : null;
}

/** Password input with a show/hide toggle (44px target). */
function PasswordInput({ invalid, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...rest} type={visible ? 'text' : 'password'} className={cx(field, 'pr-12', invalid && 'border-rose-400', className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-controls={rest.id}
        className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-mut transition hover:bg-mint hover:text-deep dark:hover:text-teal"
      >
        <Icon name={visible ? 'eye-off' : 'eye'} size={20} />
      </button>
    </div>
  );
}

export function LoginPage() {
  const { login, submitting, error, clearError } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const v: Record<string, string> = {};
    if (!EMAIL_RE.test(email)) v.email = 'Enter a valid email';
    if (!password) v.password = 'Enter your password';
    setErrs(v);
    if (Object.keys(v).length) return;
    if (await login({ email: email.trim(), password })) navigate(postLoginPath(state));
  }

  return (
    <Shell title="Welcome back" subtitle="Log in to continue planning your day.">
      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
        {error && <p role="alert" className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-bold text-rose-800 dark:text-rose-200">{error}</p>}
        <div>
          <label htmlFor="em" className="mb-1.5 block text-sm font-bold text-mut">Email</label>
          <input id="em" type="email" autoComplete="email" className={cx(field, errs.email && 'border-rose-400')} value={email} onChange={(e) => { setEmail(e.target.value); clearError(); }} />
          <FieldError msg={errs.email} />
        </div>
        <div>
          <label htmlFor="pw" className="mb-1.5 block text-sm font-bold text-mut">Password</label>
          <PasswordInput id="pw" autoComplete="current-password" invalid={!!errs.password} value={password} onChange={(e) => { setPassword(e.target.value); clearError(); }} />
          <FieldError msg={errs.password} />
        </div>
        <Button type="submit" loading={submitting} className={submitBtn}>Log in</Button>
        {USE_MOCK_API && (
          <button
            type="button"
            onClick={() => { setEmail(DEMO_CREDENTIALS.email); setPassword(DEMO_CREDENTIALS.password); }}
            className="w-full rounded-2xl border-2 border-dashed border-sage px-4 py-3 text-sm font-bold text-deep dark:text-teal hover:bg-mint"
          >
            Use demo account (mock mode)
          </button>
        )}
        <p className="text-center text-sm text-mut">No account? <Link to="/register" state={forwardFrom(state)} className="font-bold text-deep dark:text-teal hover:underline">Create one</Link></p>
      </form>
    </Shell>
  );
}

export function RegisterPage() {
  const { register, submitting, error, clearError } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    clearError();
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const v: Record<string, string> = {};
    if (!f.name.trim()) v.name = 'Enter your name';
    if (!EMAIL_RE.test(f.email)) v.email = 'Enter a valid email';
    if (f.password.length < PASSWORD_MIN_LENGTH) v.password = `Use at least ${PASSWORD_MIN_LENGTH} characters`;
    if (f.confirm !== f.password) v.confirm = 'Passwords do not match';
    setErrs(v);
    if (Object.keys(v).length) return;
    if (await register({ name: f.name.trim(), email: f.email.trim(), password: f.password })) navigate(postLoginPath(state));
  }

  const label = (k: keyof typeof f, text: string) => <label htmlFor={`r-${k}`} className="mb-1.5 block text-sm font-bold text-mut">{text}</label>;
  const input = (k: keyof typeof f, text: string, type: string, ac: string) => (
    <div>
      {label(k, text)}
      <input id={`r-${k}`} type={type} autoComplete={ac} className={cx(field, errs[k] && 'border-rose-400')} value={f[k]} onChange={set(k)} />
      <FieldError msg={errs[k]} />
    </div>
  );

  return (
    <Shell title="Create your account" subtitle="It takes less than a minute.">
      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
        {error && <p role="alert" className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-bold text-rose-800 dark:text-rose-200">{error}</p>}
        {input('name', 'Full name', 'text', 'name')}
        {input('email', 'Email', 'email', 'email')}
        <div>
          {label('password', 'Password')}
          <PasswordInput id="r-password" autoComplete="new-password" aria-describedby={errs.password ? undefined : 'r-password-hint'} invalid={!!errs.password} value={f.password} onChange={set('password')} />
          {!errs.password && <p id="r-password-hint" className="mt-1 text-sm text-mut">At least {PASSWORD_MIN_LENGTH} characters.</p>}
          <FieldError msg={errs.password} />
        </div>
        <div>
          {label('confirm', 'Confirm password')}
          <PasswordInput id="r-confirm" autoComplete="new-password" invalid={!!errs.confirm} value={f.confirm} onChange={set('confirm')} />
          <FieldError msg={errs.confirm} />
        </div>
        <Button type="submit" loading={submitting} className={submitBtn}>Create account</Button>
        <p className="text-center text-sm text-mut">Already have an account? <Link to="/login" state={forwardFrom(state)} className="font-bold text-deep dark:text-teal hover:underline">Log in</Link></p>
      </form>
    </Shell>
  );
}
