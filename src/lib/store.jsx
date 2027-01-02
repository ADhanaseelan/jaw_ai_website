import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearToken,connectCamera,connectLive,createMachineRemote,createPlantRemote,
  createUserRemote,deleteUserRemote,fetchActivity,fetchProfile,fetchSeries,fetchUsers,
  hasToken,isLive,login as apiLogin,logoutRemote,mapSnapshot,request,validateWebsiteSession,
  rotateKeyRemote,setExpiredHandler,setUserActiveRemote,updateProfileRemote,
  updatePlantRemote,updateMachineRemote,deleteMachineRemote,
  fetchApprovals,submitApproval as submitApprovalRemote,reviewApproval as reviewApprovalRemote,
  fetchStoredImage,uploadStoredImage,deleteStoredImage
} from './live';

const Ctx=createContext(null);
export const useApp=()=>useContext(Ctx);
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
const EMPTY_LINK={connected:false,error:'Waiting for AWS live data',today:null,simulated:false,online:null,generatedAt:null};
const safeUser = u => ({
  id:u.username,name:u.username,username:u.username,
  role:u.role==='admin'?'Administrator':'Employee',
  plant:u.plant_id||'All plants',plantId:u.plant_id,active:!!u.active,
  managed:!!u.managed,you:false,
});
const fault=e=>{throw e instanceof Error?e:new Error('Request failed');};

