import { Link, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { ArrowLeft, BarChart3, Bell, Camera, ShieldCheck } from 'lucide-react';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { fmtHz, fmtTph } from '../lib/derive';
import { hours, num } from '../lib/format';
import { Avatar, Btn, Card, Chip, Empty, Mini, Row, SectionTitle, StatusChip, Tile, cx } from '../components/ui';

function CameraPanel({ m }) {
  const { frame, isLive , imageRevision } = useApp();
  return (
    <Card className="!p-3 sm:!p-4">
      <div className="mb-3 flex items-center justify-between gap-3 px-1"><div className="flex items-center gap-2 font-display font-bold"><Camera size={18} aria-hidden />Camera</div>
        <Chip kind={isLive ? (frame ? 'ok' : 'off') : 'warn'}>{isLive ? (frame ? 'Live' : 'Camera offline') : 'Demo preview'}</Chip></div>
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-[#101010]">
        {isLive && frame ? <img src={frame} alt="Live view of the crusher jaw" className="h-full w-full object-cover" />
          : isLive ? <div className="flex h-full items-center justify-center p-4 text-center text-sm text-[#ABA38C]">No camera picture. Check the camera and the plant PC.</div>
          : (
            <svg viewBox="0 0 320 180" className="h-full w-full" role="img" aria-label="Sample picture of rocks in the jaw">
              <rect width="320" height="180" fill="#1a1712" />
              <polygon points="40,180 70,110 130,90 180,120 210,180" fill="#3a342a" /><polygon points="150,180 200,100 260,84 310,130 320,180" fill="#4a4234" />
              <polygon points="90,180 120,130 170,128 190,180" fill="#5b5140" /><polygon points="0,180 0,130 50,118 70,180" fill="#2c2820" />
              <rect x="108" y="96" width="96" height="60" rx="4" fill="none" stroke="#FFDB5C" strokeWidth="2" strokeDasharray="5 4" /><text x="110" y="90" fontSize="10" fill="#FFDB5C" fontFamily="Inter">feeder {m.confidence ?? '--'}%</text>
            </svg>)}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5 px-1 pb-1">
        <div><div className="text-xs text-mute">Feeder state</div><div className="font-semibold">{m.feeder || '--'}</div></div>
        <div><div className="text-xs text-mute">AI confidence</div><div className="font-semibold tabular">{m.confidence != null ? `${num(m.confidence, 1)} %` : '--'}</div></div>
        <div className="col-span-2 h-2.5 overflow-hidden rounded-full bg-track"><div className="h-full rounded-full bg-brand" style={{ width: `${m.confidence || 0}%` }} /></div>
      </div>
    </Card>
  );
}

export default function MachineDetail() {
  const { pid, mid } = useParams();
  const { plants, alerts, settings, link, isLive, setCameraScope } = useApp();
  useEffect(() => { setCameraScope({plantId:pid,machineId:mid}); return () => setCameraScope(null); }, [pid,mid,setCameraScope]);
  const p = plants.find((x) => x.id === pid);
  const m = p?.machines.find((x) => x.id === mid);
  useTitle(m?.name || 'Machine');
  if (!m) return <><Btn to="/plants" icon={ArrowLeft}>All plants</Btn><Empty title="Machine not found" /></>;
  const mine = alerts.filter((a) => a.machine === m.name);
  const hzTarget = m.reqHz ?? settings.hz_target;
  const span = (m.hzMax ?? settings.hz_max ?? 50) - (m.hzMin ?? settings.hz_min ?? 0) || 1;
  const pos = (v) => Math.min(100, Math.max(0, ((v - (m.hzMin ?? settings.hz_min ?? 0)) / span) * 100));
  const rows = [
    ['Operating status', <StatusChip key="s" status={m.status} />], ['Runtime', hours(m.runtime)], ['Downtime', hours(m.downtime)], ['Production today', m.production == null ? 'No data' : `${num(m.production)} t`],
    ['Control mode', m.mode || '--'], ['Output frequency', fmtHz(m.hz)], ['Requested frequency', fmtHz(hzTarget)], ['Production rate', fmtTph(m.tph)], ['Feeder state', m.feeder || '--'], ['AI confidence', m.confidence != null ? `${num(m.confidence)} %` : '--'],
  ];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><Btn to={`/plants/${p.id}`} icon={ArrowLeft}>{p.name} / Machines</Btn></div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] xl:gap-5">
        <div className="flex min-w-0 flex-col gap-4 xl:gap-5">
          <Card>
            <div className="flex flex-wrap items-center gap-4">
              <Avatar cloudKind="machine" cloudId={pid+'~'+mid} imageRevision={imageRevision} src={m.photo} icon={ShieldCheck} round={false} className="hidden h-16 w-16 xs:inline-flex" />
              <div className="min-w-0 flex-1"><div className="text-[11px] font-bold uppercase tracking-[.14em] text-accent">Machine details</div>
                <h1 className="mt-0.5 truncate font-display text-2xl font-bold sm:text-3xl">{m.name}</h1>
                <div className="text-sm text-mute">{p.name}{p.city && ` · ${p.city}`} · {m.role}</div></div>
              <StatusChip status={m.status} />
            </div>
            <dl className="mt-3 grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
              {rows.map(([k, v]) => <Row key={k} label={k}>{v}</Row>)}
            </dl>
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-xs text-mute"><span>{num(m.hzMin ?? settings.hz_min)} Hz</span><span>Frequency range</span><span>{num(m.hzMax ?? settings.hz_max)} Hz</span></div>
              <div className="relative h-3 rounded-full bg-track" role="img" aria-label={`Output ${fmtHz(m.hz)}, requested ${fmtHz(hzTarget)}`}>
                {m.hz != null && <div className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-card bg-brand shadow" style={{ left: `${pos(m.hz)}%` }} />}
                {hzTarget != null && <div className="absolute top-[-4px] h-5 w-0.5 bg-ink" style={{ left: `${pos(hzTarget)}%` }} title="Requested" />}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
              <span className="flex items-center gap-2"><span className={cx('h-2.5 w-2.5 rounded-full', m.status === 'Offline' ? 'bg-off' : 'bg-ok')} />{m.status === 'Offline' ? 'Offline' : 'Online'} · Last report {m.updated}{!isLive && ', 01 Jan 2027'}</span>
              <span className="flex items-center gap-1.5"><ShieldCheck size={16} aria-hidden />Read-only. No machine commands from this website.</span>
            </div>
          </Card>
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] xl:gap-5">
            <Card>
              <SectionTitle title="Machine reports" sub="Today's operating summary" right={<Link to="/reports" aria-label="Open reports"><Tile icon={BarChart3} size="sm" /></Link>} />
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 2xl:grid-cols-4">
                <Mini label="Runtime" value={num(m.runtime, 1)} unit="h" /><Mini label="Downtime" value={num(m.downtime, 1)} unit="h" /><Mini label="Production" value={num(m.production)} unit="t" /><Mini label="Rate" value={m.tph ?? '--'} unit="TPH" />
              </div>
            </Card>
            <Card>
              <SectionTitle title="Machine alerts" sub="Events for this machine" right={<Tile icon={Bell} size="sm" />} />
              <ul className="mt-4 space-y-2">
                {mine.slice(0, 5).map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-soft px-3.5 py-3 text-sm"><StatusChip status={a.level} /><span className="min-w-[8rem] flex-1">{a.text}</span><span className="text-xs text-mute">{a.time}</span></li>))}
                {!mine.length && <li className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-mute">No alerts for this machine today.</li>}
              </ul>
            </Card>
          </div>
        </div>
        <div className="min-w-0"><div className="xl:sticky xl:top-20"><CameraPanel m={m} />
          {isLive && !link.connected && <p className="mt-3 text-sm text-bad">{link.error}</p>}</div></div>
      </div>
    </>
  );
}
