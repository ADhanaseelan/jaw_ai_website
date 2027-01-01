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

function Hero({ s, target }) {
  const percent = pct(s.production, target);
  return (
    <section className="relative overflow-hidden rounded-3xl bg-brand p-5 text-on-brand sm:p-7 xl:p-8" aria-label="Today's production">
      <svg viewBox="0 0 360 240" className="pointer-events-none absolute -bottom-2 right-0 hidden w-[42%] max-w-md opacity-90 sm:block" aria-hidden>
        <polygon points="360,240 360,70 292,48 236,104 250,170 300,240" fill="#FFCE3F" /><polygon points="236,104 292,48 250,20 190,60" fill="#FFE895" />
        <polygon points="250,170 236,104 190,60 150,128 196,190" fill="#FFE07A" /><polygon points="196,190 150,128 96,170 120,240 220,240" fill="#FFCE3F" />
        <polygon points="96,170 54,212 70,240 120,240" fill="#FFE895" />
      </svg>
      <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 md:max-w-[62%]">
          <div className="text-[11px] font-bold uppercase tracking-[.16em]">Factory live / overview</div>
          <h1 className="mt-1.5 font-display text-3xl font-bold leading-tight sm:text-4xl xl:text-[2.6rem]">Operations overview</h1>
          <p className="mt-1 text-sm sm:text-base">Monitor your plants and machines in one workspace.</p>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-3"><span className="font-display text-5xl font-bold leading-none tabular sm:text-6xl xl:text-7xl">{num(s.production)}</span><span className="text-lg font-semibold">t produced today</span></div>
          <div className="mt-3 flex max-w-md items-center gap-3 text-sm">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F0BE2E]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-[#17140A]" style={{ width: `${percent}%` }} /></div>
            <b>{percent}%</b><span>of {num(target)} t</span>
          </div>
        </div>
        <Link to="/plants" className="relative inline-flex min-h-[48px] items-center justify-center gap-2 self-start rounded-2xl bg-[#17140A] px-6 py-3 font-semibold text-[#FFDB5C] hover:opacity-90 md:self-end">View plants <ArrowRight size={18} aria-hidden /></Link>
      </div>
    </section>
  );
}

export default function Dashboard() {
  useTitle('Dashboard');
  const { plants, alerts, link, isLive } = useApp();
  const s = summarize(plants, alerts);
  const [range, setRange] = useState('today');
  const [show, setShow] = useState({ prod: true, run: true });
  const { data, loading, error } = useSeries(range);
  const [list, setList] = useState(null); // 'plants' | 'running'
  const runningList = plants.flatMap((p) => p.machines.filter((m) => m.status === 'Running').map((m) => ({ ...m, plant: p })));
  const stopped = s.machines.find((m) => m.status === 'Stopped');
  const stoppedPlant = stopped && plants.find((p) => p.machines.includes(stopped));
  const warnings = s.activeAlerts.filter((a) => a.level === 'Warning').length;
  const alarms = s.activeAlerts.length - warnings;

  const rows = data?.rows || [];
  const peak = rows.reduce((b, r) => (r.tonnes > (b?.tonnes ?? -1) ? r : b), null);
  const avgRate = data && data.totals.run > 0 ? Math.round(data.totals.tonnes / data.totals.run) : null;
  const topPlant = [...plants].sort((a, b) => b.machines.reduce((x, m) => x + (m.production || 0), 0) - a.machines.reduce((x, m) => x + (m.production || 0), 0))[0];

  if (isLive && !plants.length) {
    return <Card className="py-16 text-center"><div className="font-display text-xl font-bold">{link.error ? 'Waiting for the server' : 'Loading live data...'}</div><p className="mt-2 text-sm text-mute">{link.error || 'Connecting to the server.'}</p></Card>;
  }

  return (
    <>
      <Hero s={s} target={s.target} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi icon={Factory} label="Total plants" value={plants.length} note="Tap to see plants" onClick={() => setList('plants')} />
        <Kpi icon={Activity} label="Running machines" value={`${s.running} / ${s.total}`} note={`${s.stopped + s.offline} not running · tap to see`} onClick={() => setList('running')} />
        <Kpi icon={AlertTriangle} label="Active alerts" value={s.activeAlerts.length} note={`${alarms} alarm${alarms === 1 ? '' : 's'} · ${warnings} warning${warnings === 1 ? '' : 's'}`} to="/alerts" />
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
              {[['Running', s.running, 'bg-ok'], ['Stopped', s.stopped, 'bg-bad'], ['Maintenance', 0, 'bg-warn'], ['Unknown / offline', s.offline, 'bg-off']].map(([l, n, c]) => (
                <li key={l} className="flex items-center gap-3 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm">
                  <span className={cx('h-2.5 w-2.5 rounded-full', c)} /><span className="flex-1 font-medium">{l}</span><b className="tabular">{n}</b><span className="w-10 text-right text-xs text-mute tabular">{pct(n, s.total)}%</span>
                </li>))}
            </ul>
          </div>
          <div className="mt-auto flex flex-col gap-3 rounded-2xl bg-soft p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span>{stopped ? `${stopped.name} stopped at ${stopped.since}${stopped.stopReason ? `: ${stopped.stopReason.toLowerCase()}` : ''}.` : 'All machines are running normally.'}</span>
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
            <Mini label="Peak" value={peak ? peak.key : '--'} unit={peak ? `${peak.tonnes} t` : ''} />
            <Mini label="Average rate" value={avgRate ?? '--'} unit="TPH" />
            <Mini label="Top plant" value={topPlant?.name ?? '--'} unit={topPlant ? `${num(topPlant.machines.reduce((a, m) => a + (m.production || 0), 0))} t` : ''} className="col-span-2 sm:col-span-1" />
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
      <Modal open={list === 'running'} onClose={() => setList(null)} title={`Running machines (${runningList.length})`}>
        <ul className="space-y-2.5">
          {runningList.map((m) => (
            <li key={m.id}>
              <Link to={`/plants/${m.plant.id}/machines/${m.id}`} onClick={() => setList(null)} className="flex items-center gap-3 rounded-2xl border border-line p-3 transition hover:border-accent hover:bg-soft">
                <Tile icon={HardDrive} size="sm" />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{m.name}</div><div className="truncate text-xs text-mute">{m.plant.name}{m.hz != null ? ` · ${num(m.hz, 1)} Hz` : ''}{m.tph != null ? ` · ${num(m.tph)} TPH` : ''}</div></div>
                <StatusChip status="Running" /><ChevronRight size={18} className="shrink-0 text-mute" aria-hidden />
              </Link>
            </li>))}
          {!runningList.length && <li className="py-6 text-center text-sm text-mute">No machine is running right now.</li>}
        </ul>
        <p className="mt-3 text-xs text-mute">Tap a machine to open its details.</p>
      </Modal>
    </>
  );
}
