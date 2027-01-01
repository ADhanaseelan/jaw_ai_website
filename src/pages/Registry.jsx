import { useState } from 'react';
import { Copy, HardDrive, KeyRound, Plus, Factory, Trash2 } from 'lucide-react';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { Btn, Card, ConfirmDialog, Empty, Field, Modal, PageHead, SearchInput, SectionTitle, SelectField, StatusChip, Tile } from '../components/ui';

export default function Registry() {
  useTitle('Plants & machines');
  const { plants, addPlant, addMachine, rotateKey, removePlant, removeMachine, isLive } = useApp();
  const [del, setDel] = useState(null); // {plant} or {plant, machine}
  const [q, setQ] = useState('');
  const [dlg, setDlg] = useState(null); // {type:'plant'|'machine'|'key', plantId?, machine?, key?}
  const [f, setF] = useState({ name: '', city: '', role: 'Primary', protocol: 'PLC' });
  const open = (d) => { setF({ name: '', city: '', role: 'Primary', protocol: 'PLC' }); setDlg(d); };
  const list = plants.map((p) => ({ ...p, machines: p.machines.filter((m) => !q || `${p.name} ${m.name} ${m.code}`.toLowerCase().includes(q.toLowerCase()) || p.name.toLowerCase().includes(q.toLowerCase())) }))
    .filter((p) => !q || p.machines.length || p.name.toLowerCase().includes(q.toLowerCase()));
  const submit = (e) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    if (dlg.type === 'plant') addPlant({ name: f.name.trim(), city: f.city.trim() });
    else addMachine(dlg.plantId, { name: f.name.trim(), role: f.role, protocol: f.protocol });
    setDlg(null);
  };
  return (
    <>
      <PageHead eyebrow="Administration" title="Plant management" actions={!isLive && <><Btn variant="primary" icon={Plus} onClick={() => open({ type: 'plant' })}>Add plant</Btn>
        <Btn icon={Plus} onClick={() => plants[0] && open({ type: 'machine', plantId: plants[0].id })} disabled={!plants.length}>Add machine</Btn></>} />
      {isLive && <p className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn">This server hosts one plant and one machine, set in its .env file. Adding plants and machines here needs a server update, so this page is read-only for now.</p>}
      <Card>
        <SectionTitle title="Register plants & machines" right={<Tile icon={Factory} size="sm" />} />
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-lg font-bold">Registered plants <span className="font-sans text-sm font-normal text-mute">({plants.length})</span></h3>
          <SearchInput className="sm:max-w-sm" placeholder="Search plants or machines" aria-label="Search plants or machines" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="mt-4 space-y-4">
          {list.map((p) => (
            <div key={p.id} className="rounded-2xl border border-line p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand font-display font-bold text-on-brand">{'P' + (p.name.match(/\d+/)?.[0] ?? p.name[0])}</span>
                <div className="min-w-0 flex-1"><div className="truncate font-bold">{p.name}</div><div className="truncate text-sm text-mute">{[p.code, p.city].filter(Boolean).join(' · ')}</div></div>
                {!isLive && <Btn icon={Plus} onClick={() => open({ type: 'machine', plantId: p.id })}>Add machine</Btn>}
                {!isLive && <Btn icon={Trash2} className="!text-bad" aria-label={`Delete ${p.name}`} onClick={() => setDel({ plant: p })}>Delete</Btn>}
              </div>
              <ul className="mt-3 space-y-2">
                {p.machines.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-bg px-3.5 py-3">
                    <Tile icon={HardDrive} size="sm" />
                    <div className="min-w-[9rem] flex-1"><div className="font-semibold">{m.name}</div><div className="text-sm text-mute">{[m.code, m.protocol, m.role].filter(Boolean).join(' · ')}</div></div>
                    <StatusChip status={m.status} />
                    {!isLive && <Btn icon={KeyRound} onClick={() => open({ type: 'key', machine: m, key: rotateKey(m.id) })}>Rotate key</Btn>}
                    {!isLive && <Btn icon={Trash2} className="!text-bad" aria-label={`Delete ${m.name}`} onClick={() => setDel({ plant: p, machine: m })}>Delete</Btn>}
                  </li>))}
                {!p.machines.length && <li className="px-1 py-2 text-sm text-mute">No registered machines.</li>}
              </ul>
            </div>))}
          {!list.length && <Empty icon={Factory} title="Nothing found" />}
        </div>
      </Card>

      <Modal open={dlg?.type === 'plant' || dlg?.type === 'machine'} onClose={() => setDlg(null)} title={dlg?.type === 'plant' ? 'Add plant' : 'Add machine'}>
        <form onSubmit={submit} className="space-y-4">
          <Field label={dlg?.type === 'plant' ? 'Plant name' : 'Machine name'} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
          {dlg?.type === 'plant' ? <Field label="City" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} placeholder="Erode, TN" /> : (
            <>
              <SelectField label="Plant" value={dlg?.plantId} onChange={(e) => setDlg({ ...dlg, plantId: e.target.value })} options={plants.map((p) => ({ value: p.id, label: p.name }))} />
              <div className="grid grid-cols-2 gap-3">
                <SelectField label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} options={['Primary', 'Secondary']} />
                <SelectField label="Connection" value={f.protocol} onChange={(e) => setF({ ...f, protocol: e.target.value })} options={['PLC', 'API']} />
              </div>
            </>)}
          <div className="flex justify-end gap-2.5 pt-2"><Btn onClick={() => setDlg(null)}>Cancel</Btn><Btn variant="primary" type="submit">Save</Btn></div>
        </form>
      </Modal>
      <Modal open={dlg?.type === 'key'} onClose={() => setDlg(null)} title="New machine key">
        <p className="text-sm text-mute">New key for <b className="text-ink">{dlg?.machine?.name}</b>. Copy it now, it is not shown again. (Demo key, it does not connect to a real machine.)</p>
        <code className="mt-3 block break-all rounded-xl bg-bg p-3 text-xs">{dlg?.key}</code>
        <div className="mt-4 flex justify-end gap-2.5"><Btn icon={Copy} onClick={() => navigator.clipboard?.writeText(dlg.key)}>Copy</Btn><Btn variant="primary" onClick={() => setDlg(null)}>Done</Btn></div>
      </Modal>
      <ConfirmDialog open={!!del} title={del?.machine ? 'Delete machine' : 'Delete plant'}
        message={del?.machine ? `Delete the machine "${del.machine.name}" from ${del.plant.name}?` : `Delete the plant "${del?.plant.name}" and all its ${del?.plant.machines.length || 0} machine(s)?`}
        onClose={() => setDel(null)} onConfirm={() => { if (del.machine) removeMachine(del.plant.id, del.machine.id); else removePlant(del.plant.id); setDel(null); }} />
    </>
  );
}
