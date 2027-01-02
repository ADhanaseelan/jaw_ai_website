import { num, pct } from './format';

/** Overall state of a plant from its machines. */
export function plantState(p) {
  if (!p.machines.length) return 'Offline';
  if (p.machines.every((m) => m.status === 'Running')) return 'Live';
  if (p.machines.every((m) => m.status === 'Offline')) return 'Offline';
  return 'Needs attention';
}

export function plantTotals(p) {
  const running = p.machines.filter((m) => m.status === 'Running').length;
  const measured = p.machines.map(m => m.production).filter(v => typeof v === 'number' && Number.isFinite(v));
  const production = measured.length ? measured.reduce((a, v) => a + v, 0) : null;
  const hasTarget = typeof p.target === 'number' && Number.isFinite(p.target) && p.target > 0;
  const percent = hasTarget && production != null ? pct(production, p.target) : null;
  return { running, total: p.machines.length, production, percent, alerts: p.machines.reduce((a, m) => a + (m.alerts || 0), 0) };
}

export const plantNote = (p) => {
  const bad = p.machines.find((m) => m.status === 'Stopped');
  if (bad) return `${bad.name} stopped at ${bad.since}`;
  if (p.machines.some((m) => m.status === 'Offline')) return 'Some machines are offline';
  return p.machines.length ? 'All machines running' : 'No machines registered';
};

export const alertsLabel = (n) => `${n} alert${n === 1 ? '' : 's'}`;
export const fmtHz = (v) => (v === null || v === undefined ? '--' : `${num(v, 1)} Hz`);
export const fmtTph = (v) => (v === null || v === undefined ? '--' : `${num(v)} TPH`);
