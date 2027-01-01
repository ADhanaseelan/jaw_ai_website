import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../lib/store';
import { Btn, Field, Logo } from '../components/ui';
import { useTitle } from '../lib/hooks';

export default function Login() {
  useTitle('Sign in');
  const { session, login, isLive } = useApp();
  const navigate = useNavigate();
  const [f, setF] = useState({ u: '', p: '', remember: true });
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
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-brand p-10 text-on-brand lg:flex lg:flex-col lg:justify-between xl:p-14" aria-hidden>
        <div className="flex items-center gap-3"><Logo className="h-12 w-12 [&_rect]:fill-[#17140A] [&_g]:fill-[#FFDB5C]" /><span className="font-display text-2xl font-bold">JAW AI</span></div>
        <div className="relative z-10 max-w-xl">
          <div className="text-xs font-bold uppercase tracking-[.16em]">Factory live</div>
          <h2 className="mt-3 font-display text-5xl font-bold leading-tight 3xl:text-6xl">See every crusher, every plant, in real time.</h2>
          <p className="mt-4 text-lg opacity-80">Production, runtime, alerts and camera in one workspace, on any screen.</p>
        </div>
        <svg viewBox="0 0 360 240" className="pointer-events-none absolute -bottom-6 -right-6 w-[60%] max-w-xl opacity-80">
          <polygon points="360,240 360,70 292,48 236,104 250,170 300,240" fill="#FFCE3F" /><polygon points="236,104 292,48 250,20 190,60" fill="#FFE895" />
          <polygon points="250,170 236,104 190,60 150,128 196,190" fill="#FFE07A" /><polygon points="196,190 150,128 96,170 120,240 220,240" fill="#FFCE3F" />
        </svg>
        <div className="relative z-10 text-sm font-medium opacity-80">Nithil Innovations</div>
      </aside>
      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <form onSubmit={submit} className="w-full max-w-md" noValidate>
          <div className="mb-8 flex items-center gap-3 lg:hidden"><Logo className="h-11 w-11" /><span className="font-display text-2xl font-bold">JAW AI</span></div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">Sign in</h1>
          <p className="mt-2 text-sm text-mute">Monitor your plants and machines.</p>
          {!isLive && <p className="mt-4 rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn">Demo mode: sample data, any username and password works.</p>}
          <div className="mt-6 space-y-4">
            <Field label="Username" value={f.u} onChange={(e) => setF({ ...f, u: e.target.value })} autoComplete="username" autoFocus />
            <Field label="Password" type="password" value={f.p} onChange={(e) => setF({ ...f, p: e.target.value })} autoComplete="current-password" />
            <label className="flex min-h-[44px] items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-[#FFDB5C]" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} />Keep me signed in</label>
          </div>
          {err && <p role="alert" className="mt-4 rounded-xl bg-bad-bg px-4 py-3 text-sm text-bad">{err}</p>}
          <Btn variant="primary" type="submit" disabled={busy} className="mt-6 w-full !min-h-[48px] text-base">{busy ? 'Signing in...' : 'Sign in'}</Btn>
          <p className="mt-6 flex items-center gap-2 text-xs text-mute"><ShieldCheck size={16} aria-hidden />Monitoring only. This website never sends commands to a machine.</p>
        </form>
      </main>
    </div>
  );
}
