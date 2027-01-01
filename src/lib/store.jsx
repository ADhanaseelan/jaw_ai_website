import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { demoAlerts, demoPlants, demoReasons, demoSeries, demoUsers } from './demo';
import { clearToken, connectLive, fetchSeries, hasToken, isLive, login as apiLogin, mapSnapshot, saveSettings as apiSave, setExpiredHandler } from './live';
import { newKey } from './format';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const DEFAULT_SETTINGS = { hz_target: 37, hz_min: 25, hz_max: 50, amps_limit: 180, target_tonnes: 2400 };
const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

export function AppProvider({ children }) {
  const [theme, setThemeState] = useState(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  const [session, setSession] = useState(() => (isLive ? (hasToken() ? read('session', { name: 'Master', role: null }) : null) : read('session', null)));
  const [plants, setPlants] = useState(() => (isLive ? [] : read('demo_plants', demoPlants())));
  const [alerts, setAlerts] = useState(() => (isLive ? [] : demoAlerts()));
  const [reasons, setReasons] = useState(() => (isLive ? [] : demoReasons()));
  const [users, setUsers] = useState(() => read('demo_users', demoUsers()));
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [profile, setProfileState] = useState(() => read('profile', { name: '', photo: '' }));
  const [activity, setActivity] = useState(() => read('demo_activity', []));
  const [exportsList, setExports] = useState(() => read('demo_exports', []));
  const [link, setLink] = useState({ connected: !isLive, error: '', today: null, simulated: false });
  const [frame, setFrame] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const frameRef = useRef(null);

  const setTheme = useCallback((t) => {
    document.documentElement.classList.toggle('dark', t === 'dark');
    try { localStorage.setItem('theme', t); } catch { /* ignore */ }
    setThemeState(t);
  }, []);

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 15000); return () => clearInterval(t); }, []);

  const logout = useCallback(() => { clearToken(); write('session', null); setSession(null); setFrame(null); }, []);
  useEffect(() => { setExpiredHandler(logout); }, [logout]);

  const login = useCallback(async (username, password, remember) => {
    if (!isLive) {
      if (!username.trim() || !password) throw new Error('Enter a username and password.');
      const user = { name: username.trim(), role: 'Administrator' };
      write('session', user); setSession(user); return user;
    }
    const u = await apiLogin(username, password, remember);
    const user = { name: (typeof u === 'string' ? u : u?.name || u?.username) || username, role: u?.role || null };
    write('session', user); setSession(user); return user;
  }, []);

  // ---- live data ----
  useEffect(() => {
    if (!isLive || !session) return undefined;
    return connectLive({
      onSnapshot: (s) => {
        const m = mapSnapshot(s);
        setPlants(m.plants); setAlerts(m.alerts); setReasons(m.reasons); setSettings(m.settings);
        setLink({ connected: true, error: '', today: m.today, simulated: m.simulated, online: m.online });
        if (m.role) setSession((cur) => (cur && cur.role !== m.role ? { ...cur, role: m.role } : cur));
        if (!m.online.camera) { if (frameRef.current) URL.revokeObjectURL(frameRef.current); frameRef.current = null; setFrame(null); }
      },
      onFrame: (url) => { if (frameRef.current) URL.revokeObjectURL(frameRef.current); frameRef.current = url; setFrame(url); },
      onLost: (message) => {
        // Never keep showing old values as if they were live.
        setPlants((ps) => ps.map((p) => ({ ...p, gateway: 'Offline', machines: p.machines.map((m) => ({ ...m, status: 'Offline', hz: null, tph: null })) })));
        setFrame(null);
        setLink((l) => ({ ...l, connected: false, error: message }));
      },
    });
  }, [session]);

  // ---- demo: small movements so the screens feel live ----
  useEffect(() => {
    if (isLive || !session) return undefined;
    const t = setInterval(() => {
      setPlants((ps) => ps.map((p) => ({
        ...p,
        machines: p.machines.map((m) => {
          if (m.status !== 'Running') return m;
          const hz = Math.min(40, Math.max(36, +(m.hz + (Math.random() - 0.5) * 0.6).toFixed(1)));
          return { ...m, hz, tph: Math.round(hz * 5.1) };
        }),
      })));
    }, 3500);
    return () => clearInterval(t);
  }, [session]);

  useEffect(() => { if (!isLive) { write('demo_plants', plants); } }, [plants]);
  useEffect(() => { write('demo_users', users); }, [users]);
  useEffect(() => { write('demo_activity', activity); }, [activity]);
  useEffect(() => { write('demo_exports', exportsList); }, [exportsList]);
  const setProfile = useCallback((p) => { setProfileState(p); write('profile', p); }, []);
  const displayName = profile.name?.trim() || session?.name || 'User';
  const who = displayName;
  const log = useCallback((text) => setActivity((a) => [{ id: `a${Date.now()}${Math.random()}`, at: new Date().toISOString(), by: who, text }, ...a].slice(0, 50)), [who]);
  const requestExport = useCallback((operator) => {
    const end = new Date(); const start = new Date(end.getTime() - 29 * 864e5); const d = (x) => x.toISOString().slice(0, 10);
    setExports((e) => [{ id: `x${Date.now()}`, operator, from: d(start), to: d(end), status: 'Pending approval' }, ...e]);
    log(`Requested 30-day PDF from ${operator}`);
  }, [log]);
  const decideExport = useCallback((id, status) => setExports((e) => e.map((x) => (x.id === id ? { ...x, status } : x))), []);

  // ---- registry and users (demo only, the server has no endpoints for these yet) ----
  const addPlant = useCallback(({ code, name, client, district, logo, photo }) => { log(`Added plant ${name}`); setPlants((ps) => [...ps,
    { id: `p${Date.now()}`, name, client, city: district, logo, photo, code: code || `Plant-${String(ps.length + 1).padStart(3, '0')}`, target: 1000, power: 0, gateway: 'Offline', machines: [] }]); }, [log]);
  const addMachine = useCallback((plantId, { code, name, type, camera, source, photo }) => { log(`Added machine ${name}`); setPlants((ps) => ps.map((p) => p.id !== plantId ? p : {
    ...p,
    machines: [...p.machines, { id: `m${Date.now()}`, name, role: type, protocol: source, camera, photo, code: code || `CR-${String(p.machines.length + 1).padStart(2, '0')}`, status: 'Offline',
      hz: null, reqHz: null, tph: null, runtime: 0, downtime: 0, production: 0, alerts: 0, mode: null, feeder: null, confidence: null, since: '--:--', updated: '--:--', stopReason: null }],
  })); }, [log]);
  const updatePlant = useCallback((id, f) => { log(`Edited plant ${f.name}`); setPlants((ps) => ps.map((p) => (p.id === id ? { ...p, ...f } : p))); }, [log]);
  const updateMachine = useCallback((plantId, id, f) => { log(`Edited machine ${f.name}`); setPlants((ps) => ps.map((p) => (p.id !== plantId ? p : { ...p, machines: p.machines.map((m) => (m.id === id ? { ...m, ...f } : m)) }))); }, [log]);
  const removeUser = useCallback((id) => { const u = users.find((x) => x.id === id); if (!u || u.you) return; log(`Deleted user ${u.name}`); setUsers((us) => us.filter((x) => x.id !== id)); }, [users, log]);
  const removePlant = useCallback((id) => { const pl = plants.find((x) => x.id === id); if (!pl) return; log(`Deleted plant ${pl.name}`); setPlants((ps) => ps.filter((x) => x.id !== id)); }, [plants, log]);
  const removeMachine = useCallback((plantId, id) => { const m = plants.find((x) => x.id === plantId)?.machines.find((x) => x.id === id); if (!m) return; log(`Deleted machine ${m.name}`); setPlants((ps) => ps.map((p) => (p.id !== plantId ? p : { ...p, machines: p.machines.filter((x) => x.id !== id) }))); }, [plants, log]);
  const rotateKey = useCallback(() => newKey(), []);
  const addUser = useCallback(({ name, role, plant }) => { log(`Added user ${name} (${role})`); setUsers((us) => [...us, { id: `u${Date.now()}`, name, role, plant, active: true }]); }, [log]);
  const toggleUser = useCallback((id) => { const u = users.find((x) => x.id === id); if (!u) return; log(`${u.active ? 'Disabled' : 'Enabled'} user ${u.name}`); setUsers((us) => us.map((x) => (x.id === id ? { ...x, active: !x.active } : x))); }, [users, log]);

  const saveSettings = useCallback(async (values) => {
    if (isLive) await apiSave(values);
    setSettings((s) => ({ ...s, ...values }));
    log('Changed limits and targets');
  }, [log]);

  const getSeries = useCallback((range) => (isLive ? fetchSeries(range, link.today || new Date().toISOString().slice(0, 10)) : Promise.resolve(demoSeries(range, now))), [link.today, now]);

  const isAdmin = !isLive || session?.role === 'Administrator' || session?.role === 'admin' || session?.role === 'Admin';
  // Demo: each machine's alert count comes from the alert list so the screens agree.
  const shownPlants = useMemo(() => (isLive ? plants : plants.map((p) => ({ ...p, machines: p.machines.map((m) => ({ ...m, alerts: alerts.filter((a) => a.machine === m.name).length })) }))), [plants, alerts]);
  const value = useMemo(() => ({
    isLive, theme, setTheme, session, login, logout, plants: shownPlants, alerts, reasons, users, settings, link, frame, now, isAdmin,
    addPlant, addMachine, rotateKey, addUser, toggleUser, removeUser, removePlant, removeMachine, saveSettings, getSeries, activity, exportsList, requestExport, decideExport, profile, setProfile, displayName, updatePlant, updateMachine,
  }), [profile, setProfile, displayName, updatePlant, updateMachine, removeUser, removePlant, removeMachine, activity, exportsList, requestExport, decideExport, theme, setTheme, session, login, logout, shownPlants, alerts, reasons, users, settings, link, frame, now, isAdmin, addPlant, addMachine, rotateKey, addUser, toggleUser, saveSettings, getSeries]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Totals used by the dashboard, plants and reports screens. */
export function summarize(plants, alerts) {
  const machines = plants.flatMap((p) => p.machines);
  const running = machines.filter((m) => m.status === 'Running').length;
  const stopped = machines.filter((m) => m.status === 'Stopped').length;
  const offline = machines.filter((m) => m.status === 'Offline').length;
  return {
    machines, running, stopped, offline, total: machines.length,
    production: machines.reduce((a, m) => a + (m.production || 0), 0),
    runtime: machines.reduce((a, m) => a + (m.runtime || 0), 0),
    downtime: machines.reduce((a, m) => a + (m.downtime || 0), 0),
    target: plants.reduce((a, p) => a + (p.target || 0), 0),
    activeAlerts: alerts.filter((a) => a.active),
  };
}
