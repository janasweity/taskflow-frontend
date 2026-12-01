import { useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { DEMO_CREDENTIALS, USE_MOCK_API } from '../api';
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
        {/* decorative stacked cards */}
        <svg className="pointer-events-none absolute -right-10 top-16 w-80 opacity-90" viewBox="0 0 320 300" aria-hidden="true">
          <rect x="40" y="20" width="240" height="90" rx="28" fill="#c8efe2" transform="rotate(-6 160 65)" />
          <rect x="60" y="120" width="220" height="80" rx="26" fill="#a8d4c7" transform="rotate(4 170 160)" />
          <rect x="30" y="205" width="230" height="74" rx="24" fill="#4e9c8b" />
          <circle cx="78" cy="62" r="14" fill="#2a6a5d" transform="rotate(-6 160 65)" />
          <path d="M71 62l5 5 10-10" stroke="#c8efe2" strokeWidth="4" fill="none" strokeLinecap="round" transform="rotate(-6 160 65)" />
          <rect x="104" y="52" width="120" height="10" rx="5" fill="#2a6a5d" opacity=".35" transform="rotate(-6 160 65)" />
          <rect x="100" y="150" width="110" height="10" rx="5" fill="#1d4c43" opacity=".35" transform="rotate(4 170 160)" />
          <rect x="62" y="236" width="140" height="10" rx="5" fill="#c8efe2" opacity=".6" />
        </svg>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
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
