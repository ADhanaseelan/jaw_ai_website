import { useEffect, useState } from 'react';
import { Check, Copy, HardDrive, Info, KeyRound, Pencil, Plus, Factory, Trash2, X, AlertCircle } from 'lucide-react';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { Avatar, Btn, Card, ConfirmDialog, Empty, PhotoField, Field, Modal, PageHead, SearchInput, SectionTitle, SelectField, StatusChip, Tile } from '../components/ui';

export default function Registry() {
  useTitle('Plants & machines');
  const { plants, addPlant, addMachine, rotateKey, removeMachine, updatePlant, updateMachine, isLive } = useApp();
  const [del, setDel] = useState(null); // {plant, machine}
  const [q, setQ] = useState('');
  const [dlg, setDlg] = useState(null); // {type:'plant'|'machine'|'key', plantId?, machine?, key?}
  const blank = { code: '', name: '', client: '', district: '', logo: 'Nithil / default', type: '', camera: '', source: 'plc', photo: '' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  const [notice,setNotice]=useState('New registrations require approval. Plant and machine editing is enabled; machine deletion needs confirmation.');
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 2000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const [copyStatus,setCopyStatus]=useState('idle');
  const copyKey = async () => {
    try {
      if (!dlg?.key || !navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(dlg.key);
      setCopyStatus('success');
    } catch {setCopyStatus('error');}
  };
  const [busy,setBusy]=useState(false);
  const open = (d) => {
    setErr('');setCopyStatus('idle');
    if (d.edit && d.type === 'plant') { const p = d.plant; setF({ ...blank, code: p.code || '', name: p.name, client: p.client || '', district: p.city || '', logo: p.logo || blank.logo, photo: p.photo || '' }); }
    else if (d.edit) { const m = d.machine; setF({ ...blank, code: m.code || '', name: m.name, type: m.role || '', camera: m.camera || '', source: m.protocol || blank.source, photo: m.photo || '' }); }
    else setF(blank);
    setDlg(d);
  };
  const list = plants.map((p) => ({ ...p, machines: p.machines.filter((m) => !q || `${p.name} ${m.name} ${m.code}`.toLowerCase().includes(q.toLowerCase()) || p.name.toLowerCase().includes(q.toLowerCase())) }))
    .filter((p) => !q || p.machines.length || p.name.toLowerCase().includes(q.toLowerCase()));
  const submit = async (e) => {
    e.preventDefault();
    const code = f.code.trim(); const name = f.name.trim();
    if (dlg.edit && dlg.type==='plant' && code !== dlg.plant.id) return setErr('Plant ID cannot be changed.');
    if (dlg.edit && dlg.type==='machine' && code !== dlg.machine.id) return setErr('Machine ID cannot be changed.');
    if (!code || !name) return setErr(dlg.type === 'plant' ? 'Enter the plant ID and the plant name.' : 'Enter the machine ID and the machine name.');
    const same = (x) => x.toLowerCase() === code.toLowerCase();
    if (dlg.type === 'plant') {
      if (plants.some((p) => p.id !== dlg.plant?.id && same(p.code || ''))) return setErr('This plant ID is already used.');
      const v = { code, name, client: f.client.trim(), city: f.district.trim(), logo: f.logo, photo: f.photo };
      if (dlg.edit) {try {setBusy(true);await updatePlant(dlg.plant.id,{...v,district:v.city});setDlg(null);setNotice('Plant updated successfully.');}catch(e){setErr(e.message);}finally{setBusy(false);}return;}
      try{setBusy(true);await addPlant({...v,district:v.city});setDlg(null);setNotice('Plant registration submitted for admin approval.');}catch(e){setErr(e.message)}finally{setBusy(false)}
      return;
    } else {
      if (plants.some((p) => p.machines.some((m) => m.id !== dlg.machine?.id && same(m.code || '')))) return setErr('This machine ID is already used.');
      const v = { code, name, role: f.type.trim(), camera: f.camera.trim(), protocol: f.source, photo: f.photo };
      if (dlg.edit) {try {setBusy(true);await updateMachine(dlg.plantId,dlg.machine.id,{...v,type:v.role,source:v.protocol});setDlg(null);setNotice('Machine updated successfully.');}catch(e){setErr(e.message);}finally{setBusy(false);}return;}
      try{setBusy(true);await addMachine(dlg.plantId,{code,name,type:v.role,camera:v.camera,source:v.protocol});
        setDlg(null);setNotice('Machine registration submitted for admin approval. Ingest key is issued only when approved.');
      }catch(e){setErr(e.message)}finally{setBusy(false)}
      return;
    }
  };
  return (
    <>
      <PageHead eyebrow="Administration" title="Plant management" actions={<><Btn variant="primary" icon={Plus} onClick={() => open({ type: 'plant' })}>Add plant</Btn>
        <Btn icon={Plus} onClick={() => plants[0] && open({ type: 'machine', plantId: plants[0].id })} disabled={!plants.length}>Add machine</Btn></>} />
      {notice && (
        <div className="pointer-events-none fixed right-4 top-[5.25rem] z-[70] w-[calc(100vw-2rem)] max-w-sm sm:right-6" role={notice.startsWith('Could not') ? 'alert' : 'status'} aria-live="polite">
          <div className={`pointer-events-auto flex items-start gap-3 rounded-2xl border bg-card px-4 py-3 text-sm font-medium text-ink shadow-xl ${notice.startsWith('Could not') ? 'border-bad/30' : notice.startsWith('New registrations') ? 'border-accent/25' : 'border-ok/30'}`}>
            {notice.startsWith('Could not') ? <AlertCircle size={19} className="mt-0.5 shrink-0 text-bad" aria-hidden /> : notice.startsWith('New registrations') ? <Info size={19} className="mt-0.5 shrink-0 text-accent" aria-hidden /> : <Check size={19} className="mt-0.5 shrink-0 text-ok" aria-hidden />}
            <span className="min-w-0 flex-1 leading-relaxed">{notice}</span>
            <button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')} className="rounded-lg p-1 text-mute hover:bg-soft"><X size={16} aria-hidden /></button>
          </div>
        </div>
      )}
      <Card>
        <SectionTitle title="Register plants & machines" right={<Tile icon={Factory} size="sm" />} />
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-lg font-bold">Registered plants <span className="font-sans text-sm font-normal text-mute">({plants.length})</span></h3>
          <SearchInput className="sm:max-w-sm" placeholder="Search plants or machines" aria-label="Search plants or machines" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="mt-4 space-y-4">
          {list.map((p) => (
            <div key={p.id} className="rounded-2xl border border-line bg-card p-4 shadow-sm transition-colors hover:border-accent/35 sm:p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar src={p.photo} round={false} className="h-11 w-11 !rounded-xl font-display" initials={'P' + (p.name.match(/\d+/)?.[0] ?? p.name[0])} />
                <div className="min-w-0 flex-1"><div className="truncate font-bold">{p.client ? `${p.name} · ${p.client}` : p.name}</div><div className="truncate text-sm text-mute">{[p.code, p.city].filter(Boolean).join(' · ')}</div></div>
                {<Btn icon={Plus} onClick={() => open({ type: 'machine', plantId: p.id })}>Add machine</Btn>}
                {<Btn icon={Pencil} aria-label={`Edit ${p.name}`} onClick={() => open({ type: 'plant', edit: true, plant: p })}>Edit</Btn>}
                {!isLive && <Btn icon={Trash2} className="!text-bad" aria-label={`Delete ${p.name}`} onClick={() => setDel({ plant: p })}>Delete</Btn>}
              </div>
              <ul className="mt-3 space-y-2">
                {p.machines.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-bg/55 px-3.5 py-3 transition-colors hover:border-accent/30">
                    {m.photo ? <Avatar src={m.photo} round={false} className="h-9 w-9 !rounded-xl" /> : <Tile icon={HardDrive} size="sm" />}
                    <div className="min-w-[9rem] flex-1"><div className="font-semibold">{m.name}</div><div className="text-sm text-mute">{[m.code, m.protocol, m.role].filter(Boolean).join(' · ')}</div></div>
                    <StatusChip status={m.status} />
                    {<Btn icon={Pencil} aria-label={`Edit ${m.name}`} onClick={() => open({ type: 'machine', edit: true, plantId: p.id, machine: m })}>Edit</Btn>}
                    {!isLive && <Btn icon={KeyRound} onClick={() => open({ type: 'key', machine: m, key: rotateKey(m.id) })}>Rotate key</Btn>}
                    {<Btn icon={Trash2} className="!border-bad/20 !bg-bad-bg/40 !text-bad hover:!bg-bad-bg" aria-label={`Delete ${m.name}`} onClick={() => setDel({ plant: p, machine: m })}>Delete</Btn>}
                  </li>))}
                {!p.machines.length && <li className="px-1 py-2 text-sm text-mute">No registered machines.</li>}
              </ul>
            </div>))}
          {!list.length && <Empty icon={Factory} title="Nothing found" />}
        </div>
      </Card>

      <Modal open={dlg?.type === 'plant' || dlg?.type === 'machine'} onClose={() => setDlg(null)} title={`${dlg?.edit ? 'Edit' : 'Add'} ${dlg?.type === 'plant' ? 'plant' : 'machine'}`}>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {dlg?.type === 'plant' ? (
            <>
              <Field label="Plant ID" disabled={!!dlg?.edit} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="plant-001" />
              <Field label="Plant name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Registered plant" />
              <Field label="Client / company" value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })} placeholder="Company name" />
              <Field label="District" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} placeholder="District" />
              <SelectField label="Company logo" value={f.logo} onChange={(e) => setF({ ...f, logo: e.target.value })} options={['Nithil / default']} />
              <p className="text-xs text-mute">Plant photos cannot be uploaded through the existing backend registration API.</p>
            </>) : (
            <>
              {!dlg?.edit && <SelectField label="Plant" value={dlg?.plantId} onChange={(e) => setDlg({ ...dlg, plantId: e.target.value })} options={plants.map((p) => ({ value: p.id, label: p.client ? `${p.name} · ${p.client}` : p.name }))} />}
              <Field label="Machine ID" disabled={!!dlg?.edit} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="crusher-01" />
              <Field label="Machine name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Jaw Crusher 01" />
              <Field label="Machine type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} placeholder="Primary crusher" />
              <Field label="Camera ID (optional)" value={f.camera} onChange={(e) => setF({ ...f, camera: e.target.value })} placeholder="CAM-01" />
              <SelectField label="Gateway source" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} options={[{value:'plc',label:'Direct PLC'},{value:'api',label:'API gateway'}]} />
              <p className="text-xs text-mute">Machine photos are not supported by the registration API.</p>
            </>)}
          {err && <p role="alert" className="rounded-xl bg-bad-bg px-3.5 py-2.5 text-sm text-bad">{err}</p>}
          <div className="flex justify-end gap-2.5 pt-2"><Btn onClick={() => setDlg(null)}>Cancel</Btn><Btn variant="primary" disabled={busy} type="submit">{dlg?.edit ? 'Save changes' : 'Request approval'}</Btn></div>
        </form>
      </Modal>
      <Modal open={dlg?.type === 'key'} onClose={() => setDlg(null)} title="Approved machine gateway key">
        <p className="text-sm text-mute">New key for <b className="text-ink">{dlg?.machine?.name}</b>. Copy it now, it is not shown again. This is a real machine ingest key; protect it as a secret.</p>
        <code className="mt-3 block select-all break-all rounded-xl border border-line bg-bg p-3 text-xs">{dlg?.key}</code>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5"><span role="status" aria-live="polite" className={copyStatus === "success" ? "mr-auto text-xs font-semibold text-ok" : "mr-auto text-xs text-bad"}>{copyStatus === "success" ? "Copied to clipboard" : copyStatus === "error" ? "Copy failed. Select the key manually." : ""}</span><Btn icon={copyStatus === "success" ? Check : Copy} onClick={copyKey}>{copyStatus === "success" ? "Copied!" : "Copy key"}</Btn><Btn variant="primary" onClick={() => setDlg(null)}>Done</Btn></div>
      </Modal>
      <ConfirmDialog open={!!del} title={del?.machine ? 'Delete machine' : 'Delete plant'}
        message={del?.machine ? `Delete the machine "${del.machine.name}" from ${del.plant.name}?` : `Delete the plant "${del?.plant.name}" and all its ${del?.plant.machines.length || 0} machine(s)?`}
        onClose={() => setDel(null)} onConfirm={async () => {
          if(!del?.machine)return setDel(null);
          try {
            setBusy(true);
            await removeMachine(del.plant.id,del.machine.id);
            setNotice('Machine deleted. Gateway access for this machine must be revoked by the backend.');
            setDel(null);
          }catch(e){setErr(e.message);setNotice('Could not delete machine: '+e.message);setDel(null);}
          finally{setBusy(false);}
        }} />
    </>
  );
}
