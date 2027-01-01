import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BarChart3, CalendarDays, Factory, LayoutDashboard, LogOut, Menu, Moon, SlidersHorizontal, Sun, User, Users, Wifi, WifiOff, X } from 'lucide-react';
import { useApp } from '../lib/store';
import { longDate } from '../lib/format';
import { cx, Logo } from './ui';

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
  const { session, logout } = useApp();
  const name = session?.name || 'User';
  return (
    <div className="flex h-full flex-col p-4 xl:p-5">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-3 border-b border-line px-2 pb-5">
        <Logo className="h-11 w-11" />
        <div><div className="font-display text-2xl font-bold leading-none">JAW AI</div><div className="mt-1 text-xs text-mute">Factory Live</div></div>
      </Link>
      <Nav onNavigate={onNavigate} />
      <div className="mt-3 border-t border-line pt-3">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-on-brand">{name[0]?.toUpperCase()}</span>
          <div className="min-w-0 flex-1 leading-tight"><div className="truncate text-sm font-semibold">{name}</div><div className="truncate text-xs text-mute">{session?.role || 'Signed in'}</div></div>
        </div>
        <button type="button" onClick={logout} className="mt-1 flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm text-mute hover:bg-soft hover:text-ink"><LogOut size={20} aria-hidden />Sign out</button>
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

function TopBar({ onMenu }) {
  const { now, link, isLive, alerts, session } = useApp();
  const active = alerts.filter((a) => a.active).length;
  const connected = link.connected;
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-page-xl items-center gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenu} aria-label="Open menu" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-card lg:hidden"><Menu size={20} /></button>
        <Link to="/" className="flex items-center gap-2 lg:hidden"><Logo className="h-8 w-8" /><span className="hidden font-display text-lg font-bold xs:inline">JAW AI</span></Link>
        <div className="flex-1" />
        <span className="hidden items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm font-semibold xl:flex"><CalendarDays size={16} aria-hidden />{longDate(now)}</span>
        <ThemeToggle />
        <span className={cx('flex h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold sm:px-4', !isLive ? 'bg-warn-bg text-warn' : connected ? 'bg-ok-bg text-ok' : 'bg-bad-bg text-bad')}
          title={isLive ? (connected ? 'Server connected' : link.error || 'Reconnecting') : 'Sample data, no server connected'}>
          {connected ? <Wifi size={16} aria-hidden /> : <WifiOff size={16} aria-hidden />}
          <span className="hidden sm:inline">{!isLive ? 'Demo data' : connected ? 'Server connected' : 'Reconnecting'}</span>
        </span>
        <Link to="/alerts" aria-label={`Alerts, ${active} active`} className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card">
          <Bell size={18} aria-hidden />{active > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-bad ring-2 ring-card" />}
        </Link>
        <Link to="/settings" className="flex items-center gap-2.5 rounded-full py-1 pl-2 font-semibold sm:pl-3">
          <span className="hidden sm:inline">{session?.name}</span>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-on-brand"><User size={19} aria-hidden /></span>
        </Link>
      </div>
    </header>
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
