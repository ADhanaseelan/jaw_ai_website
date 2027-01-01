import { useMemo, useState } from 'react';
import { Download, HardDrive, Share2, SlidersHorizontal } from 'lucide-react';
import { summarize, useApp } from '../lib/store';
import { useSeries, useTitle } from '../lib/hooks';
import { hours, num } from '../lib/format';
import { Btn, Card, Empty, PageHead, Row, SectionTitle, Segmented, Select, StatusChip, Tile, cx } from '../components/ui';
import { ProdChart } from '../components/charts';

const MODES = [{ value: 'plant', label: 'Plant-wise' }, { value: 'machine', label: 'Machine-wise' }, { value: 'custom', label: 'Custom' }];
const ORDERS = [{ value: 'pm', label: 'Plant → Machine' }, { value: 'mp', label: 'Machine → Plant' }];
const Stat = ({ label, value, note }) => (
  <Card className="!p-4"><div className="text-sm text-mute">{label}</div><div className="mt-1 font-display text-3xl font-bold tabular">{value}</div><div className="mt-1.5 text-xs text-mute">{note}</div></Card>
);
const dateCls = 'min-h-[44px] w-full rounded-xl border border-line bg-bg px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none sm:min-h-[40px]';
const addDays = (iso, n) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + n * 864e5).toISOString().slice(0, 10);

