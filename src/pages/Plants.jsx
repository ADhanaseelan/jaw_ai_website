import { useMemo, useState } from 'react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import { summarize, useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { plantState } from '../lib/derive';
import { num } from '../lib/format';
import { Btn, Empty, Mini, PageHead, SearchInput, Select } from '../components/ui';
import { PlantCard } from '../components/PlantCards';
import { Factory } from 'lucide-react';

export default function Plants() {
  useTitle('Client plants');
  const { plants, alerts, isAdmin, isLive } = useApp();
  const s = summarize(plants, alerts);
  const [q, setQ] = useState('');
  const [state, setState] = useState('All');
  const list = useMemo(() => plants.filter((p) => (state === 'All' || plantState(p) === state) && `${p.name} ${p.city}`.toLowerCase().includes(q.toLowerCase())), [plants, q, state]);
  return (
    <>
      <PageHead eyebrow="Client directory" title="Client plants" sub={`${plants.length} site${plants.length === 1 ? '' : 's'} · ${s.total} machine${s.total === 1 ? '' : 's'} · ${s.running} running`}
        actions={isAdmin && !isLive && <><Btn to="/registry">Manage plants</Btn><Btn to="/registry" variant="primary" icon={Plus}>Add plant</Btn></>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Mini label="Total plants" value={plants.length} /><Mini label="Machines" value={s.total} /><Mini label="Running" value={`${s.running} / ${s.total}`} /><Mini label="Production today" value={num(s.production)} unit="t" />
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <SearchInput className="sm:flex-1" placeholder="Search plants" aria-label="Search plants" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex items-center gap-2"><SlidersHorizontal size={18} className="hidden text-mute sm:block" aria-hidden />
          <Select aria-label="Filter by state" value={state} onChange={(e) => setState(e.target.value)} options={['All', 'Live', 'Needs attention', 'Offline']} className="sm:w-48" /></div>
      </div>
      {list.length ? <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 3xl:grid-cols-3">{list.map((p) => <PlantCard key={p.id} p={p} />)}</div>
        : <Empty icon={Factory} title="No plants found" text="Try a different search or filter." />}
    </>
  );
}
