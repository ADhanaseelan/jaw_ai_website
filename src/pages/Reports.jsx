import { useMemo, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { summarize, useApp } from '../lib/store';
import { useSeries, useTitle } from '../lib/hooks';
import { hours, num } from '../lib/format';
import { Btn, Card, Chip, Empty, PageHead, Row, SectionTitle, Segmented, Select, StatusChip, Tile, cx } from '../components/ui';
import { ProdChart } from '../components/charts';
import { HardDrive } from 'lucide-react';

const RANGES = [{ value: 'today', label: 'Today' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }];
const Stat = ({ label, value, note }) => (
  <Card className="!p-4"><div className="text-sm text-mute">{label}</div><div className="mt-1 font-display text-3xl font-bold tabular">{value}</div><div className="mt-1.5 text-xs text-mute">{note}</div></Card>
);

export default function Reports() {
  useTitle('Reports');
  const { plants, alerts, reasons } = useApp();
  const [range, setRange] = useState('today');
  const [plantId, setPlantId] = useState('all');
  const [notice, setNotice] = useState('');
  const { data, loading, error } = useSeries(range);
  const shown = plantId === 'all' ? plants : plants.filter((p) => p.id === plantId);
  const s = summarize(shown, alerts);
  const todayTotal = summarize(plants, alerts).production || 1;
  // Machine numbers are for today; week / month scale them by the server's range total.
  const factor = data && range !== 'today' ? data.totals.tonnes / todayTotal : 1;
  const rangeTonnes = Math.round(s.production * factor);
  const label = { today: 'Today', week: 'Last 7 days', month: 'Last 30 days' }[range];

  const csv = useMemo(() => {
    if (!data) return '';
    return ['Period,Production (t),Runtime (h),Downtime (h)', ...data.rows.map((r) => `${r.full || r.key},${r.tonnes},${r.run},${r.down}`)].join('\n');
  }, [data]);
  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `jaw-ai-report-${range}.csv` });
    a.click(); URL.revokeObjectURL(url);
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'Jaw AI report', url: location.href });
      else { await navigator.clipboard.writeText(location.href); setNotice('Link copied.'); setTimeout(() => setNotice(''), 2500); }
    } catch { /* cancelled */ }
  };

  return (
    <>
      <PageHead eyebrow="Production reports" title="Reports" sub={`Plant-wise · ${plantId === 'all' ? 'All plants' : shown[0]?.name} · ${label} · ${s.total} machine${s.total === 1 ? '' : 's'}`}
        actions={<><Btn variant="primary" icon={Download} onClick={() => window.print()} title="Opens the print dialog. Choose Save as PDF.">Download PDF</Btn><Btn icon={Share2} onClick={share}>Share</Btn><Btn onClick={downloadCsv} disabled={!data}>CSV</Btn></>} />
      {notice && <p role="status" className="no-print rounded-xl bg-ok-bg px-4 py-2 text-sm text-ok">{notice}</p>}
      <div className="no-print flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <Segmented label="Range" value={range} onChange={setRange} options={RANGES} />
        <Select aria-label="Plant" value={plantId} onChange={(e) => setPlantId(e.target.value)} className="sm:w-56" options={[{ value: 'all', label: 'All plants' }, ...plants.map((p) => ({ value: p.id, label: p.name }))]} />
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        <Stat label="Plants" value={shown.length} note="Registered sites" />
        <Stat label="Running machines" value={`${s.running} / ${s.total}`} note={`${s.total - s.running} not running`} />
        <Stat label="Machine production" value={`${num(rangeTonnes)} t`} note={`${s.machines.length} readings`} />
        <Stat label="Alerts" value={alerts.length} note={`${alerts.filter((a) => a.level === 'Alarm').length} alarms · ${alerts.filter((a) => a.level === 'Warning').length} warnings`} />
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
        <SectionTitle title="Plant reports" sub="Machine-wise summary" right={<Tile icon={HardDrive} size="sm" />} />
        <div className="mt-4 space-y-4">
          {shown.map((p) => (
            <div key={p.id} className="rounded-2xl border border-line p-3.5 sm:p-4">
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3"><h3 className="font-display text-lg font-bold">{p.name}</h3><span className="text-sm text-mute">{p.city}</span></div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                {p.machines.map((m) => (
                  <div key={m.id} className="min-w-0 rounded-2xl border border-line bg-bg p-3.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><Tile icon={HardDrive} size="sm" /><div className="min-w-[7rem] flex-1"><div className="font-semibold leading-tight">{m.name}</div><div className="text-xs text-mute">{m.role}</div></div><StatusChip status={m.status} /></div>
                    <dl className="mt-2">
                      <Row label="Runtime">{hours(m.runtime * factor)}</Row><Row label="Downtime">{hours(m.downtime * factor)}</Row>
                      <Row label="Production">{num(m.production * factor)} t</Row><Row label="Alerts">{Math.ceil(m.alerts * (range === 'today' ? 1 : factor / 2))}</Row>
                    </dl>
                  </div>))}
                {!p.machines.length && <p className="text-sm text-mute">No machines.</p>}
              </div>
            </div>))}
          {!shown.length && <Empty title="No plants" />}
        </div>
      </Card>

      {data && (
        <Card>
          <SectionTitle title={range === 'today' ? 'Hour by hour' : 'Day by day'} />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[18rem] text-sm">
              <thead><tr className="border-b border-line text-left text-xs text-mute"><th className="py-2 font-medium">{range === 'today' ? 'Hour' : 'Day'}</th><th className="py-2 text-right font-medium">Prod<span className="hidden sm:inline">uction</span></th><th className="py-2 text-right font-medium">Run<span className="hidden sm:inline">time</span></th><th className="py-2 text-right font-medium">Down<span className="hidden sm:inline">time</span></th></tr></thead>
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
