import { useState } from 'react';
import { Plus, Trash2, Users as UsersIcon } from 'lucide-react';
import { useApp } from '../lib/store';
import { useTitle } from '../lib/hooks';
import { Btn, Card, ConfirmDialog, Empty, Field, Mini, Modal, PageHead, SearchInput, SectionTitle, Select, SelectField, StatusChip } from '../components/ui';

export default function Users() {
  useTitle('Users');
  const { users, plants, addUser, toggleUser, removeUser, isLive } = useApp();
  const [del, setDel] = useState(null);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('All roles');
  const [status, setStatus] = useState('All statuses');
  const [open, setOpen] = useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [f, setF] = useState({ name: '', role: 'Employee', plant: plants[0]?.id || '', password: '' });
  const list = users.filter((u) => u.name.toLowerCase().includes(q.toLowerCase()) && (role === 'All roles' || u.role === role) && (status === 'All statuses' || (status === 'Active') === u.active));
  const save=async(e)=>{e.preventDefault();if(!f.name.trim()||!f.password)return setError('Enter username and password.');setBusy(true);setError('');try{
    await addUser({...f,name:f.name.trim(),plantId:f.role==='Administrator'?null:f.plant});
    setOpen(false);setF({name:'',role:'Employee',plant:plants[0]?.id||'',password:''});
    setNotice('Account request submitted. The user is not active until an administrator approves it.');
  }catch(e){setError(e.message)}finally{setBusy(false)}};
  const changeActive=async id=>{try{setError('');await toggleUser(id)}catch(e){setError(e.message)}};
  const deleteSelected=async()=>{try{setError('');await removeUser(del.id);setDel(null)}catch(e){setError(e.message)}};
  return (
    <>
      <PageHead eyebrow="Administration" title="User management" />
      {error&&<p role="alert" className="rounded-xl bg-bad-bg px-4 py-3 text-sm text-bad">{error}</p>}
      {notice&&<p role="status" className="rounded-xl border border-line bg-soft px-4 py-3 text-sm">{notice}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Mini label="Accounts" value={users.length} /><Mini label="Administrators" value={users.filter((u) => u.role === 'Administrator').length} />
        <Mini label="Employees" value={users.filter((u) => u.role === 'Employee').length} /><Mini label="Active now" value={users.filter((u) => u.active).length} />
      </div>
      <Card>
        <SectionTitle title="Employee & admin accounts" right={<Btn variant="primary" icon={Plus} onClick={() => setOpen(true)}>Add user</Btn>} />
        <div className="mt-4 flex flex-col gap-2.5 md:flex-row">
          <SearchInput className="md:flex-1" placeholder="Search username" aria-label="Search username" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className="md:w-44" options={['All roles', 'Administrator', 'Employee']} />
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="md:w-44" options={['All statuses', 'Active', 'Disabled']} />
        </div>
        <ul className="mt-3 divide-y divide-line">
          {list.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-on-brand">{u.name[0]?.toUpperCase()}</span>
              <div className="min-w-[9rem] flex-1"><div className="font-semibold">{u.name}</div><div className="text-sm text-mute">{u.role} · {u.plant}</div></div>
              <StatusChip status={u.active ? 'Active' : 'Disabled'} />
              {u.you ? <span className="px-3 text-sm text-mute">You</span> : <><Btn onClick={() => changeActive(u.id)}>{u.active ? 'Disable' : 'Enable'}</Btn><Btn icon={Trash2} className="!text-bad" aria-label={`Delete ${u.name}`} onClick={() => setDel(u)}>Delete</Btn></>}
            </li>))}
          {!list.length && <li className="py-8 text-center text-sm text-mute">No accounts match.</li>}
        </ul>
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Add user">
        <form onSubmit={save} className="space-y-4">
          <Field label="Username" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
          <SelectField label="Role" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} options={['Employee', 'Administrator']} />
          {f.role === 'Employee' && <SelectField label="Plant" value={f.plant} onChange={(e) => setF({ ...f, plant: e.target.value })} options={plants.map((p) => ({value:p.id,label:p.name}))} />}
          <Field label="Password (minimum 8 characters)" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required />
          <p className="text-xs text-mute">Account creation requires approval. The server hashes the password before storing the pending request.</p>
          <div className="flex justify-end gap-2.5 pt-1"><Btn onClick={() => setOpen(false)}>Cancel</Btn><Btn variant="primary" type="submit" disabled={busy}>Request approval</Btn></div>
        </form>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete user" message={`Delete the account "${del?.name}"? They will no longer be able to sign in.`} onClose={() => setDel(null)} onConfirm={deleteSelected} />
    </>
  );
}
