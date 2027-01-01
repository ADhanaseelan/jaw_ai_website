// Sample data for demo mode (no server). The numbers match the design mock-ups.
// Live mode (VITE_API_URL set) replaces this with the real server data, see live.js.

export const demoPlants = () => [
  {
    id: 'p1', name: 'Plant 1', city: 'Erode, TN', code: 'Plant-001', target: 1400, power: 286, gateway: 'Online',
    machines: [
      { id: 'm1', name: 'Jaw Crusher 01', role: 'Primary', code: 'CR-01', protocol: 'API', status: 'Running', hz: 38.5, reqHz: 38.0, tph: 197,
        runtime: 3.6, downtime: 0.3, production: 612, alerts: 1, mode: 'Auto', feeder: 'Feeding', confidence: 94, since: '09:10', updated: '12:52', stopReason: null },
      { id: 'm2', name: 'Jaw Crusher 02', role: 'Secondary', code: 'CR-02', protocol: 'PLC', status: 'Running', hz: 37.0, reqHz: 37.0, tph: 188,
        runtime: 3.2, downtime: 0.7, production: 478, alerts: 0, mode: 'Auto', feeder: 'Partially full', confidence: 91, since: '09:25', updated: '12:52', stopReason: null },
    ],
  },
  {
    id: 'p2', name: 'Plant 2', city: 'Coimbatore, TN', code: 'Plant-002', target: 1000, power: 0, gateway: 'Online',
    machines: [
      { id: 'm3', name: 'Jaw Crusher 03', role: 'Primary', code: 'CR-03', protocol: 'PLC', status: 'Stopped', hz: 0, reqHz: 0, tph: 0,
        runtime: 2.4, downtime: 1.6, production: 545, alerts: 2, mode: 'Manual', feeder: 'Full', confidence: 88, since: '12:31', updated: '12:52', stopReason: 'Big rock at jaw mouth' },
    ],
  },
];

export const demoAlerts = () => [
  { id: 1, time: '12:31', plant: 'Plant 2', machine: 'Jaw Crusher 03', text: 'Big rock at jaw mouth', level: 'Alarm', active: true },
  { id: 2, time: '12:18', plant: 'Plant 2', machine: 'Jaw Crusher 03', text: 'Jaw nearly full', level: 'Alarm', active: true },
  { id: 3, time: '10:42', plant: 'Plant 1', machine: 'Jaw Crusher 01', text: 'Feed rate above target for 6 minutes', level: 'Warning', active: true },
  { id: 4, time: '10:05', plant: 'Plant 1', machine: 'Jaw Crusher 02', text: 'Low feed', level: 'Warning', active: false },
  { id: 5, time: '09:34', plant: 'Plant 1', machine: 'Jaw Crusher 02', text: 'Jaw blocked (bridging)', level: 'Alarm', active: false },
  { id: 6, time: '09:21', plant: 'Plant 1', machine: 'Jaw Crusher 01', text: 'Motor current high', level: 'Warning', active: false },
  { id: 7, time: '08:47', plant: 'Plant 2', machine: 'Jaw Crusher 03', text: 'Camera lens dusty', level: 'Warning', active: false },
  { id: 8, time: '08:12', plant: 'Plant 1', machine: 'Jaw Crusher 01', text: 'Feeder speed reduced', level: 'Warning', active: false },
  { id: 9, time: '07:36', plant: 'Plant 2', machine: 'Jaw Crusher 03', text: 'Metal detected', level: 'Alarm', active: false },
  { id: 10, time: '07:10', plant: 'Plant 1', machine: 'Jaw Crusher 02', text: 'Crusher started without feed', level: 'Warning', active: false },
];

export const demoReasons = () => [['No feed', 42], ['Big rock / blocked', 33], ['Electrical', 15], ['Other', 10]];

export const demoUsers = () => [
  { id: 'u1', name: 'Dhanush', role: 'Employee', plant: 'Plant 1', active: true },
  { id: 'u2', name: 'Master', role: 'Administrator', plant: 'All plants', active: true, you: true },
  { id: 'u3', name: 'Vishnu', role: 'Employee', plant: 'Plant 1', active: true },
];

// Small seeded random so the Week / Month charts are the same on every visit.
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const TODAY_T = [110, 300, 345, 330, 360, 190];
const TODAY_RUN = [0.8, 1.6, 1.9, 1.8, 2.0, 1.1];
const TODAY_DOWN = [0.1, 0, 0.1, 0.2, 0, 0.4];

/** Production and runtime per bucket. range: 'today' | 'week' | 'month'. */
export function demoSeries(range, now = new Date()) {
  if (typeof range === 'object') {
    const day = (x) => new Date(`${x}T00:00:00Z`);
    const todayStr = now.toISOString().slice(0, 10);
    if (range.from === range.to && range.to === todayStr) return demoSeries('today', now);
    const n = Math.round((day(range.to) - day(range.from)) / 864e5) + 1;
    const rows = [];
    for (let i = 0; i < n; i++) {
      const d = new Date(day(range.from).getTime() + i * 864e5); const full = d.toISOString().slice(0, 10);
      const rnd = seeded(Number(full.replace(/-/g, '')) % 9973);
      const isToday = full === todayStr;
      rows.push({ key: n <= 7 ? d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }) : full.slice(8), full,
        tonnes: isToday ? 1635 : Math.round(1900 + rnd() * 750), run: isToday ? 9.2 : +(24 + rnd() * 4).toFixed(1), down: isToday ? 0.8 : +(rnd() * 3).toFixed(1) });
    }
    const sum = (k) => +rows.reduce((a, r) => a + r[k], 0).toFixed(1);
    return { rows, totals: { tonnes: sum('tonnes'), run: sum('run'), down: sum('down') }, unit: 'day' };
  }
  if (range === 'today') {
    const rows = TODAY_T.map((t, i) => ({ key: `${String(7 + i).padStart(2, '0')}:00`, tonnes: t, run: TODAY_RUN[i], down: TODAY_DOWN[i] }));
    return { rows, totals: { tonnes: 1635, run: 9.2, down: 0.8 }, unit: 'hour' };
  }
  const days = range === 'week' ? 7 : 30;
  const rnd = seeded(range === 'week' ? 7 : 31);
  const rows = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now); d.setDate(now.getDate() - i);
    const last = i === 0;
    const t = last ? 1635 : Math.round(1900 + rnd() * 750);
    const run = last ? 9.2 : +(24 + rnd() * 4).toFixed(1);
    const down = last ? 0.8 : +(rnd() * 3).toFixed(1);
    const key = range === 'week' ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : String(d.getDate()).padStart(2, '0');
    rows.push({ key, full: d.toISOString().slice(0, 10), tonnes: t, run, down });
  }
  const sum = (k) => +rows.reduce((a, r) => a + r[k], 0).toFixed(1);
  return { rows, totals: { tonnes: sum('tonnes'), run: sum('run'), down: sum('down') }, unit: 'day' };
}
