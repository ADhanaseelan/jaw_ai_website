import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BarChart3, CalendarDays, ChevronDown, ClipboardCheck, Factory, LayoutDashboard, LogOut, Menu, Moon, SlidersHorizontal, Sun, User, UserPen, Users, Wifi, WifiOff, X } from 'lucide-react';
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
  const { exportsList, decideExport, isLive } = useApp();
  const pending = exportsList.filter((x) => x.status === 'Pending approval');
  return (
    <Modal open={open} onClose={onClose} title="Approvals">
      {isLive && !pending.length && <p className="mb-3 rounded-xl bg-warn-bg px-3.5 py-2.5 text-sm text-warn">Approval requests are not connected to the server yet. They will appear here once the server supports them.</p>}
      <ul className="space-y-3">
        {pending.map((x) => (
          <li key={x.id} className="rounded-2xl border border-line bg-bg/60 p-3.5">
            <div className="flex items-center justify-between gap-3"><span className="font-semibold">{x.operator}</span><StatusChip status={x.status} /></div>
            <div className="mt-1 text-sm text-mute">30-day PDF · {x.from} to {x.to}</div>
            <div className="mt-3 flex gap-2"><Btn variant="primary" onClick={() => decideExport(x.id, 'Approved')}>Approve</Btn><Btn onClick={() => decideExport(x.id, 'Rejected')}>Reject</Btn></div>
          </li>))}
        {!pending.length && !isLive && <li className="py-6 text-center text-sm text-mute">Nothing is waiting for approval.</li>}
      </ul>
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
  const { now, link, isLive, alerts, session, profile, displayName, logout, isAdmin, exportsList } = useApp();
  const active = alerts.filter((a) => a.active).length;
  const pendingCount = exportsList.filter((x) => x.status === 'Pending approval').length;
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
