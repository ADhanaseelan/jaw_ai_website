import { useEffect, useRef, useState } from 'react';

const C = { ok: 'rgb(var(--ok))', bad: 'rgb(var(--bad))', warn: 'rgb(var(--warn))', off: 'rgb(var(--off))', track: 'rgb(var(--track))' };

/** Donut with the machine count in the middle. parts: [{value, color}] */
export function Donut({ total, parts, label = 'Machines' }) {
  const R = 72, L = 2 * Math.PI * R;
  let offset = 0;
  const sum = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <svg viewBox="0 0 190 190" className="mx-auto h-auto w-full max-w-[11rem]" role="img"
      aria-label={`${total} machines. ${parts.map((p) => `${p.value} ${p.name}`).join(', ')}`}>
      <circle cx="95" cy="95" r={R} fill="none" stroke={C.track} strokeWidth="22" />
      {total > 0 && parts.filter((p) => p.value > 0).map((p) => {
        const len = (p.value / sum) * L;
        const el = <circle key={p.name} cx="95" cy="95" r={R} fill="none" stroke={p.color} strokeWidth="22" strokeDasharray={`${Math.max(len - 3, 1)} ${L}`} strokeDashoffset={-offset} transform="rotate(-90 95 95)" />;
        offset += len;
        return el;
      })}
      <text x="95" y="102" textAnchor="middle" fontFamily="Space Grotesk" fontWeight="700" fontSize="44" fill="rgb(var(--ink))">{total}</text>
      <text x="95" y="124" textAnchor="middle" fontSize="12" fill="rgb(var(--mute))">{label}</text>
    </svg>
  );
}
export const donutColors = C;

/** Bars = production (tonnes), line = runtime (hours). Each is scaled on its own, like the design. */
export function ProdChart({ rows, showProd = true, showRun = true }) {
  const [hover, setHover] = useState(null);
  // Draw at the real pixel width so text stays readable on phones and on big monitors.
  const box = useRef(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = W < 420 ? 230 : W < 700 ? 260 : 300, top = 30, bottom = 40, left = 10, right = 10;
  const n = rows.length || 1;
  const step = (W - left - right) / n;
  const bw = Math.max(Math.min(step * 0.62, 56), 3);
  const hasValues=rows.some(r=>Number.isFinite(r.tonnes)||Number.isFinite(r.run));
  const maxT = Math.max(...rows.map((r) => Number.isFinite(r.tonnes)?r.tonnes:0), 1);
  const maxR = Math.max(...rows.map((r) => Number.isFinite(r.run)?r.run:0), 0.1);
  const ch = H - top - bottom;
  const x = (i) => left + step * i + step / 2;
  const yT = (t) => top + ch - (t / maxT) * ch;
  const yR = (r) => top + ch - (r / maxR) * ch * 0.92;
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(W / 46))));
  const runSegments=[];let part=[];
  rows.forEach((r,i)=>{if(Number.isFinite(r.run))part.push(`${x(i)},${yR(r.run)}`);else if(part.length){runSegments.push(part);part=[];}});
  if(part.length)runSegments.push(part);
  const h = hover !== null ? rows[hover] : null;
  if(!hasValues)return <div className="py-16 text-center text-sm text-mute">No measured readings for this period.</div>;
  return (
    <div ref={box} className="relative w-full">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-full" role="img"
        aria-label={`Production per ${rows.length > 8 ? 'day' : 'interval'}. Highest ${maxT} tonnes.`} onMouseLeave={() => setHover(null)}>
        {[0, 0.33, 0.66, 1].map((g) => <line key={g} x1={left} x2={W - right} y1={top + ch - g * ch} y2={top + ch - g * ch} stroke="rgb(var(--line))" strokeWidth="1" />)}
        {showProd && rows.map((r, i) => Number.isFinite(r.tonnes) && (
          <g key={r.key + i}>
            <rect x={x(i) - bw / 2} y={yT(r.tonnes)} width={bw} height={top + ch - yT(r.tonnes)} rx={Math.min(8, bw / 3)} fill="rgb(var(--brand))"
              opacity={hover === null || hover === i ? 1 : 0.55} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} tabIndex={0} onFocus={() => setHover(i)}>
              <title>{`${r.key}: ${r.tonnes ?? 'No data'} t, runtime ${r.run ?? 'No data'} h`}</title>
            </rect>
            {bw > 30 && <text x={x(i)} y={top + ch - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill="#17140A">{r.tonnes}</text>}
          </g>
        ))}
        {showRun && runSegments.map((p,i)=>p.length>1&&<polyline key={i} points={p.join(' ')} fill="none" stroke="rgb(var(--ink))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />)}
        {showRun && rows.map((r, i) => Number.isFinite(r.run) && (n <= 12 || hover === i) && <circle key={i} cx={x(i)} cy={yR(r.run)} r="4.5" fill="rgb(var(--card))" stroke="rgb(var(--ink))" strokeWidth="2.5" />)}
        {rows.map((r, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 14} textAnchor="middle" fontSize="12" fill="rgb(var(--mute))">{r.key}</text>)}
      </svg>
      {h && (
        <div className="pointer-events-none absolute right-2 top-0 rounded-xl border border-line bg-card px-3 py-2 text-xs shadow-lg">
          <div className="font-semibold">{h.full || h.key}</div>
          <div className="text-mute">Production <b className="text-ink">{h.tonnes == null ? 'No data' : h.tonnes+' t'}</b></div>
          <div className="text-mute">Runtime <b className="text-ink">{h.run == null ? 'No data' : h.run+' h'}</b></div>
        </div>
      )}
    </div>
  );
}
