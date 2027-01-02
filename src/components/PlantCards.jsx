import { Link } from 'react-router-dom';
import { Bell, MapPin } from 'lucide-react';
import { Avatar, Card, Mini, StatusChip, statusDot, cx } from './ui';
import { useApp } from '../lib/store';
import { alertsLabel, fmtHz, fmtTph, plantNote, plantState, plantTotals } from '../lib/derive';
import { num } from '../lib/format';

const Initials = ({ p }) => { const { imageRevision } = useApp(); return <Avatar cloudKind="plant" cloudId={p.id} imageRevision={imageRevision} src={p.photo} round={false} className="h-12 w-12 font-display text-lg" initials={'P' + (p.name.match(/\d+/)?.[0] ?? p.name[0])} />; };

function Progress({ value, className }) {
  return (
    <div className={cx('h-2.5 overflow-hidden rounded-full bg-track', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-brand" style={{ width: `${value}%` }} />
    </div>
  );
}

/** Dashboard list card: plant header, each machine in one line, progress to target. */
export function PlantSummary({ p }) {
  const t = plantTotals(p);
  return (
    <Card className="flex flex-col gap-3">
      <Link to={`/plants/${p.id}`} className="flex items-center gap-3 rounded-xl">
        <Initials p={p} />
        <div className="min-w-0 flex-1"><div className="truncate font-display text-lg font-bold">{p.name}</div><div className="truncate text-sm text-mute">{p.city || p.code || 'Plant'}</div></div>
        <StatusChip status={plantState(p)} />
      </Link>
      <ul className="divide-y divide-line border-t border-line">
        {p.machines.map((m) => (
          <li key={m.id}>
            <Link to={`/plants/${p.id}/machines/${m.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm hover:opacity-80">
              <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', statusDot[m.status])} />
              <span className="min-w-[8rem] flex-1 truncate font-semibold">{m.name}</span>
              <StatusChip status={m.status} />
              <span className="basis-full text-right text-mute sm:basis-auto sm:min-w-[9rem]">
                {m.status === 'Stopped' && m.stopReason ? `${m.stopReason} · ${m.since}` : `${fmtHz(m.hz)} · ${fmtTph(m.tph)}`}
              </span>
            </Link>
          </li>
        ))}
        {!p.machines.length && <li className="py-3 text-sm text-mute">No machines registered.</li>}
      </ul>
      <div className="flex items-center gap-3 border-t border-line pt-3 text-sm">
        <span className="text-mute">Today</span><b className="font-display text-lg tabular">{num(t.production)} t</b>
        <Progress value={t.percent} className="min-w-[3rem] flex-1" />
        <span className="text-xs text-mute tabular">{t.percent}% of {num(p.target)} t</span>
      </div>
    </Card>
  );
}

/** Plants page card with stat tiles. */
export function PlantCard({ p }) {
  const t = plantTotals(p);
  return (
    <Card className="flex flex-col gap-4 !p-5 xl:!p-6">
      <Link to={`/plants/${p.id}`} className="flex items-center gap-4 rounded-xl">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand font-display text-xl font-bold text-on-brand">{'P' + (p.name.match(/\d+/)?.[0] ?? p.name[0])}</span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-xl font-bold">{p.name}</div>
          <div className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-mute"><MapPin size={15} aria-hidden />{p.city || p.code || 'Location not set'}</div>
        </div>
        <StatusChip status={plantState(p)} />
      </Link>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Mini label="Machines running" value={`${t.running} / ${t.total}`} />
        <Mini label="Production" value={num(t.production)} unit="t today" />
        <Mini label="Power" value={p.power === null || p.power === undefined ? '--' : num(p.power)} unit="kW" className="col-span-2 sm:col-span-1" />
      </div>
      <div>
        <div className="mb-1.5 flex justify-between text-sm text-mute"><span>Today's target</span><span><b className="text-ink">{t.percent}%</b> of {num(p.target)} t</span></div>
        <Progress value={t.percent} />
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3.5 text-sm text-mute">
        <span className="min-w-0 truncate">{plantNote(p)}</span>
        <span className="flex shrink-0 items-center gap-1.5 font-semibold text-ink"><Bell size={16} aria-hidden />{alertsLabel(t.alerts)}</span>
      </div>
    </Card>
  );
}
