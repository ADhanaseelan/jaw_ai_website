import { useState } from 'react';
import { ClipboardCheck, FileText, Moon, RefreshCw, Send, Sun, Users as UsersIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { Btn, Card, Empty, PageHead, SectionTitle, Select, StatusChip, cx } from '../components/ui';

export default function Settings() {
  useTitle('Settings');
  const { theme, setTheme, isAdmin, isLive, users, activity, exportsList, requestExport, decideExport, toggleUser } = useApp();
  const [showReq, setShowReq] = useState(false);
  const [showHist, setShowHist] = useState(false);
  const [tick, setTick] = useState(0);
  const [operator, setOperator] = useState('');
  const operators = users.filter((u) => u.active && !u.you).map((u) => u.name);
  const NA = (icon, text) => <div className="mt-4"><Empty icon={icon} title="Not available on this server yet" text={text} /></div>;
  const itemCls = 'rounded-2xl border border-line bg-bg/60 p-3.5';
  const pending = exportsList.filter((x) => x.status === 'Pending approval');
  return (
    <>
      <PageHead eyebrow="Preferences" title="Settings" />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2 xl:gap-5">
        <div className="flex min-w-0 flex-col gap-4 xl:gap-5">
          <Card>
            <SectionTitle title="Appearance" right={<Sun size={22} className="text-mute" aria-hidden />} />
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[['light', Sun, 'Light mode'], ['dark', Moon, 'Dark mode']].map(([v, Icon, label]) => (
                <button key={v} type="button" aria-pressed={theme === v} onClick={() => setTheme(v)}
                  className={cx('flex min-h-[60px] items-center justify-center gap-2 rounded-2xl border-2 text-sm font-semibold transition sm:text-base', theme === v ? 'border-brand bg-soft' : 'border-line')}><Icon size={20} aria-hidden />{label}</button>))}
            </div>
          </Card>

          {isAdmin && (
            <Card>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3"><FileText size={22} className="shrink-0 text-mute" aria-hidden /><h2 className="font-display text-lg font-semibold leading-tight sm:text-xl">Data export requests</h2></div>
                <Btn icon={RefreshCw} onClick={() => setTick(tick + 1)}>Refresh</Btn>
              </div>
              {isLive ? NA(FileText, 'Export requests need a server update. Use Reports, Download PDF meanwhile.') : (
                <>
                  <p className="mt-3 text-sm text-mute">30-day production, runtime and downtime report. A registered operator must approve before its PDF is shared.</p>
                  <label className="mt-4 block text-sm font-medium">Registered operator
                    <Select className="mt-1.5" value={operator} onChange={(e) => setOperator(e.target.value)} aria-label="Registered operator" options={[{ value: '', label: 'Choose operator' }, ...operators.map((o) => ({ value: o, label: o }))]} />
                  </label>
                  <Btn variant="primary" icon={Send} className="mt-3 w-full disabled:opacity-50" disabled={!operator} onClick={() => { requestExport(operator); setOperator(''); }}>Request 30-day PDF</Btn>
                  <ul className="mt-4 space-y-3">
                    {exportsList.map((x) => (
                      <li key={x.id} className={itemCls}>
                        <div className="flex items-center justify-between gap-3"><span className="font-semibold">To: {x.operator}</span><StatusChip status={x.status} /></div>
                        <div className="mt-2 text-sm text-mute">{x.from} to {x.to} · PDF · Local Jaw AI data</div>
                      </li>))}
                    {!exportsList.length && <li className="py-4 text-center text-sm text-mute">No requests yet.</li>}
                  </ul>
                </>)}
            </Card>)}
        </div>

        <div className="flex min-w-0 flex-col gap-4 xl:gap-5">
          {isAdmin && (
            <Card>
              <SectionTitle title="Employee & admin accounts" right={<UsersIcon size={22} className="text-mute" aria-hidden />} />
              {isLive ? NA(UsersIcon, "Accounts are set in the server's .env file for now.") : (
                <>
                  <div className="mt-3 flex items-center justify-between border-b border-line pb-3">
                    <span className="font-semibold">Users</span>
                    <Link to="/users" className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-accent">Manage users</Link>
                  </div>
                  <ul className="divide-y divide-line">
                    {users.map((u) => (
                      <li key={u.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft text-accent"><UsersIcon size={22} aria-hidden /></span>
                        <div className="min-w-[8rem] flex-1"><div className="font-semibold">{u.name}</div><div className="text-sm text-mute">{u.role} · {u.plant}</div>{u.you && <div className="mt-1 text-sm text-mute">You</div>}</div>
                        <StatusChip status={u.active ? 'Active' : 'Disabled'} />
                        {!u.you && <Btn onClick={() => toggleUser(u.id)}>{u.active ? 'Disable' : 'Enable'}</Btn>}
                      </li>))}
                  </ul>
                </>)}
            </Card>)}

          {isAdmin && (
            <Card>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold sm:text-xl">Approvals{pending.length > 0 && <span className="ml-2 align-middle"><StatusChip status={`${pending.length} pending`} className="!bg-warn-bg !text-warn" /></span>}</h2>
                <Btn icon={ClipboardCheck} onClick={() => setShowReq(!showReq)} aria-expanded={showReq}>{showReq ? 'Hide' : 'View requests'}</Btn>
              </div>
              {showReq && (isLive ? NA(ClipboardCheck, 'Approvals need a server update.') : (
                <ul className="mt-4 space-y-3">
                  {pending.map((x) => (
                    <li key={x.id} className={itemCls}>
                      <div className="font-semibold">{x.operator}</div><div className="text-sm text-mute">30-day PDF · {x.from} to {x.to}</div>
                      <div className="mt-3 flex gap-2"><Btn variant="primary" onClick={() => decideExport(x.id, 'Approved')}>Approve</Btn><Btn onClick={() => decideExport(x.id, 'Rejected')}>Reject</Btn></div>
                    </li>))}
                  {!pending.length && <li className="py-4 text-center text-sm text-mute">Nothing waiting for approval.</li>}
                </ul>))}
            </Card>)}

          {isAdmin && (
            <Card>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold sm:text-xl">Admin activity</h2>
                <Btn icon={ClipboardCheck} onClick={() => setShowHist(!showHist)} aria-expanded={showHist}>{showHist ? 'Hide' : 'View history'}</Btn>
              </div>
              {showHist && (isLive ? NA(ClipboardCheck, 'The server does not keep an admin history yet.') : (
                <ul className="mt-3 divide-y divide-line">
                  {activity.slice(0, 15).map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                      <span className="min-w-[10rem] flex-1 font-medium">{a.text}</span>
                      <span className="text-mute">{a.by} · {new Date(a.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                    </li>))}
                  {!activity.length && <li className="py-4 text-center text-sm text-mute">No changes yet.</li>}
                </ul>))}
            </Card>)}
        </div>

      </div>
    </>
  );
}
