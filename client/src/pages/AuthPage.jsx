import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Button, Field, Group, Notice, ScoreBar, inputCls } from '../components/ui.jsx';

const roles = [
  ['manufacturer', 'Manufacturer', 'I have machines with spare capacity'],
  ['business', 'Business', 'I need parts made'],
];

export default function AuthPage({ mode }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ name: '', company: '', email: '', phone: '', password: '', role: 'manufacturer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const u = isRegister ? await register(form) : await login(form.email, form.password);
      navigate(`/${u.role}`);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <span className="font-display text-xl font-extrabold tracking-tight">CapacityMatch</span>
        <div>
          <h1 className="font-display text-5xl font-extrabold leading-[1.05] tracking-tight">Idle machines.<br />Open orders.<br />Matched by the rules you can read.</h1>
          <p className="mt-5 max-w-md text-white/70">Post a job with a process, material, quantity and deadline. Get nearby manufacturers that can actually deliver, ranked with the reasons.</p>
        </div>
        <div className="max-w-sm rounded-lg bg-white p-5 text-ink">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="font-medium">Sample match</span>
            <span className="font-display text-3xl font-extrabold text-cobalt">89<span className="text-sm font-semibold text-steel">/100</span></span>
          </div>
          <ScoreBar breakdown={{ capacity: 34, location: 40, time: 15 }} />
        </div>
      </aside>

      <div className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-md space-y-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">{isRegister ? 'Create your account' : 'Log in'}</h2>
            <p className="mt-1 text-sm text-steel">{isRegister ? 'Choose how you will use CapacityMatch.' : 'Welcome back.'}</p>
          </div>

          {isRegister && (
            <>
              <Group label="I am a">
                <div className="grid gap-2 sm:grid-cols-2">
                  {roles.map(([v, t, d]) => (
                    <label key={v} className={`cursor-pointer rounded-md border p-3 ${form.role === v ? 'border-cobalt bg-cobalt/5' : 'border-line bg-white'}`}>
                      <input type="radio" name="role" value={v} checked={form.role === v} onChange={set('role')} className="sr-only" />
                      <span className="block font-semibold">{t}</span>
                      <span className="block text-xs text-steel">{d}</span>
                    </label>
                  ))}
                </div>
              </Group>
              <Field label="Your name"><input required className={inputCls} value={form.name} onChange={set('name')} /></Field>
              <Field label="Company name"><input required className={inputCls} value={form.company} onChange={set('company')} /></Field>
              <Field label="Phone"><input className={inputCls} value={form.phone} onChange={set('phone')} /></Field>
            </>
          )}
          <Field label="Email"><input type="email" required className={inputCls} value={form.email} onChange={set('email')} /></Field>
          <Field label="Password" hint={isRegister ? 'At least 6 characters.' : undefined}>
            <input type="password" required minLength={6} className={inputCls} value={form.password} onChange={set('password')} />
          </Field>

          <Notice kind="error">{error}</Notice>
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</Button>
          <p className="text-center text-sm text-steel">
            {isRegister ? 'Already have an account?' : 'New here?'}{' '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-cobalt hover:underline">{isRegister ? 'Log in' : 'Create an account'}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
