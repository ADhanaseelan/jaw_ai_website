import { useMemo, useState } from 'react';
import { Bell } from 'lucide-react';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { Card, Empty, Mini, PageHead, SearchInput, Segmented, Select, StatusChip } from '../components/ui';

export default function Alerts() {
  useTitle('Alerts');
  const { alerts, plants } = useApp();
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('all');
  const [plant, setPlant] = useState('all');
  const [activeOnly, setActiveOnly] = useState(false);
  const list = useMemo(() => alerts.filter((a) =>
    (level === 'all' || a.level === level) && (plant === 'all' || a.plant === plant) && (!activeOnly || a.active)
    && `${a.text} ${a.machine} ${a.plant}`.toLowerCase().includes(q.toLowerCase())), [alerts, q, level, plant, activeOnly]);
  const count = (f) => alerts.filter(f).length;
  return (
    <>
      <PageHead eyebrow="Monitoring" title="Alerts" sub="Alarms and warnings from all machines, newest first." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Mini label="Active now" value={count((a) => a.active)} /><Mini label="Alarms today" value={count((a) => a.level === 'Alarm')} />
        <Mini label="Warnings today" value={count((a) => a.level === 'Warning')} /><Mini label="Total today" value={alerts.length} />
      </div>
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <SearchInput className="lg:max-w-sm lg:flex-1" placeholder="Search alerts" aria-label="Search alerts" value={q} onChange={(e) => setQ(e.target.value)} />
        <Segmented label="Level" value={level} onChange={setLevel} options={[{ value: 'all', label: 'All' }, { value: 'Alarm', label: 'Alarms' }, { value: 'Warning', label: 'Warnings' }]} />
        <Select aria-label="Plant" value={plant} onChange={(e) => setPlant(e.target.value)} className="lg:w-48" options={[{ value: 'all', label: 'All plants' }, ...plants.map((p) => ({ value: p.name, label: p.name }))]} />
        <label className="flex min-h-[44px] items-center gap-2.5 text-sm"><input type="checkbox" className="h-5 w-5 accent-[#FFDB5C]" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />Active only</label>
      </div>
      <Card className="!p-0">
        {list.length ? (
          <ul className="divide-y divide-line">
            {list.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3.5 sm:px-5">
                <span className="w-12 shrink-0 font-display text-base font-bold tabular">{a.time}</span>
                <StatusChip status={a.level} />
                <div className="min-w-[10rem] flex-1"><div className="font-medium">{a.text}</div><div className="text-sm text-mute">{a.plant} · {a.machine}</div></div>
                {a.active && <span className="rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-on-brand">Active</span>}
              </li>))}
          </ul>
        ) : <div className="p-4"><Empty icon={Bell} title="No alerts match" text="Change the filters to see more." /></div>}
      </Card>
    </>
  );
}
