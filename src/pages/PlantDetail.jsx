import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, HardDrive, MapPin, Plus } from 'lucide-react';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { fmtHz, fmtTph, plantState, plantTotals } from '../lib/derive';
import { num } from '../lib/format';
import { Btn, Card, Empty, Mini, PageHead, SectionTitle, StatusChip, Tile } from '../components/ui';

export default function PlantDetail() {
  const { pid } = useParams();
  const { plants, isAdmin, isLive } = useApp();
  const p = plants.find((x) => x.id === pid);
  useTitle(p?.name || 'Plant');
  if (!p) return <><Btn to="/plants" icon={ArrowLeft}>All plants</Btn><Empty title="Plant not found" text="It may have been removed." /></>;
  const t = plantTotals(p);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Btn to="/plants" icon={ArrowLeft}>All plants</Btn>
        {isAdmin && !isLive && <div className="flex gap-2"><Btn to="/registry">Manage plants</Btn><Btn to="/registry" variant="primary" icon={Plus}>Add plant</Btn></div>}
      </div>
      <PageHead eyebrow="Plant" title={p.name} />
      <Card className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4 lg:w-[22rem]">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand font-display text-2xl font-bold text-on-brand sm:h-[4.5rem] sm:w-[4.5rem]">{'P' + (p.name.match(/\d+/)?.[0] ?? p.name[0])}</span>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-display text-xl font-bold">{p.name}</span><StatusChip status={plantState(p)} /></div>
            <div className="mt-1 flex items-center gap-1.5 text-sm text-mute"><MapPin size={15} aria-hidden />{p.city || 'Location not set'} · Gateway {p.gateway?.toLowerCase()}</div></div>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-2.5 md:grid-cols-4">
          <Mini label="Running" value={`${t.running} / ${t.total}`} /><Mini label="Production" value={num(t.production)} unit="t" /><Mini label="Target" value={t.percent} unit="%" /><Mini label="Alerts" value={t.alerts} />
        </div>
      </Card>
      <Card>
        <SectionTitle title="Machine list" sub={`${p.machines.length} machine${p.machines.length === 1 ? '' : 's'} in this plant`} right={<Tile icon={HardDrive} size="sm" />} />
        <ul className="mt-4 space-y-2.5">
          {p.machines.map((m) => (
            <li key={m.id}>
              <Link to={`/plants/${p.id}/machines/${m.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-bg p-3.5 hover:border-accent sm:p-4">
                <Tile icon={HardDrive} />
                <div className="min-w-[9rem] flex-1"><div className="font-semibold">{m.name}</div><div className="text-sm text-mute">{m.role}</div></div>
                <dl className="order-last grid w-full grid-cols-3 gap-2 text-sm md:order-none md:flex md:w-auto md:gap-6">
                  {[['Frequency', fmtHz(m.hz)], ['Rate', fmtTph(m.tph)], ['Production', `${num(m.production)} t`]].map(([k, v]) => <div key={k}><dt className="text-xs text-mute">{k}</dt><dd className="font-semibold tabular">{v}</dd></div>)}
                </dl>
                <StatusChip status={m.status} /><ChevronRight size={18} className="text-mute" aria-hidden />
              </Link>
            </li>))}
          {!p.machines.length && <li><Empty icon={HardDrive} title="No machines yet" text="Register a machine in Plants & machines." /></li>}
        </ul>
      </Card>
    </>
  );
}
