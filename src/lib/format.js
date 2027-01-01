export const num = (n, digits = 0) =>
  n === null || n === undefined || Number.isNaN(n) ? '--' : Number(n).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const hours = (h) => (h === null || h === undefined ? '--' : `${num(h, 1)} h`);
export const tonnes = (t) => (t === null || t === undefined ? '--' : `${num(t)} t`);
export const pct = (a, b) => (b ? Math.min(100, Math.round((a / b) * 100)) : 0);
// "H:MM" text from the server -> hours as a number
export const spanToHours = (s) => {
  const m = /^(\d+):(\d{2})$/.exec(s || '');
  return m ? +m[1] + +m[2] / 60 : 0;
};
export const longDate = (d) =>
  `${d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}`;
export const clock = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('');
