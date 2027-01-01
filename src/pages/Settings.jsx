import { useEffect, useState } from 'react';
import { FileText, History, Moon, Send, Sun } from 'lucide-react';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { API_URL } from '../lib/live';
import { Btn, Card, Empty, Field, PageHead, Row, SectionTitle, Select, StatusChip, cx } from '../components/ui';

const FIELDS = [
  ['hz_target', 'Feeder frequency target', 'Hz'], ['hz_min', 'Frequency minimum', 'Hz'], ['hz_max', 'Frequency maximum', 'Hz'],
  ['amps_limit', 'Motor current limit', 'A'], ['target_tonnes', 'Daily production target', 't'],
];

export default function Settings() {
  useTitle('Settings');
  const { session, theme, setTheme, settings, saveSettings, isAdmin, isLive, logout, users, activity, exportsList, requestExport, decideExport } = useApp();
  const [operator, setOperator] = useState('');
  const operators = users.filter((u) => u.active && !u.you).map((u) => u.name);
  const [f, setF] = useState(settings);
  const [msg, setMsg] = useState(null);
  useEffect(() => setF(settings), [settings]);

  const submit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(FIELDS.map(([k]) => [k, Number(f[k])]));
    if (Object.values(v).some((n) => !Number.isFinite(n) || n <= 0)) return setMsg({ ok: false, text: 'Enter a number above zero in every box.' });
    if (v.hz_min >= v.hz_max) return setMsg({ ok: false, text: 'Frequency minimum must be lower than the maximum.' });
    if (v.hz_target < v.hz_min || v.hz_target > v.hz_max) return setMsg({ ok: false, text: 'The target must be between the minimum and the maximum.' });
    try { await saveSettings(v); setMsg({ ok: true, text: 'Saved.' }); } catch (ex) { setMsg({ ok: false, text: ex.message }); }
  };

  return (
    <>
      <PageHead eyebrow="Preferences" title="Settings" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:gap-5">
        <Card>
          <SectionTitle title="Appearance" sub="Light is yellow and white, dark is black and yellow." />
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[['light', Sun, 'Light'], ['dark', Moon, 'Dark']].map(([v, Icon, label]) => (
              <button key={v} type="button" aria-pressed={theme === v} onClick={() => setTheme(v)}
                className={cx('flex min-h-[64px] items-center justify-center gap-2.5 rounded-2xl border-2 font-semibold transition', theme === v ? 'border-accent bg-soft' : 'border-line')}><Icon size={20} aria-hidden />{label}</button>))}
          </div>
          <div className="mt-5"><Row label="Signed in as">{session?.name}</Row><Row label="Role">{session?.role || (isLive ? 'Employee' : 'Administrator')}</Row></div>
          <Btn className="mt-4" onClick={logout}>Sign out</Btn>
        </Card>

        <Card>
          <SectionTitle title="Limits and targets" sub={isAdmin ? 'Used for alerts and the production progress bars.' : 'Only an administrator can change these.'} />
          <form onSubmit={submit} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FIELDS.map(([k, label, unit]) => (
              <Field key={k} label={`${label} (${unit})`} type="number" inputMode="decimal" min="0" step="any" value={f[k] ?? ''} disabled={!isAdmin} onChange={(e) => setF({ ...f, [k]: e.target.value })} />))}
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <Btn variant="primary" type="submit" disabled={!isAdmin}>Save limits</Btn>
              {msg && <span role="status" className={cx('text-sm font-medium', msg.ok ? 'text-ok' : 'text-bad')}>{msg.text}</span>}
            </div>
          </form>
        </Card>

        {isAdmin && (
          <Card className="xl:col-span-2">
            <SectionTitle title="Data export requests" sub="30-day production, runtime and downtime report. An operator must approve before the PDF is shared." />
            {isLive ? <div className="mt-4"><Empty icon={FileText} title="Not available on this server yet" text="Export requests need a server update. Use Reports, Download PDF meanwhile." /></div> : (
              <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
                <div className="space-y-3">
                  <label className="block text-sm font-medium">Registered operator
                    <Select className="mt-1.5" value={operator} onChange={(e) => setOperator(e.target.value)} aria-label="Registered operator" options={[{ value: '', label: 'Choose operator' }, ...operators.map((o) => ({ value: o, label: o }))]} />
                  </label>
                  <Btn variant="primary" icon={Send} className="w-full" disabled={!operator} onClick={() => { requestExport(operator); setOperator(''); }}>Request 30-day PDF</Btn>
                </div>
                <ul className="divide-y divide-line">
                  {exportsList.map((x) => (
                    <li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                      <div className="min-w-[10rem] flex-1"><div className="font-semibold">To: {x.operator}</div><div className="text-sm text-mute">{x.from} to {x.to} · PDF</div></div>
                      <StatusChip status={x.status} />
                      {x.status === 'Pending approval' && <div className="flex gap-2"><Btn onClick={() => decideExport(x.id, 'Approved')}>Approve</Btn><Btn onClick={() => decideExport(x.id, 'Rejected')}>Reject</Btn></div>}
                    </li>))}
                  {!exportsList.length && <li className="py-8 text-center text-sm text-mute">No requests yet.</li>}
                </ul>
              </div>)}
          </Card>)}

        {isAdmin && (
          <Card className="xl:col-span-2">
            <SectionTitle title="Admin activity" sub="Latest changes made on this website." />
            {isLive ? <div className="mt-4"><Empty icon={History} title="Not available on this server yet" text="The server does not keep an admin history yet." /></div> : (
              <ul className="mt-3 divide-y divide-line">
                {activity.slice(0, 10).map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                    <span className="min-w-[10rem] flex-1 font-medium">{a.text}</span>
                    <span className="text-mute">{a.by} · {new Date(a.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                  </li>))}
                {!activity.length && <li className="py-8 text-center text-sm text-mute">No changes yet.</li>}
              </ul>)}
          </Card>)}

        <Card className="xl:col-span-2">
          <SectionTitle title="About this website" />
          <div className="mt-2 grid grid-cols-1 gap-x-12 md:grid-cols-2">
            <Row label="Data source">{isLive ? 'Live server' : 'Demo (sample data)'}</Row>
            <Row label="Server">{isLive ? API_URL : 'Not set'}</Row>
            <Row label="Machine control">Monitoring only</Row>
            <Row label="Version">1.0.0</Row>
          </div>
          {!isLive && <p className="mt-3 text-sm text-mute">To show real data, set <code className="rounded bg-bg px-1.5 py-0.5">VITE_API_URL</code> to your backend address and rebuild. See the README.</p>}
        </Card>
      </div>
    </>
  );
}
