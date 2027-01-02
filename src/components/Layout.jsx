import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BarChart3, CalendarDays, Check, Copy, ChevronDown, ClipboardCheck, Factory, LayoutDashboard, LogOut, Menu, Moon, SlidersHorizontal, Sun, User, UserPen, Users, Wifi, WifiOff, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { longDate } from '../lib/format';
import { Avatar, Btn, cx, Field, Logo, Modal, PhotoField, StatusChip } from './ui';

const groups = [
  { title: 'Monitoring', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/plants', label: 'Plants', icon: Factory },
    { to: '/reports', label: 'Reports', icon: BarChart3 },
    { to: '/alerts', label: 'Alerts', icon: Bell },
  ] },
  { title: 'Administration', admin: true, items: [
    { to: '/registry', label: 'Plants & machines', icon: Factory },
    { to: '/users', label: 'Users', icon: Users },
  ] },
  { title: 'Preferences', items: [{ to: '/settings', label: 'Settings', icon: SlidersHorizontal }] },
];

function Nav({ onNavigate }) {
  const { isAdmin } = useApp();
  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto">
      {groups.filter((g) => !g.admin || isAdmin).map((g) => (
        <div key={g.title} className="mb-2">
          <div className="px-3.5 pb-1.5 pt-4 text-[11px] font-bold uppercase tracking-[.14em] text-mute">{g.title}</div>
          <ul className="space-y-0.5">
            {g.items.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} onClick={onNavigate}
                  className={({ isActive }) => cx('flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
                    isActive ? 'bg-brand font-semibold text-on-brand' : 'text-mute hover:bg-soft hover:text-ink')}>
                  <Icon size={20} aria-hidden /><span className="flex-1">{label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarBody({ onNavigate }) {
  const { session, profile, displayName: name } = useApp();
  return (
    <div className="flex h-full flex-col p-4 xl:p-5">
      <Link to="/" onClick={onNavigate} className="block border-b border-line px-2 pb-5">
        <Logo className="h-12" />
        <div className="mt-2.5 text-[11px] font-bold uppercase tracking-[.14em] text-accent">JAW AI · Factory Live</div>
      </Link>
      <Nav onNavigate={onNavigate} />
      <div className="mt-3 border-t border-line pt-3">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
          <Avatar src={profile.photo} name={name} className="h-10 w-10" />
          <div className="min-w-0 flex-1 leading-tight"><div className="truncate text-sm font-semibold">{name}</div><div className="truncate text-xs text-mute">{session?.role || 'Signed in'}</div></div>
        </div>
      </div>
    </div>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useApp();
  return (
    <>
      <div role="group" aria-label="Theme" className="hidden rounded-full border border-line bg-card p-[3px] md:flex">
        {[['light', Sun, 'Light'], ['dark', Moon, 'Dark']].map(([v, Icon, label]) => (
          <button key={v} type="button" aria-pressed={theme === v} onClick={() => setTheme(v)}
            className={cx('flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold', theme === v ? 'bg-brand text-on-brand' : 'text-mute')}><Icon size={15} aria-hidden />{label}</button>
        ))}
      </div>
      <button type="button" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card md:hidden">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
    </>
  );
}

function ApprovalsDialog({ open, onClose }) {
  const { approvals, approvalError, refreshApprovals, reviewChange } = useApp();
  const [status, setStatus] = useState('pending');
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [messageKind, setMessageKind] = useState('success');
  const [oneTimeKey, setOneTimeKey] = useState(null);
  const [copyState, setCopyState] = useState('idle');
  useEffect(() => {
    if (copyState === 'idle') return undefined;
    const timer = setTimeout(() => setCopyState('idle'), 3000);
    return () => clearTimeout(timer);
  }, [copyState]);
  const copyGatewayKey = async () => {
    if (!oneTimeKey?.key) return;
    try {
      if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(oneTimeKey.key);
      setCopyState('success');
    } catch {
      setCopyState('error');
    }
  };
  useEffect(() => {
    if (open) { setStatus('pending'); setMessage(''); setOneTimeKey(null); setCopyState('idle'); void refreshApprovals(); }
  }, [open, refreshApprovals]);
  const pending = approvals.filter((x) => x.status === 'pending');
  const shown = approvals.filter((x) => status === 'all' || x.status === status);
  const label = { plant: 'New plant', machine: 'New machine', user: 'New user' };
  const submitReview = async (item, decision) => {
    const note = (notes[item.id] || '').trim();
    if (note.length < 3) { setMessageKind('error'); setMessage('Write an audit note (at least 3 characters) before reviewing.'); return; }
    setBusy(item.id); setMessage('');
    try {
      const result = await reviewChange(item.id, decision, note);
      setNotes((old) => ({ ...old, [item.id]: '' }));
      setMessageKind('success');
      setMessage(decision === 'approve' ? 'Request approved and saved to the server.' : 'Request rejected and recorded in the audit log.');
      if (result?.ingest_key) setOneTimeKey({ key: result.ingest_key, plant: result.plant_id, machine: result.machine_id });
    } catch (error) { setMessageKind('error'); setMessage(error.message || 'Review failed. No change was saved.'); }
    finally { setBusy(''); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Approvals">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-mute">Review registrations before they become active.</p>
          <Btn onClick={() => void refreshApprovals()}>Refresh</Btn>
        </div>
        <div className="flex gap-2" role="group" aria-label="Approval status">
          {[['pending', 'Pending (' + pending.length + ')'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([value, text]) => (
            <button key={value} type="button" onClick={() => { setStatus(value); setMessage(''); }}
              aria-pressed={status === value}
              className={cx('rounded-xl border px-3.5 py-2 text-xs font-semibold transition', status === value ? 'border-brand bg-brand text-on-brand shadow-sm' : 'border-line bg-card text-mute hover:border-accent/40 hover:bg-soft')}>{text}</button>
          ))}
        </div>
        {approvalError && <p role="alert" className="rounded-xl bg-bad-bg px-3 py-2 text-sm text-bad">{approvalError}</p>}
        {message && <p role={messageKind === 'error' ? 'alert' : 'status'} className={cx('flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium',messageKind === 'error' ? 'border-bad/20 bg-bad-bg text-bad' : 'border-ok/20 bg-ok-bg text-ok')}>{messageKind === 'success' && <Check size={16} aria-hidden />}{message}</p>}
        {oneTimeKey && (
          <div className="rounded-2xl border border-accent/35 bg-soft/60 p-4 shadow-sm">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink"><Check size={17} className="text-ok" aria-hidden />Machine approved — copy the one-time gateway key now</p>
            <p className="mt-1 text-xs text-mute">{oneTimeKey.plant} / {oneTimeKey.machine}. The key cannot be retrieved later.</p>
            <code className="mt-3 block select-all break-all rounded-xl border border-line bg-card px-3 py-3 font-mono text-xs leading-relaxed text-ink">{oneTimeKey.key}</code>
            <div className="mt-3 flex flex-wrap items-center gap-2.5"><Btn variant="primary" icon={copyState === "success" ? Check : Copy} onClick={copyGatewayKey}>{copyState === "success" ? "Copied!" : "Copy key"}</Btn>
              <span role="status" aria-live="polite" className={cx("text-xs font-medium",copyState === "success" ? "text-ok" : "text-bad")}>{copyState === "success" ? "Copied to clipboard" : copyState === "error" ? "Copy failed. Select and copy the key manually." : ""}</span>
            </div>
          </div>
        )}
        <ul className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
          {shown.map((item) => {
            const d = item.details || {};
            const identifier = item.kind === 'user' ? d.username : item.kind === 'machine' ? d.plant_id + ' / ' + d.name : d.name;
            const fields = item.kind === 'user'
              ? [['Username', d.username], ['Role', d.role], ['Assigned plant', d.plant_id || 'All plants']]
              : item.kind === 'machine'
                ? [['Plant ID', d.plant_id], ['Machine ID', d.id], ['Name', d.name], ['Type', d.type], ['Source', d.source], ['Camera ID', d.camera_id || 'None']]
                : [['Plant ID', d.id], ['Name', d.name], ['Client', d.client], ['District', d.district || 'Not specified']];
            return <li key={item.id} className="rounded-2xl border border-line bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold">{label[item.kind] || item.kind}: {identifier}</div>
                <StatusChip status={item.status === 'pending' ? 'Pending approval' : item.status === 'approved' ? 'Approved' : 'Rejected'} />
              </div>
              <div className="mt-1 text-xs text-mute">Requested by {item.requester} · {new Date(item.requested_at * 1000).toLocaleString('en-IN')}</div>
              <dl className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-line bg-bg/65 p-3 sm:grid-cols-2">
                {fields.map(([title, value]) => <div key={title} className="min-w-0">
                  <dt className="text-[11px] text-mute">{title}</dt><dd className="break-words text-sm font-medium">{value || '—'}</dd>
                </div>)}
              </dl>
              {item.status === 'pending' ? <>
                <label className="mt-3 block text-xs font-semibold" htmlFor={'audit-' + item.id}>Audit note</label>
                <textarea id={'audit-' + item.id} value={notes[item.id] || ''} maxLength={500}
                  onChange={(e) => setNotes((old) => ({ ...old, [item.id]: e.target.value }))}
                  placeholder="Verify request details, ownership and business need"
                  className="mt-1 min-h-20 w-full rounded-xl border border-line bg-card p-3 text-sm focus:border-accent focus:outline-none" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn variant="primary" disabled={!!busy} onClick={() => submitReview(item, 'approve')}>Approve</Btn>
                  <Btn disabled={!!busy} onClick={() => submitReview(item, 'reject')}>Reject</Btn>
                </div>
              </> : <div className="mt-3 text-xs text-mute">Reviewed by {item.reviewed_by} · {item.review_note || 'No note'}</div>}
            </li>;
          })}
          {!shown.length && <li className="py-8 text-center text-sm text-mute">No {status} requests.</li>}
        </ul>
      </div>
    </Modal>
  );
}

function ProfileDialog({ open, onClose }) {
  const { profile, setProfile, session } = useApp();
  const [f, setF] = useState(profile);
  useEffect(() => { if (open) setF(profile); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (e) => { e.preventDefault(); setProfile({ name: f.name.trim(), photo: f.photo }); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title="Edit profile">
      <form onSubmit={save} className="space-y-4">
        <PhotoField label="Profile photo" round value={f.photo} onChange={(photo) => setF({ ...f, photo })} />
        <Field label="Display name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={session?.name} hint="Shown on this browser only. Your sign-in name does not change." />
        <div className="flex justify-end gap-2.5 pt-1"><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" type="submit">Save</Btn></div>
      </form>
    </Modal>
  );
}

function TopBar({ onMenu }) {
  const { now, link, isLive, alerts, session, profile, displayName, logout, isAdmin, approvals } = useApp();
  const active = alerts.filter((a) => a.active).length;
  const pendingCount = approvals.filter((x) => x.status === 'pending').length;
  const connected = link.connected;
  const [menu, setMenu] = useState(false);
  const [dlg, setDlg] = useState(null); // 'approvals' | 'profile'
  const box = useRef(null);
  useEffect(() => {
    if (!menu) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setMenu(false); };
    const esc = (e) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [menu]);
  return (
    <>
    <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-page-xl items-center gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenu} aria-label="Open menu" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-card lg:hidden"><Menu size={20} /></button>
        <Link to="/" className="flex items-center gap-2 lg:hidden"><Logo className="h-9" /></Link>
        <div className="flex-1" />
        <span className="hidden items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold xl:flex"><CalendarDays size={16} aria-hidden />{longDate(now)}</span>
        <ThemeToggle />
        <span className={cx('flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold sm:px-4', !isLive ? 'bg-warn-bg text-warn' : connected ? 'bg-ok-bg text-ok' : 'bg-bad-bg text-bad')}
          title={connected ? 'Server connected' : link.error || 'Reconnecting'}>
          {connected ? <Wifi size={16} aria-hidden /> : <WifiOff size={16} aria-hidden />}
          <span className="hidden sm:inline">{connected ? 'Server connected' : 'Reconnecting'}</span>
        </span>
        <Link to="/alerts" aria-label={`Alerts, ${active} active`} className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card">
          <Bell size={18} aria-hidden />{active > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-bad ring-2 ring-card" />}
        </Link>
        {isAdmin && (
          <button type="button" onClick={() => setDlg('approvals')} aria-label={`Approvals, ${pendingCount} waiting`} title="Approvals" className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card">
            <ClipboardCheck size={18} aria-hidden />
            {pendingCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-on-brand ring-2 ring-bg">{pendingCount}</span>}
          </button>)}
        <div ref={box} className="relative">
          <button type="button" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full py-1 pl-2 font-semibold sm:pl-3">
            <span className="hidden max-w-[10rem] truncate sm:inline">{displayName}</span>
            <Avatar src={profile.photo} name={displayName} className="h-10 w-10" icon={profile.photo ? undefined : User} />
            <ChevronDown size={16} aria-hidden className="hidden text-mute sm:block" />
          </button>
          {menu && (
            <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-card p-1.5 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-line px-3 pb-3 pt-2">
                <Avatar src={profile.photo} name={displayName} className="h-11 w-11" />
                <div className="min-w-0 leading-tight"><div className="truncate text-sm font-semibold">{displayName}</div><div className="truncate text-xs text-mute">{session?.role || 'Signed in'}</div></div>
              </div>
              <button role="menuitem" type="button" onClick={() => { setMenu(false); setDlg('profile'); }} className="mt-1 flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-soft"><UserPen size={18} aria-hidden />Edit profile</button>
              <button role="menuitem" type="button" onClick={() => { setMenu(false); logout(); }} className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-bad hover:bg-bad-bg"><LogOut size={18} aria-hidden />Sign out</button>
            </div>)}
        </div>
      </div>
    </header>
    <ApprovalsDialog open={dlg === 'approvals'} onClose={() => setDlg(null)} />
    <ProfileDialog open={dlg === 'profile'} onClose={() => setDlg(null)} />
    </>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { session } = useApp();
  const navigate = useNavigate();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { if (!session) navigate('/login', { replace: true }); }, [session, navigate]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  if (!session) return null;
  return (
    <div className="flex min-h-screen">
      {/* Desktop: fixed column. Below 1024px it becomes a slide-in drawer. */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-side lg:block 3xl:w-72">
        <SidebarBody />
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}
      <aside aria-label="Menu" className={cx('no-print fixed inset-y-0 left-0 z-50 w-[18rem] max-w-[85vw] border-r border-line bg-side pb-[env(safe-area-inset-bottom)] transition-transform duration-200 lg:hidden', open ? 'translate-x-0' : '-translate-x-full')}>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 rounded-lg p-2 text-mute hover:bg-soft"><X size={20} /></button>
        <SidebarBody onNavigate={() => setOpen(false)} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenu={() => setOpen(true)} />
        <main className="print-full mx-auto w-full max-w-page flex-1 px-4 pb-10 pt-5 sm:px-6 sm:pt-6 lg:px-8 3xl:max-w-page-xl">
          <div className="flex flex-col gap-4 sm:gap-5 xl:gap-6"><Outlet /></div>
        </main>
      </div>
    </div>
  );
}
