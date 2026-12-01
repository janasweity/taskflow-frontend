import { useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { DEMO_CREDENTIALS, USE_MOCK_API } from '../api';
import mobileTasks from '../assets/illustrations/mobile-tasks.svg';
import { BackgroundBlobs, FloatingShape } from '../components/Decor';
import { Icon } from '../components/Icon';
import { Button, cx } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const field = 'w-full rounded-2xl border border-line bg-surface px-4 py-3 text-base outline-none transition focus:border-teal focus:ring-4 focus:ring-aqua';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-deep p-12 text-white md:flex md:flex-col">
        <span className="flex items-center gap-2 text-xl font-black">
          <span className="grid size-9 place-items-center rounded-2xl bg-aqua text-deeper"><Icon name="check" size={20} stroke={3} /></span>
          TaskFlow
        </span>
        <h1 className="mt-auto max-w-md text-5xl font-black leading-[1.05]">Organize your tasks efficiently.</h1>
        <p className="mt-4 max-w-sm text-lg text-white/75">Main tasks, small steps, clear deadlines, so you always know what to do next.</p>
        <FloatingShape kind="ring" size={110} className="right-12 top-10" />
        <FloatingShape kind="ball" size={44} className="left-1/2 top-28" delay={-3} />
        <FloatingShape kind="pill" size={90} className="bottom-40 right-10" delay={-5} rotate={-18} />
        <img src={mobileTasks} alt="" className="pointer-events-none absolute left-1/2 top-1/2 w-[78%] max-w-md -translate-x-1/2 -translate-y-[62%] drop-shadow-2xl" />
      </section>
      <section className="relative flex items-center justify-center overflow-hidden p-6">
        <BackgroundBlobs />
        <div className="glass animate-fade-up w-full max-w-sm rounded-[32px] p-6 shadow-xl sm:p-8">
          <h2 className="text-3xl font-black">{title}</h2>
          <p className="mt-1 text-mut">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-sm font-semibold text-rose-700">{msg}</p> : null;
}

export function LoginPage() {
  const { login, submitting, error, clearError } = useAuth();
  const navigate = useNavigate();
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
    if (await login({ email: email.trim(), password })) navigate('/', { replace: true });
  }

  return (
    <Shell title="Welcome back" subtitle="Log in to continue planning your day.">
      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
        {error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800">{error}</p>}
        <div>
          <label htmlFor="em" className="mb-1.5 block text-sm font-bold text-mut">Email</label>
          <input id="em" type="email" autoComplete="email" className={cx(field, errs.email && 'border-rose-400')} value={email} onChange={(e) => { setEmail(e.target.value); clearError(); }} />
          <FieldError msg={errs.email} />
        </div>
        <div>
          <label htmlFor="pw" className="mb-1.5 block text-sm font-bold text-mut">Password</label>
          <input id="pw" type="password" autoComplete="current-password" className={cx(field, errs.password && 'border-rose-400')} value={password} onChange={(e) => { setPassword(e.target.value); clearError(); }} />
          <FieldError msg={errs.password} />
        </div>
        <Button type="submit" loading={submitting} className="w-full">Log in</Button>
        {USE_MOCK_API && (
          <button
            type="button"
            onClick={() => { setEmail(DEMO_CREDENTIALS.email); setPassword(DEMO_CREDENTIALS.password); }}
            className="w-full rounded-2xl border-2 border-dashed border-sage px-4 py-3 text-sm font-bold text-deep hover:bg-mint"
          >
            Use demo account (mock mode)
          </button>
        )}
        <p className="text-center text-sm text-mut">No account? <Link to="/register" className="font-bold text-deep hover:underline">Create one</Link></p>
      </form>
    </Shell>
  );
}

export function RegisterPage() {
  const { register, submitting, error, clearError } = useAuth();
  const navigate = useNavigate();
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
    if (f.password.length < 8) v.password = 'Use at least 8 characters';
    if (f.confirm !== f.password) v.confirm = 'Passwords do not match';
    setErrs(v);
    if (Object.keys(v).length) return;
    if (await register({ name: f.name.trim(), email: f.email.trim(), password: f.password })) navigate('/', { replace: true });
  }

  const input = (k: keyof typeof f, label: string, type: string, ac: string) => (
    <div>
      <label htmlFor={`r-${k}`} className="mb-1.5 block text-sm font-bold text-mut">{label}</label>
      <input id={`r-${k}`} type={type} autoComplete={ac} className={cx(field, errs[k] && 'border-rose-400')} value={f[k]} onChange={set(k)} />
      <FieldError msg={errs[k]} />
    </div>
  );

  return (
    <Shell title="Create your account" subtitle="It takes less than a minute.">
      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
        {error && <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800">{error}</p>}
        {input('name', 'Full name', 'text', 'name')}
        {input('email', 'Email', 'email', 'email')}
        {input('password', 'Password', 'password', 'new-password')}
        {input('confirm', 'Confirm password', 'password', 'new-password')}
        <Button type="submit" loading={submitting} className="w-full">Create account</Button>
        <p className="text-center text-sm text-mut">Already have an account? <Link to="/login" className="font-bold text-deep hover:underline">Log in</Link></p>
      </form>
    </Shell>
  );
}
