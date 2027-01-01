import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useApp } from '../lib/store';
import { Logo, cx } from '../components/ui';
import { useTitle } from '../lib/hooks';

const inputCls = 'min-h-[48px] w-full rounded-xl border border-transparent bg-soft px-4 text-base text-ink placeholder:text-mute/70 focus:border-accent focus:bg-card focus:outline-none dark:bg-track';

const BARS = [38, 62, 50, 78, 66, 92];
function Scene() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img src="./login-plant.jpg" alt="" className="anim-kenburns h-full w-full object-cover" draggable="false" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1B1606]/85 via-[#1B1606]/15 to-[#FFDB5C]/25" />
      <div className="anim-float absolute left-5 top-6 rounded-2xl border border-white/40 bg-white/90 px-4 py-3 shadow-xl backdrop-blur lg:left-8 lg:top-8 dark:bg-[#151515]/90 dark:border-white/10">
        <div className="flex items-center gap-2 text-sm font-semibold"><span className="anim-pulse h-2.5 w-2.5 rounded-full bg-ok" />Crusher 01 · Running</div>
        <div className="mt-1 font-display text-2xl font-bold tabular">1,635 <span className="font-sans text-xs font-medium text-mute">t today</span></div>
      </div>
      <div className="anim-float-slow absolute right-5 top-28 w-40 rounded-2xl border border-white/40 bg-white/90 p-3 shadow-xl backdrop-blur lg:right-8 lg:top-32 dark:bg-[#151515]/90 dark:border-white/10">
        <div className="text-[10px] font-bold uppercase tracking-[.14em] text-mute">Production</div>
        <div className="mt-2 flex h-14 items-end gap-1.5">
          {BARS.map((h, i) => <span key={i} className="anim-bar flex-1 rounded-md" style={{ height: `${h}%`, animationDelay: `${0.6 + i * 0.1}s`, background: i === BARS.length - 1 ? '#FFDB5C' : '#F0E3A8' }} />)}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 p-6 text-white lg:p-10">
        <h2 className="anim-up font-display text-2xl font-semibold lg:text-3xl" style={{ animationDelay: '.5s' }}>Every crusher, live.</h2>
        <p className="anim-up mt-2 max-w-sm text-sm text-white/85" style={{ animationDelay: '.65s' }}>Production, runtime, alerts and camera for all your plants in one place.</p>
      </div>
    </div>
  );
}

export default function Login() {
  useTitle('Sign in');
  const { session, login } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState({ u: '', p: '', remember: true });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (session) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try { await login(f.u, f.p, f.remember); navigate('/', { replace: true }); }
    catch (ex) { setErr(ex.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center anim-drift bg-gradient-to-br from-[#FFF6D6] via-[#FFDB5C] to-[#F5A623] p-3 sm:p-6 dark:from-[#0A0A0A] dark:via-[#1B1606] dark:to-[#5A4300]">
      <div className="anim-rise grid w-full max-w-[68rem] overflow-hidden rounded-[1.75rem] bg-card shadow-[0_30px_80px_-20px_rgba(60,40,0,.45)] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:rounded-[2.25rem] 3xl:max-w-[80rem]">
        <main className="flex items-center px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
          <form onSubmit={submit} className="mx-auto w-full max-w-sm" noValidate>
            <div className="anim-up"><Logo className="h-12 sm:h-14" /></div>
            <p className="anim-up mt-8 text-sm font-medium text-mute" style={{ animationDelay: '.1s' }}>Welcome back</p>
            <h1 className="anim-up mt-1 font-display text-4xl font-bold sm:text-5xl" style={{ animationDelay: '.18s' }}>Log In</h1>
            <div className="anim-up mt-7 space-y-5" style={{ animationDelay: '.3s' }}>
              <label className="block text-sm font-medium">Username
                <input className={cx(inputCls, 'mt-2')} value={f.u} onChange={(e) => setF({ ...f, u: e.target.value })} autoComplete="username" autoFocus placeholder="Enter your username" />
              </label>
              <label className="block text-sm font-medium">Password
                <span className="relative mt-2 block">
                  <input className={cx(inputCls, 'pr-12')} type={show ? 'text' : 'password'} value={f.p} onChange={(e) => setF({ ...f, p: e.target.value })} autoComplete="current-password" placeholder="Enter your password" />
                  <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-mute hover:text-ink">
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
              <label className="flex min-h-[44px] items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-[#FFDB5C]" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} />Keep me signed in</label>
            </div>
            {err && <p role="alert" className="mt-3 rounded-xl bg-bad-bg px-4 py-3 text-sm text-bad">{err}</p>}
            <button type="submit" disabled={busy}
              style={{ animationDelay: '.45s' }} className="anim-up btn-shine group mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-wider text-on-brand shadow-[0_8px_20px_-8px_rgba(245,185,18,.9)] transition hover:brightness-95 disabled:opacity-60 sm:w-auto sm:min-w-[11rem]">
              {busy ? 'Signing in...' : 'Login'}<ArrowRight size={18} aria-hidden className="transition group-hover:translate-x-1" />
            </button>
            <p className="anim-up mt-8 flex items-start gap-2 text-xs text-mute" style={{ animationDelay: '.6s' }}><ShieldCheck size={16} className="mt-px shrink-0" aria-hidden />Monitoring only. This website never sends commands to a machine. Forgot your password? Ask your admin.</p>
          </form>
        </main>
        <aside className="relative hidden min-h-[32rem] bg-[#1B1606] md:block" aria-hidden><Scene /></aside>
      </div>
    </div>
  );
}