export function AppProvider({children}){
  const [theme,setThemeState]=useState(()=>document.documentElement.classList.contains('dark')?'dark':'light');
  const [session,setSession]=useState(null);
  const [restoring,setRestoring]=useState(()=>hasToken()&&!!read('jaw-live-session',null));
  const [plants,setPlants]=useState([]);
  const [alerts,setAlerts]=useState([]);
  const [reasons,setReasons]=useState([]);
  const [users,setUsers]=useState([]);
  const [settings,setSettings]=useState({});
  const [profile,setProfileState]=useState({name:'',photo:''});
  const [imageRevision,setImageRevision]=useState(0);
  const [activity,setActivity]=useState([]);
  const [exportsList,setExports]=useState([]);
  const [approvals,setApprovals]=useState([]);
  const [approvalError,setApprovalError]=useState('');
  const [link,setLink]=useState(EMPTY_LINK);
  const [frame,setFrame]=useState(null);
  const [cameraScope,setCameraScope]=useState(null);
  const [now,setNow]=useState(()=>new Date());
  const [snapshotId,setSnapshotId]=useState(0);
  const sessionRef=useRef(session);
  useEffect(()=>{sessionRef.current=session;},[session]);
  useEffect(()=>{
    if(!hasToken()){setRestoring(false);return undefined;}
    const stored=read('jaw-live-session',null);
    if(!stored?.name){clearToken();setRestoring(false);return undefined;}
    let mounted=true;
    void validateWebsiteSession().then(valid=>{
      if(mounted){if(valid)setSession(stored);else write('jaw-live-session',null);}
    }).catch(()=>{
      // Login must not be shown as authenticated while server verification fails.
    }).finally(()=>{if(mounted)setRestoring(false);});
    return()=>{mounted=false;};
  },[]);
  useEffect(()=>{
    const verify=()=>{if(session&&!hasToken())logout();};
    window.addEventListener('focus',verify);
    document.addEventListener('visibilitychange',verify);
    return()=>{window.removeEventListener('focus',verify);document.removeEventListener('visibilitychange',verify);};
  },[session]);
  const setTheme=useCallback(t=>{
    document.documentElement.classList.toggle('dark',t==='dark');
    try{localStorage.setItem('theme',t);}catch{}
    setThemeState(t);
  },[]);
  useEffect(()=>{const timer=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(timer);},[]);
  const logout=useCallback(()=>{
    clearToken();write('jaw-live-session',null);setSession(null);
    setPlants([]);setAlerts([]);setReasons([]);setUsers([]);
    setSettings({});setActivity([]);setExports([]);setApprovals([]);setApprovalError('');setFrame(null);setCameraScope(null);
    setLink(EMPTY_LINK);
  },[]);
  useEffect(()=>{setExpiredHandler(logout);},[logout]);
  const signOut=useCallback(()=>{void logoutRemote();logout();},[logout]);
  const login=useCallback(async(username,password,remember)=>{
    const user=await apiLogin(username,password,remember);
    const s={name:user.name,role:user.role,plantId:user.plantId};
    write('jaw-live-session',s);setSession(s);
    return s;
  },[]);
  useEffect(()=>{
    if(!session||!hasToken())return;
    return connectLive({
      onSnapshot(packet){
        const data=mapSnapshot(packet);
        setPlants(data.plants);
        setAlerts(data.alerts);
        setReasons(data.reasons);
        setSettings(data.settings);
        setLink({connected:true,error:'',today:data.today,simulated:false,online:data.online,
          generatedAt:data.generatedAt,performance:data.performance,receivedAt:new Date().toISOString()});
        setSnapshotId(i=>i+1);
        if(data.role)setSession(old=>old&&old.role!==data.role?{...old,role:data.role}:old);
      },
      onLost(message){
        // Never display old telemetry as if it is currently live.
        setPlants(old=>old.map(p=>({...p,gateway:'Offline',machines:p.machines.map(m=>({
          ...m,status:'Offline',online:false,hz:null,reqHz:null,amps:null,tph:null
        }))})));
        setFrame(null);
        setLink(old=>({...old,connected:false,error:message}));
      },
    });
  },[session?.name]);
  const refreshApprovals=useCallback(async()=>{
    if(!hasToken())return;
    try{
      const items=await fetchApprovals();
      setApprovals(items);
      setApprovalError('');
    }catch(e){setApprovalError(e.message||'Unable to load approvals.');}
  },[]);
  const submitChange=useCallback(async(kind,payload)=>{
    const result=await submitApprovalRemote(kind,payload);
    await refreshApprovals();
    return result;
  },[refreshApprovals]);
  const reviewChange=useCallback(async(id,decision,note)=>{
    const result=await reviewApprovalRemote(id,decision,note);
    // A successful approval must remain successful even if a subsequent
    // telemetry refresh fails (e.g. machine is offline).
    await refreshApprovals();
    if(decision==='approve'){
      const [snapshot,accounts]=await Promise.allSettled([
        request('/api/live'),sessionRef.current?.role==='admin'?fetchUsers():Promise.resolve(null)
      ]);
      if(snapshot.status==='fulfilled'){
        const latest=mapSnapshot(snapshot.value);
        setPlants(latest.plants);setAlerts(latest.alerts);
      }
      if(accounts.status==='fulfilled'&&accounts.value){
        setUsers(accounts.value.map(x=>({...safeUser(x),you:x.username===sessionRef.current?.name})));
      }
    }
    return result;
  },[refreshApprovals]);
  useEffect(()=>{
    if(!session||session.role!=='admin')return undefined;
    void refreshApprovals();
    const timer=setInterval(refreshApprovals,12000);
    return()=>clearInterval(timer);
  },[session?.name,session?.role,refreshApprovals]);
  useEffect(()=>{
    if(!session||session.role!=='admin')return;
    let dead=false;
    const refresh=async()=>{
      const [u,a]=await Promise.allSettled([fetchUsers(),fetchActivity()]);
      if(dead)return;
      if(u.status==='fulfilled')setUsers(u.value.map(x=>({...safeUser(x),you:x.username===session.name})));
      if(a.status==='fulfilled')setActivity(a.value.map(x=>({
        id:x.id,by:x.actor,text:x.action+' · '+x.target,at:new Date(x.ts*1000).toISOString()
      })));
    };
    void refresh();
    const id=setInterval(refresh,60000);
    return()=>{dead=true;clearInterval(id);};
  },[session?.name,session?.role]);
  useEffect(()=>{
    if(!session)return;
    let dead=false;
    void Promise.allSettled([fetchProfile(), fetchStoredImage('profile', 'me')]).then(([details, image]) => {
      if (dead) { if (image.status === 'fulfilled' && image.value) URL.revokeObjectURL(image.value); return; }
      const p = details.status === 'fulfilled' ? details.value : {};
      setProfileState({name:p.display_name||'',email:p.email||'',phone:p.phone||'',
        photo:image.status === 'fulfilled' ? image.value : ''});
    });
    return()=>{dead=true;};
  },[session?.name]);
  useEffect(()=>{
    if(!session||!cameraScope)return;
    return connectCamera(cameraScope.plantId,cameraScope.machineId,{
      onFrame:setFrame,onLost:()=>setFrame(null)
    });
  },[session?.name,cameraScope?.plantId,cameraScope?.machineId]);
  const setProfile=useCallback(async p=>{
    if (!session?.name) throw Error('Sign in to update your profile.');
    const oldPhoto = profile.photo || '';
    const nextPhoto = p.photo || '';
    const changedDetails = (p.name || '') !== (profile.name || '') ||
      (p.email || '') !== (profile.email || '') || (p.phone || '') !== (profile.phone || '');
    // Avoid failing an image-only upload on an unrelated profile metadata request.
    if (changedDetails) {
      try {
        await updateProfileRemote({display_name:p.name||'',email:p.email||'',phone:p.phone||''});
      } catch (error) {
        throw Error('Profile details could not be saved: ' + error.message);
      }
    }
    if (nextPhoto.startsWith('data:image/')) {
      try {
        await uploadStoredImage('profile','me',nextPhoto);
        setImageRevision(x=>x+1);
      } catch (error) {
        throw Error('Photo upload failed: ' + error.message);
      }
    } else if (!nextPhoto && oldPhoto) {
      try {
        await deleteStoredImage('profile','me');
        setImageRevision(x=>x+1);
      } catch (error) {
        throw Error('Photo removal failed: ' + error.message);
      }
    }
    setProfileState({...p,photo:nextPhoto});
  },[session?.name,profile]);
  const displayName=profile.name?.trim()||session?.name||'User';
  const isAdmin=session?.role==='admin';
  const refreshRegistry=useCallback(async()=>{
    const s=mapSnapshot(await request('/api/live'));
    setPlants(s.plants);setAlerts(s.alerts);
  },[]);
  const addPlant=useCallback(async p=>
    submitChange('plant',{id:p.code,name:p.name,client:p.client||p.name,
      district:p.district||p.city||'',logo:'default'})
  ,[submitChange]);
  const addMachine=useCallback(async(pid,m)=>
    submitChange('machine',{plant_id:pid,id:m.code,name:m.name,
      type:m.type||m.role||'Jaw Crusher',
      source:['plc','api'].includes(m.source)?m.source:'api',
      camera_id:m.camera||null})
  ,[submitChange]);
  const rotateKey=useCallback(async(pid,mid)=>rotateKeyRemote(pid,mid),[]);
  const addUser=useCallback(async u=>{
    if(!u.password)throw Error('A password is required for a live account');
    return submitChange('user',{username:u.name,password:u.password,
      role:u.role==='Administrator'?'admin':'operator',
      plant_id:u.role==='Administrator'?null:u.plantId});
  },[submitChange]);
  const toggleUser=useCallback(async id=>{
    const u=users.find(x=>x.id===id);
    if(!u||u.you)return;
    await setUserActiveRemote(id,!u.active);
    setUsers(all=>all.map(x=>x.id===id?{...x,active:!x.active}:x));
  },[users]);
  const removeUser=useCallback(async id=>{
    await deleteUserRemote(id);setUsers(all=>all.filter(x=>x.id!==id));
  },[]);
  // This backend intentionally lacks edit/delete plant/machine endpoints.
  // Do not pretend these changes persisted: surface an actionable error.
  const notSupported=async()=>{throw Error('Backend does not expose this operation. No data was changed.');};
  const saveSettings=notSupported;
  const updatePlant=useCallback(async (pid,p)=>{
    await updatePlantRemote(pid,{name:p.name,client:p.client||p.name,district:p.district||p.city||'',logo:'default'});
    await refreshRegistry();
  },[refreshRegistry]);
  const updateMachine=useCallback(async (pid,mid,m)=>{
    await updateMachineRemote(pid,mid,{name:m.name,type:m.type||m.role,camera_id:m.camera||null,source:m.source||m.protocol||'api'});
    await refreshRegistry();
  },[refreshRegistry]);
  // Plant deletion stays disabled until a safe server endpoint is available.
  const removePlant=notSupported;
  const removeMachine=useCallback(async (pid,mid)=>{
    await deleteMachineRemote(pid,mid);
    await refreshRegistry();
  },[refreshRegistry]);
  const uploadEntityImage=useCallback(async(kind, identifier, data)=>{
    await uploadStoredImage(kind,identifier,data);
    setImageRevision(x=>x+1);
  },[]);
  const deleteEntityImage=useCallback(async(kind, identifier)=>{
    await deleteStoredImage(kind,identifier);
    setImageRevision(x=>x+1);
  },[]);
  const requestExport=notSupported;
  const decideExport=notSupported;
  const getSeries=useCallback((range,scope)=>fetchSeries(range,link.today,scope),[link.today]);
  const shownPlants=plants;
  const value=useMemo(()=>({
    isLive,theme,setTheme,session,restoring,login,logout:signOut,plants:shownPlants,alerts,reasons,users,settings,link,frame,now,isAdmin,
    addPlant,addMachine,rotateKey,addUser,toggleUser,removeUser,removePlant,removeMachine,saveSettings,getSeries,activity,
    exportsList,requestExport,decideExport,profile,setProfile,displayName,updatePlant,updateMachine,
    cameraScope,setCameraScope,snapshotId,approvals,approvalError,refreshApprovals,reviewChange,
    imageRevision,uploadEntityImage,deleteEntityImage
  }),[theme,session,restoring,shownPlants,alerts,reasons,users,settings,link,frame,now,isAdmin,addPlant,addMachine,rotateKey,
    addUser,toggleUser,removeUser,getSeries,activity,exportsList,profile,displayName,cameraScope,snapshotId,setTheme,setProfile,signOut,
    approvals,approvalError,refreshApprovals,reviewChange,updatePlant,updateMachine,removeMachine,
    imageRevision,uploadEntityImage,deleteEntityImage]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
const sumKnown = numbers=>{
  const known=numbers.filter(n=>typeof n==='number'&&Number.isFinite(n));
  return known.length?known.reduce((a,b)=>a+b,0):null;
};
export function summarize(plants,alerts){
  const machines=plants.flatMap(p=>p.machines);
  const running=machines.filter(m=>m.status==='Running').length;
  const stopped=machines.filter(m=>m.status==='Stopped').length;
  const offline=machines.filter(m=>m.status==='Offline').length;
  return {
    machines,running,stopped,offline,total:machines.length,
    production:sumKnown(machines.map(m=>m.production)),
    runtime:sumKnown(machines.map(m=>m.runtime)),
    downtime:sumKnown(machines.map(m=>m.downtime)),
    target:sumKnown(plants.map(p=>p.target)),
    // Backend events have no resolution state; count reported events as alerts,
    // and do not imply they are unresolved.
    activeAlerts:alerts,
  };
}
