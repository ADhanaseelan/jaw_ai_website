// Talks to the Jaw AI backend (FastAPI). Used only when VITE_API_URL is set, otherwise the site runs on demo data.
// The same server the mobile app uses: REST for login/reports/settings and a WebSocket that pushes live data.
import { spanToHours } from './format';

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const isLive = Boolean(API_URL);

let token = null;
let onExpired = () => {};
const store = {
  get: () => { try { return localStorage.getItem('token'); } catch { return null; } },
  set: (v) => { try { v ? localStorage.setItem('token', v) : localStorage.removeItem('token'); } catch { /* ignore */ } },
};

export const hasToken = () => Boolean((token ||= store.get()));
export const clearToken = () => { token = null; store.set(null); };
export const setExpiredHandler = (fn) => { onExpired = fn; };

async function request(path, options = {}) {
  let reply;
  try {
    reply = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(options.body && { 'Content-Type': 'application/json' }) },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new Error('Cannot reach the server. Check the internet connection and the server address.');
  }
  if (reply.status === 401 && token) onExpired();
  if (!reply.ok) {
    const detail = await reply.json().then((b) => b.detail).catch(() => null);
    throw new Error(typeof detail === 'string' ? detail : `Server error ${reply.status}`);
  }
  return reply;
}

export async function login(username, password, remember) {
  token = null;
  const body = await (await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password, remember }) })).json();
  token = body.token;
  store.set(remember ? token : null);
  return body.user;
}

export const saveSettings = (values) => request('/api/settings', { method: 'PUT', body: JSON.stringify(values) });

const iso = (d) => d.toISOString().slice(0, 10);
/** Production per hour (today) or per day (week / month) from the server's report endpoint. */
export async function fetchSeries(rangeIn, today) {
  let range = rangeIn; let end = new Date(`${today}T00:00:00Z`); let start = new Date(end);
  if (typeof rangeIn === 'object') {
    start = new Date(`${rangeIn.from}T00:00:00Z`); end = new Date(`${rangeIn.to}T00:00:00Z`);
    const n = Math.round((end - start) / 864e5) + 1;
    range = n === 1 ? 'today' : n <= 7 ? 'week' : 'month';
  } else start.setUTCDate(end.getUTCDate() - (range === 'week' ? 6 : range === 'month' ? 29 : 0));
  const mode = range === 'today' ? 'Day' : range === 'week' ? 'Week' : 'Month';
  const r = await (await request(`/api/reports?mode=${mode}&start=${iso(start)}&end=${iso(end)}`)).json();
  const total = r.rows.reduce((a, x) => a + x.tonnes, 0);
  const rows = r.rows.map((x) => ({
    key: range === 'today' ? x.key : range === 'week' ? new Date(`${x.key}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }) : x.key.slice(8),
    full: x.key, tonnes: x.tonnes, down: x.down, run: total ? +(r.totals.run * (x.tonnes / total)).toFixed(1) : 0,
  }));
  return { rows, totals: r.totals, unit: range === 'today' ? 'hour' : 'day', reasons: r.reasons };
}

/** The server describes one machine in one plant; turn that into the plants/machines shape the website uses. */
export function mapSnapshot(s) {
  const l = s.live;
  const on = s.online;
  const now = new Date();
  const mins = (t) => { const m = /^(\d+):(\d+)$/.exec(t); return m ? +m[1] * 60 + +m[2] : -1; };
  const alerts = s.alerts.map((a) => ({
    id: a.id, time: a.time, plant: s.machine.plant, machine: s.machine.name, text: a.name, level: a.type,
    active: now.getHours() * 60 + now.getMinutes() - mins(a.time) <= 60 && mins(a.time) >= 0,
  }));
  const status = !on.plc ? 'Offline' : l.running ? 'Running' : 'Stopped';
  const title = (v) => (v ? v[0] + v.slice(1).toLowerCase() : null);
  const machine = {
    id: 'm1', name: s.machine.name, role: 'Primary', code: '', protocol: 'PLC', status,
    hz: l.hz, reqHz: l.hzTarget, tph: l.tph, runtime: spanToHours(l.runtime), downtime: spanToHours(l.downtime), production: l.tonnes,
    alerts: alerts.length, mode: title(l.mode), feeder: title(l.feeder), confidence: l.confidence, since: l.since, updated: l.updated,
    stopReason: null, stops: l.stops, online: on, hzMin: l.hzMin, hzMax: l.hzMax, ampsLimit: l.ampsLimit, detections: l.detections || [],
  };
  return {
    plants: [{ id: 'p1', name: s.machine.plant, city: '', code: '', target: l.target, power: null, gateway: on.plc ? 'Online' : 'Offline', machines: [machine] }],
    alerts,
    reasons: (s.reasons || []).map((r) => [r[0], r[1]]),
    settings: { hz_target: l.hzTarget, hz_min: l.hzMin, hz_max: l.hzMax, amps_limit: l.ampsLimit, target_tonnes: l.target },
    today: s.today, role: s.role, online: on, simulated: s.simulated,
  };
}

/** Live link (WebSocket): data every ~2 s and a camera picture ~2 times a second. Reconnects on its own. */
export function connectLive({ onSnapshot, onFrame, onLost }) {
  let stopped = false, current = 0, retry = 0, timer, watchdog, socket;

  const lost = (message) => {
    current += 1;
    clearTimeout(watchdog);
    try { socket?.close(); } catch { /* already closed */ }
    onLost(message);
    timer = setTimeout(connect, Math.min(1000 * 2 ** retry, 15000));
    retry += 1;
  };

  function connect() {
    if (stopped) return;
    const id = ++current;
    socket = new WebSocket(`${API_URL.replace(/^http/, 'ws')}/ws/app`);
    const arm = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => id === current && lost('No data from the server. Reconnecting...'), 8000);
    };
    arm();
    socket.onopen = () => socket.send(JSON.stringify({ token }));
    socket.onmessage = (event) => {
      if (id !== current) return;
      retry = 0;
      arm();
      if (typeof event.data === 'string') onSnapshot(JSON.parse(event.data));
      else onFrame(URL.createObjectURL(event.data));
    };
    socket.onclose = (event) => {
      if (id !== current) return;
      if (event.code === 4401) { current += 1; clearTimeout(watchdog); onExpired(); return; }
      lost('Cannot reach the server. Reconnecting...');
    };
  }
  connect();
  return () => { stopped = true; current += 1; clearTimeout(timer); clearTimeout(watchdog); try { socket?.close(); } catch { /* closed */ } };
}
