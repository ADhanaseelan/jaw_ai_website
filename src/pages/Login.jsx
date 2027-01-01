import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useApp } from '../lib/store';
import { Logo, cx } from '../components/ui';
import { useTitle } from '../lib/hooks';

const inputCls = 'min-h-[48px] w-full rounded-xl border border-transparent bg-soft px-4 text-base text-ink placeholder:text-mute/70 focus:border-accent focus:bg-card focus:outline-none dark:bg-track';

function Scene() {
  return (
    <svg viewBox="0 0 400 420" className="h-auto w-full max-w-[34rem]" role="img" aria-label="Crusher with live production and status cards">
      <ellipse cx="200" cy="372" rx="170" ry="16" className="fill-ink/10" />
      {/* legs + body */}
      <rect x="138" y="318" width="26" height="54" rx="6" fill="#2A2412" />
      <rect x="236" y="318" width="26" height="54" rx="6" fill="#2A2412" />
      <rect x="124" y="224" width="152" height="104" rx="14" fill="#3A3118" />
      <rect x="138" y="240" width="124" height="14" rx="7" fill="#FFDB5C" />
      <rect x="138" y="264" width="80" height="8" rx="4" fill="#FFDB5C" opacity=".45" />
      {/* hopper */}
      <polygon points="100,140 300,140 262,228 138,228" fill="#FFDB5C" />
      <polygon points="100,140 300,140 292,158 108,158" fill="#F5B912" />
      <polygon points="150,118 176,104 200,122 182,142 154,140" fill="#B9A06A" />
      <polygon points="196,110 226,98 250,118 236,142 204,140" fill="#8C7A52" />
      <polygon points="170,150 196,138 222,150 212,170 180,170" fill="#A58F5E" />
      {/* flywheel */}
      <circle cx="292" cy="284" r="46" fill="#F5B912" />
      <circle cx="292" cy="284" r="32" fill="#2A2412" />
      <circle cx="292" cy="284" r="10" fill="#FFDB5C" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <rect key={a} x="290" y="256" width="4" height="20" rx="2" fill="#FFDB5C" opacity=".7" transform={`rotate(${a} 292 284)`} />
      ))}
      {/* chute + rocks */}
      <polygon points="132,322 84,372 156,372" fill="#2A2412" opacity=".85" />
      <circle cx="74" cy="362" r="11" fill="#8C7A52" /><circle cx="96" cy="366" r="9" fill="#B9A06A" /><circle cx="58" cy="368" r="7" fill="#A58F5E" />
      {/* status card */}
      <g>
        <rect x="14" y="30" width="176" height="78" rx="18" className="fill-card stroke-line" strokeWidth="1.5" />
        <circle cx="38" cy="54" r="6" fill="#17803D" />
        <text x="52" y="58" className="fill-ink" fontSize="13" fontWeight="600">Crusher 01 · Running</text>
        <text x="30" y="92" className="fill-ink" fontSize="24" fontWeight="700">1,635 <tspan fontSize="13" fontWeight="500" className="fill-mute">t today</tspan></text>
      </g>
      {/* chart card */}
      <g>
        <rect x="212" y="50" width="174" height="84" rx="18" className="fill-card stroke-line" strokeWidth="1.5" />
        <text x="228" y="74" className="fill-mute" fontSize="11" fontWeight="600" letterSpacing="1.2">PRODUCTION</text>
        {[18, 34, 28, 46, 40, 56].map((h, i) => <rect key={i} x={230 + i * 24} y={122 - h} width="14" height={h} rx="5" fill={i === 5 ? '#FFDB5C' : '#F0E3A8'} />)}
      </g>
    </svg>
  );
}

export default function Login() {
  useTitle('Sign in');
  const { session, login, isLive } = useApp();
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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#FFF6D6] via-[#FFDB5C] to-[#F5A623] p-3 sm:p-6 dark:from-[#0A0A0A] dark:via-[#1B1606] dark:to-[#5A4300]">
      <div className="grid w-full max-w-[68rem] overflow-hidden rounded-[1.75rem] bg-card shadow-[0_30px_80px_-20px_rgba(60,40,0,.45)] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:rounded-[2.25rem] 3xl:max-w-[80rem]">
        <main className="flex items-center px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
          <form onSubmit={submit} className="mx-auto w-full max-w-sm" noValidate>
            <Logo className="h-12 sm:h-14" />
            <p className="mt-8 text-sm font-medium text-mute">Welcome back</p>
            <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">Log In</h1>
            {!isLive && <p className="mt-4 rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn">Demo mode: sample data, any username and password works.</p>}
            <div className="mt-7 space-y-5">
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
              className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-wider text-on-brand shadow-[0_8px_20px_-8px_rgba(245,185,18,.9)] transition hover:brightness-95 disabled:opacity-60 sm:w-auto sm:min-w-[11rem]">
              {busy ? 'Signing in...' : 'Login'}<ArrowRight size={18} aria-hidden />
            </button>
            <p className="mt-8 flex items-start gap-2 text-xs text-mute"><ShieldCheck size={16} className="mt-px shrink-0" aria-hidden />Monitoring only. This website never sends commands to a machine. Forgot your password? Ask your admin.</p>
          </form>
        </main>
        <aside className="relative hidden flex-col items-center justify-center bg-soft p-8 md:flex lg:p-12 dark:bg-[#211A05]" aria-hidden>
          <Scene />
          <h2 className="mt-4 text-center font-display text-2xl font-semibold lg:text-3xl">Every crusher, live.</h2>
          <p className="mt-2 max-w-xs text-center text-sm text-mute">Production, runtime, alerts and camera for all your plants in one place.</p>
        </aside>
      </div>
    </div>
  );
}
