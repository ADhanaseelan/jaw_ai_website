import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowRight, ChevronRight, Clock, Factory, HardDrive } from 'lucide-react';
import { summarize, useApp } from '../lib/store';
import { useSeries, useTitle } from '../lib/hooks';
import { hours, num, pct } from '../lib/format';
import { Btn, Card, Chip, Mini, Modal, Segmented, StatusChip, Tile, cx } from '../components/ui';
import { Donut, ProdChart, donutColors } from '../components/charts';
import { PlantSummary } from '../components/PlantCards';

const Kpi = ({ icon, label, value, unit, note, onClick, to }) => {
  const click = onClick ? { as: 'button', type: 'button', onClick, 'aria-haspopup': 'dialog' } : to ? { as: Link, to } : {};
  return (
  <Card {...click} className={cx('flex flex-col !p-3.5 sm:!p-5', (onClick || to) && 'w-full text-left transition hover:-translate-y-0.5 hover:border-accent hover:shadow-lg focus-visible:-translate-y-0.5')}>
    <div className="flex items-start justify-between gap-3"><span className="text-sm text-mute">{label}</span><Tile icon={icon} size="sm" /></div>
    <div className="mt-2 font-display text-2xl font-bold tabular xs:text-3xl sm:text-4xl">{value}{unit && <span className="ml-1.5 text-lg font-medium text-mute">{unit}</span>}</div>
    <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-mute sm:text-[13px]"><span>{note}</span>{(onClick || to) && <ChevronRight size={16} aria-hidden className="shrink-0" />}</div>
  </Card>
  );
};

