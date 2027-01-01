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
  const production = p.machines.reduce((a, m) => a + (m.production || 0), 0);
  return { running, total: p.machines.length, production, percent: pct(production, p.target), alerts: p.machines.reduce((a, m) => a + (m.alerts || 0), 0) };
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