export default function Reports() {
  useTitle('Reports');
  const { plants, alerts, reasons, now } = useApp();
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [period, setPeriod] = useState({ from: today, to: today }); // applied dates
  const [mode, setMode] = useState('plant');
  const [order, setOrder] = useState('pm');
  const [plantId, setPlantId] = useState('all');
  const [machineId, setMachineId] = useState('all');
  const [notice, setNotice] = useState('');
  const [dateErr, setDateErr] = useState('');
  const scopedPlant = plantId !== 'all' ? plantId : machineId !== 'all' ? plants.find(p=>p.machines.some(m=>m.id===machineId))?.id : null;
  const { data, loading, error } = useSeries(period,{plantId:scopedPlant,machineId:machineId==='all'?null:machineId});

  const allMachines = plants.flatMap((p) => p.machines.map((m) => ({ ...m, plantId: p.id, plantName: p.name })));
  const usePlant = mode === 'plant' || mode === 'custom';
  const useMachine = mode === 'machine' || mode === 'custom';
  // Custom: the two lists narrow each other.
  const machineOptions = allMachines.filter((m) => !(mode === 'custom' && plantId !== 'all') || m.plantId === plantId);
  const plantOptions = plants.filter((p) => !(mode === 'custom' && machineId !== 'all') || p.machines.some((m) => m.id === machineId));
  const shown = plants
    .filter((p) => !usePlant || plantId === 'all' || p.id === plantId)
    .map((p) => ({ ...p, machines: p.machines.filter((m) => !useMachine || machineId === 'all' || m.id === machineId) }))
    .filter((p) => p.machines.length || (!useMachine || machineId === 'all'));
  const shownNames = new Set(shown.flatMap((p) => p.machines.map((m) => m.name)));
  const shownAlerts = alerts.filter((a) => shownNames.has(a.machine));
  const s = summarize(shown, shownAlerts);
  const isToday = period.from === today && period.to === today;
  // Only backend report totals are valid for a historical range; never extrapolate from today's telemetry.
  const rangeTonnes = data?.totals?.tonnes ?? null;
  const label = isToday ? 'Today' : period.from === period.to ? period.from : `${period.from} to ${period.to}`;
  const grouped = mode === 'plant' || (mode === 'custom' && order === 'pm');
  const modeLabel = mode === 'plant' ? 'Plant-wise' : mode === 'machine' ? 'Machine-wise' : `Custom: ${order === 'pm' ? 'Plant to machine' : 'Machine to plant'}`;
  const plantLabel = usePlant ? (plantId === 'all' ? 'All plants' : plants.find((p) => p.id === plantId)?.name) : null;
  const machineLabel = useMachine ? (machineId === 'all' ? 'All machines' : allMachines.find((m) => m.id === machineId)?.name) : null;

  const apply = () => {
    if (!from || !to) return setDateErr('Choose both dates.');
    if (from > to) return setDateErr('From date must not be after the To date.');
    if (to > today) return setDateErr('The To date cannot be in the future.');
    if ((new Date(to) - new Date(from)) / 864e5 > 92) return setDateErr('Choose a range of up to 3 months.');
    setDateErr(''); setPeriod({ from, to });
  };
  const quick = (days) => { const f = addDays(today, -(days - 1)); setFrom(f); setTo(today); setDateErr(''); setPeriod({ from: f, to: today }); };
  const reset = () => { setFrom(today); setTo(today); setPeriod({ from: today, to: today }); setMode('plant'); setOrder('pm'); setPlantId('all'); setMachineId('all'); setDateErr(''); };

  const csv = useMemo(() => {
    if (!data) return '';
    return ['Period,Production (t),Runtime (h),Downtime (h)', ...data.rows.map((r) => `${r.full || r.key},${r.tonnes??''},${r.run??''},${r.down??''}`)].join('\n');
  }, [data]);
  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `jaw-ai-report-${period.from}_${period.to}.csv` });
    a.click(); URL.revokeObjectURL(url);
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Jaw AI report', url: location.href });
      else { await navigator.clipboard.writeText(location.href); setNotice('Link copied.'); setTimeout(() => setNotice(''), 2500); }
    } catch { /* cancelled */ }
  };

  const plantSel = (
    <label className="block min-w-0 text-sm font-medium">Plant
      <Select className="mt-1.5" aria-label="Plant" value={plantId} onChange={(e) => { setPlantId(e.target.value); setMachineId('all'); }} options={[{ value: 'all', label: 'All plants' }, ...plantOptions.map((p) => ({ value: p.id, label: p.name }))]} />
    </label>);
  const machineSel = (
    <label className="block min-w-0 text-sm font-medium">{mode === 'machine' ? 'Machine / type' : 'Machine'}
      <Select className="mt-1.5" aria-label="Machine" value={machineId} onChange={(e) => { setMachineId(e.target.value); if (mode === 'custom') setPlantId('all'); }} options={[{ value: 'all', label: 'All machines' }, ...machineOptions.map((m) => ({ value: m.id, label: plants.length > 1 ? `${m.name} · ${m.plantName}` : m.name }))]} />
    </label>);

  const MachineCard = ({ m, plantName }) => (
    <div className="min-w-0 rounded-2xl border border-line bg-bg p-3.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><Tile icon={HardDrive} size="sm" /><div className="min-w-[7rem] flex-1"><div className="font-semibold leading-tight">{m.name}</div><div className="text-xs text-mute">{[plantName, m.role].filter(Boolean).join(' · ')}</div></div><StatusChip status={m.status} /></div>
      <dl className="mt-2">
        <Row label="Runtime">{isToday?hours(m.runtime):'See historical report above'}</Row><Row label="Downtime">{isToday?hours(m.downtime):'—'}</Row>
        <Row label="Production">{isToday?(m.production==null?'No data':num(m.production)+' t'):'See historical report above'}</Row><Row label="Alerts">{isToday?m.alerts:'—'}</Row>
      </dl>
    </div>);

  return (
    <>
      <PageHead eyebrow="Production reports" title="Reports"
        actions={<><Btn variant="primary" icon={Download} onClick={() => window.print()} title="Opens the print dialog. Choose Save as PDF.">Download PDF</Btn><Btn icon={Share2} onClick={share}>Share PDF</Btn><Btn onClick={downloadCsv} disabled={!data}>CSV</Btn></>} />
      {notice && <p role="status" className="no-print rounded-xl bg-ok-bg px-4 py-2 text-sm text-ok">{notice}</p>}

      <Card className="no-print">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3"><SlidersHorizontal size={22} className="text-mute" aria-hidden /><h2 className="font-display text-lg font-semibold sm:text-xl">Report filters</h2></div>
          <Btn onClick={reset}>Reset</Btn>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block min-w-0 text-sm font-medium">From date<input type="date" className={cx(dateCls, 'mt-1.5')} value={from} max={today} onChange={(e) => setFrom(e.target.value)} /></label>
              <label className="block min-w-0 text-sm font-medium">To date<input type="date" className={cx(dateCls, 'mt-1.5')} value={to} max={today} onChange={(e) => setTo(e.target.value)} /></label>
            </div>
            {dateErr && <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-sm text-bad">{dateErr}</p>}
            <div className="flex flex-wrap gap-2">
              <Btn className="flex-1" onClick={apply}>Apply date range</Btn>
              <Btn onClick={() => quick(1)}>Today</Btn><Btn onClick={() => quick(7)}>7 days</Btn><Btn onClick={() => quick(30)}>30 days</Btn>
            </div>
          </div>
          <div className="space-y-3">
            <Segmented label="Report type" value={mode} onChange={(v) => { setMode(v); setPlantId('all'); setMachineId('all'); }} options={MODES} />
            {mode === 'custom' && <Segmented label="Order" value={order} onChange={setOrder} options={ORDERS} />}
            {mode === 'plant' && plantSel}
            {mode === 'machine' && machineSel}
            {mode === 'custom' && <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{order === 'pm' ? <>{plantSel}{machineSel}</> : <>{machineSel}{plantSel}</>}</div>}
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-sm text-mute">
        <span>{[modeLabel, plantLabel, machineLabel, label].filter(Boolean).join(' · ')}</span>
        <b className="text-ink">{s.total} machine{s.total === 1 ? '' : 's'}</b>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        <Stat label="Plants" value={shown.length} note="Registered sites" />
        <Stat label="Running machines" value={`${s.running} / ${s.total}`} note={`${s.total - s.running} not running`} />
        <Stat label="Machine production" value={`${num(rangeTonnes)} t`} note={`${s.machines.length} readings`} />
        <Stat label="Alerts" value={shownAlerts.length} note={`${shownAlerts.filter((a) => a.level === 'Alarm').length} alarms · ${shownAlerts.filter((a) => a.level === 'Warning').length} warnings`} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] xl:gap-5">
        <Card>
          <SectionTitle title="Production and runtime" sub={label} />
          <div className="mt-3 min-h-[10rem]">
            {loading && !data ? <div className="py-12 text-center text-sm text-mute">Loading...</div> : error ? <div className="py-12 text-center text-sm text-bad">{error}</div>
              : data?.rows.length ? <ProdChart rows={data.rows} /> : <div className="py-12 text-center text-sm text-mute">No readings for this period.</div>}
          </div>
        </Card>
        <Card>
          <SectionTitle title="Why machines stopped" sub="Share of downtime" />
          <ul className="mt-4 space-y-3.5">
            {reasons.map(([name, v]) => (
              <li key={name}><div className="mb-1.5 flex justify-between text-sm"><span>{name}</span><b className="tabular">{v}%</b></div><div className="h-2.5 overflow-hidden rounded-full bg-track"><div className="h-full rounded-full bg-brand" style={{ width: `${v}%` }} /></div></li>))}
            {!reasons.length && <li className="text-sm text-mute">No stops recorded.</li>}
          </ul>
        </Card>
      </div>

      <Card>
        <SectionTitle title={grouped ? 'Plant reports' : 'Machine reports'} sub={grouped ? 'Machine-wise summary' : 'Plant shown under each machine'} right={<Tile icon={HardDrive} size="sm" />} />
        <div className="mt-4 space-y-4">
          {grouped ? shown.map((p) => (
            <div key={p.id} className="rounded-2xl border border-line p-3.5 sm:p-4">
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3"><h3 className="font-display text-lg font-bold">{p.name}</h3><span className="text-sm text-mute">{p.city}</span></div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                {p.machines.map((m) => <MachineCard key={m.id} m={m} />)}
                {!p.machines.length && <p className="text-sm text-mute">No machines.</p>}
              </div>
            </div>)) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {shown.flatMap((p) => p.machines.map((m) => <MachineCard key={m.id} m={m} plantName={p.name} />))}
            </div>)}
          {!shown.some((p) => p.machines.length) && !shown.length && <Empty title="Nothing matches these filters" />}
        </div>
      </Card>

      {data && (
        <Card>
          <SectionTitle title={data.unit === 'hour' ? 'Hour by hour' : 'Day by day'} />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[18rem] text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-mute"><th className="py-2 font-medium">{data.unit === 'hour' ? 'Hour' : 'Day'}</th><th className="py-2 text-right font-medium">Prod<span className="hidden sm:inline">uction</span></th><th className="py-2 text-right font-medium">Run<span className="hidden sm:inline">time</span></th><th className="py-2 text-right font-medium">Down<span className="hidden sm:inline">time</span></th></tr></thead>
              <tbody>{data.rows.map((r, i) => (
                <tr key={r.key + i} className="border-b border-line last:border-0"><td className="py-2.5 font-medium">{r.full || r.key}</td><td className="py-2.5 text-right tabular">{num(r.tonnes)} t</td><td className="py-2.5 text-right tabular">{num(r.run, 1)} h</td><td className="py-2.5 text-right tabular">{num(r.down, 1)} h</td></tr>))}</tbody>
              <tfoot><tr className="font-semibold"><td className="py-3">Total</td><td className="py-3 text-right tabular">{num(data.totals.tonnes)} t</td><td className="py-3 text-right tabular">{num(data.totals.run, 1)} h</td><td className="py-3 text-right tabular">{num(data.totals.down, 1)} h</td></tr></tfoot>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}