export default function Dashboard() {
  useTitle('Dashboard');
  const { plants, alerts, link, isLive } = useApp();
  const s = summarize(plants, alerts);
  const [range, setRange] = useState('today');
  const [show, setShow] = useState({ prod: true, run: true });
  const { data, loading, error } = useSeries(range);
  const [list, setList] = useState(null); // 'plants' | 'Running' | 'Stopped' | 'Maintenance' | 'Offline'
  const KNOWN = ['Running', 'Stopped', 'Maintenance'];
  const byStatus = (k) => plants.flatMap((p) => p.machines.filter((m) => (k === 'Offline' ? !KNOWN.includes(m.status) : m.status === k)).map((m) => ({ ...m, plant: p })));
  const STATUS_TITLE = { Running: 'Running machines', Stopped: 'Stopped machines', Maintenance: 'Machines in maintenance', Offline: 'Unknown / offline machines' };
  const STATUS_EMPTY = { Running: 'No machine is running right now.', Stopped: 'No machine is stopped.', Maintenance: 'No machine is in maintenance.', Offline: 'Every machine is reporting.' };
  const shownList = STATUS_TITLE[list] ? byStatus(list) : [];
  const stopped = s.machines.find((m) => m.status === 'Stopped');
  const stoppedPlant = stopped && plants.find((p) => p.machines.includes(stopped));
  const warnings = s.activeAlerts.filter((a) => a.level === 'Warning').length;
  const alarms = s.activeAlerts.length - warnings;

  const rows = data?.rows || [];
  const peak = rows.filter(r => typeof r.tonnes === 'number' && Number.isFinite(r.tonnes)).reduce((b, r) => (r.tonnes > (b?.tonnes ?? -1) ? r : b), null);
  const avgRate = data && data.totals.run > 0 && typeof data.totals.tonnes === 'number' ? Math.round(data.totals.tonnes / data.totals.run) : null;
  const plantProduction = p => {
    const readings = p.machines.map(m => m.production).filter(v => typeof v === 'number' && Number.isFinite(v));
    return readings.length ? readings.reduce((sum, v) => sum + v, 0) : null;
  };
  const topPlant = [...plants].filter(p => plantProduction(p) != null)
    .sort((a, b) => plantProduction(b) - plantProduction(a))[0];

  if (isLive && !plants.length) {
    const message=link.connected?'No registered plants in this account':link.error||'Connecting to AWS backend...';
    return <Card className="py-16 text-center"><div className="font-display text-xl font-bold">{message}</div><p className="mt-2 text-sm text-mute">{link.connected?'Register plants in Plants & machines to begin monitoring.':'Live readings will appear when the server responds.'}</p></Card>;
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi icon={Factory} label="Total plants" value={plants.length} note="Tap to see plants" onClick={() => setList('plants')} />
        <Kpi icon={Activity} label="Running machines" value={`${s.running} / ${s.total}`} note={`${s.stopped + s.offline} not running · tap to see`} onClick={() => setList('Running')} />
        <Kpi icon={AlertTriangle} label="Alerts today" value={s.activeAlerts.length} note={`${alarms} alarm${alarms === 1 ? '' : 's'} · ${warnings} warning${warnings === 1 ? '' : 's'}`} to="/alerts" />
        <Kpi icon={Clock} label="Runtime today" value={num(s.runtime, 1)} unit="h" note="Machine-hours, all plants" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:gap-5">
        <Card className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-bold sm:text-xl">Machine operating status</h2>
          <div className="my-auto flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row">
            <div className="w-full max-w-[11rem] shrink-0"><Donut total={s.total} parts={[
              { name: 'running', value: s.running, color: donutColors.ok }, { name: 'stopped', value: s.stopped, color: donutColors.bad },
              { name: 'maintenance', value: 0, color: donutColors.warn }, { name: 'offline', value: s.offline, color: donutColors.off }]} /></div>
            <ul className="w-full min-w-0 flex-1 space-y-2">
              {[['Running', 'Running', s.running, 'bg-ok'], ['Stopped', 'Stopped', s.stopped, 'bg-bad'], ['Maintenance', 'Maintenance', 0, 'bg-warn'], ['Unknown / offline', 'Offline', s.offline, 'bg-off']].map(([l, k, n, c]) => (
                <li key={l}>
                  <button type="button" onClick={() => setList(k)} aria-haspopup="dialog" className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-left text-sm transition hover:border-accent hover:bg-soft">
                    <span className={cx('h-2.5 w-2.5 rounded-full', c)} /><span className="flex-1 font-medium">{l}</span><b className="tabular">{n}</b><span className="w-10 text-right text-xs text-mute tabular">{pct(n, s.total)}%</span><ChevronRight size={16} aria-hidden className="shrink-0 text-mute" />
                  </button>
                </li>))}
            </ul>
          </div>
          <div className="mt-auto flex flex-col gap-3 rounded-2xl bg-soft p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span>{stopped ? `${stopped.name} stopped at ${stopped.since}${stopped.stopReason ? `: ${stopped.stopReason.toLowerCase()}` : ''}.` : s.total===0?'No machines registered.':s.offline>0?'Some machines are offline.':'No stopped machines reported.'}</span>
            {stopped && <Btn variant="primary" to={`/plants/${stoppedPlant.id}/machines/${stopped.id}`} className="self-start sm:self-auto">Check machines</Btn>}
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold sm:text-xl">Performance overview</h2>
            <Segmented label="Range" value={range} onChange={setRange} options={[{ value: 'today', label: 'Today' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" aria-pressed={show.prod} onClick={() => setShow((v) => ({ ...v, prod: !v.prod }))}
              className={cx('flex min-h-[40px] items-center gap-2.5 rounded-xl px-3.5 text-sm', show.prod ? 'bg-soft' : 'border border-line opacity-60')}><span className="h-3.5 w-3.5 rounded bg-brand" />Production <b className="tabular">{data ? `${num(data.totals.tonnes)} t` : '--'}</b></button>
            <button type="button" aria-pressed={show.run} onClick={() => setShow((v) => ({ ...v, run: !v.run }))}
              className={cx('flex min-h-[40px] items-center gap-2.5 rounded-xl border border-line px-3.5 text-sm', !show.run && 'opacity-60')}><span className="h-1 w-3.5 rounded bg-ink" />Runtime <b className="tabular">{data ? hours(data.totals.run) : '--'}</b></button>
          </div>
          <div className="flex min-h-[12rem] flex-1 items-center">
            {loading && !data ? <div className="py-16 text-center text-sm text-mute">Loading...</div>
              : error ? <div className="py-16 text-center text-sm text-bad">{error}</div>
              : rows.length ? <ProdChart rows={rows} showProd={show.prod} showRun={show.run} />
              : <div className="py-16 text-center text-sm text-mute">No readings for this period yet.</div>}
          </div>
          <p className="text-xs text-mute">Only measured readings are shown. Production and runtime are scaled separately.</p>
          <div className="mt-auto grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <Mini label="Peak" value={peak ? peak.key : '--'} unit={peak ? `${num(peak.tonnes)} t` : ''} />
            <Mini label="Average rate" value={avgRate ?? '--'} unit="TPH" />
            <Mini label="Top plant" value={topPlant?.name ?? '--'} unit={topPlant ? `${num(plantProduction(topPlant))} t` : ''} className="col-span-2 sm:col-span-1" />
          </div>
        </Card>
      </div>

      <section aria-labelledby="cp">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-2.5"><h2 id="cp" className="font-display text-xl font-bold sm:text-2xl">Client plants</h2><span className="text-sm text-mute">{plants.length} site{plants.length === 1 ? '' : 's'}</span></div>
          <Btn to="/plants" icon={ArrowRight}>View all</Btn>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 3xl:grid-cols-3">{plants.map((p) => <PlantSummary key={p.id} p={p} />)}</div>
      </section>

      <Modal open={list === 'plants'} onClose={() => setList(null)} title={`Plants (${plants.length})`}>
        <ul className="space-y-2.5">
          {plants.map((p) => {
            const run = p.machines.filter((m) => m.status === 'Running').length;
            return (
              <li key={p.id}>
                <Link to={`/plants/${p.id}`} onClick={() => setList(null)} className="flex items-center gap-3 rounded-2xl border border-line p-3 transition hover:border-accent hover:bg-soft">
                  <Tile icon={Factory} size="sm" />
                  <div className="min-w-0 flex-1"><div className="truncate font-semibold">{p.name}{p.client ? ` · ${p.client}` : ''}</div><div className="truncate text-xs text-mute">{[p.city, `${run}/${p.machines.length} running`].filter(Boolean).join(' · ')}</div></div>
                  <ChevronRight size={18} className="shrink-0 text-mute" aria-hidden />
                </Link>
              </li>);
          })}
          {!plants.length && <li className="py-6 text-center text-sm text-mute">No plants yet.</li>}
        </ul>
        <p className="mt-3 text-xs text-mute">Tap a plant to open its details.</p>
      </Modal>
      <Modal open={!!STATUS_TITLE[list]} onClose={() => setList(null)} title={`${STATUS_TITLE[list]} (${shownList.length})`}>
        <ul className="space-y-2.5">
          {shownList.map((m) => (
            <li key={m.id}>
              <Link to={`/plants/${m.plant.id}/machines/${m.id}`} onClick={() => setList(null)} className="flex items-center gap-3 rounded-2xl border border-line p-3 transition hover:border-accent hover:bg-soft">
                <Tile icon={HardDrive} size="sm" />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{m.name}</div><div className="truncate text-xs text-mute">{m.plant.name}{m.hz != null ? ` · ${num(m.hz, 1)} Hz` : ''}{m.tph != null ? ` · ${num(m.tph)} TPH` : ''}</div></div>
                <StatusChip status={m.status || 'Unknown'} /><ChevronRight size={18} className="shrink-0 text-mute" aria-hidden />
              </Link>
            </li>))}
          {!shownList.length && <li className="py-6 text-center text-sm text-mute">{STATUS_EMPTY[list]}</li>}
        </ul>
        <p className="mt-3 text-xs text-mute">Tap a machine to open its details.</p>
      </Modal>
    </>
  );
}
