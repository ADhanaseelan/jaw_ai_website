// Live-only integration with Jaw AI FastAPI multi-plant backend.
// No demo fallback, no fake telemetry, and no machine-control endpoints.
export const API_URL = (import.meta.env.VITE_API_URL || 'https://13.204.243.60').trim().replace(/\/+$/, '');
export const isLive = true;

import {WEBSITE_SESSION_KEY,makeWebsiteSession,validWebsiteSession} from './websiteSession.js';

const OLD_ACCESS_KEY = 'jaw-live-token';
const OLD_SESSION_KEY = 'jaw-session-token';
let token = null;
let expiresAt = 0;
let timer = null;
let onExpired = () => {};
const clearStorage = () => {
  try {
    localStorage.removeItem(WEBSITE_SESSION_KEY);
    sessionStorage.removeItem(WEBSITE_SESSION_KEY);
    localStorage.removeItem(OLD_ACCESS_KEY);
    sessionStorage.removeItem(OLD_SESSION_KEY);
    localStorage.removeItem('token');
  } catch { /* private browsing */ }
};
const revoke = previous => {
  if (!previous) return;
  // Best-effort server revocation; local expiry never waits for a network call.
  try {
    void fetch(configured()+'/api/auth/logout',{
      method:'POST',headers:{Authorization:'Bearer '+previous},
      cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)
    }).catch(()=>{});
  } catch { /* offline */ }
};
export const clearToken = () => {
  token = null;
  expiresAt = 0;
  clearTimeout(timer);
  timer = null;
  clearStorage();
};
const expireSession = () => {
  const old=token;
  clearToken();
  revoke(old);
  onExpired();
};
const activate = record => {
  if(!validWebsiteSession(record))throw Error('Website session expired. Sign in again.');
  token=record.token;
  expiresAt=record.expiresAt;
  clearTimeout(timer);
  timer=setTimeout(expireSession,Math.max(0,expiresAt-Date.now()));
  timer?.unref?.();
};
const fromStorage = () => {
  let raw=null;
  try{raw=sessionStorage.getItem(WEBSITE_SESSION_KEY)||localStorage.getItem(WEBSITE_SESSION_KEY);}
  catch{return null;}
  if(!raw)return null;
  let record=null;
  try{record=JSON.parse(raw);}catch{}
  if(!validWebsiteSession(record)){
    clearToken();
    return null;
  }
  activate(record);
  return token;
};
const getToken = () => {
  if (token && Date.now() >= expiresAt){expireSession();return null;}
  return token || fromStorage();
};
export const hasToken = () => Boolean(getToken());
export const setExpiredHandler = fn => { onExpired = fn; };

// Website browser restore is validated against the server before showing the app.
export async function validateWebsiteSession() {
  if(!getToken())return false;
  try {
    await request('/api/auth/session');
    return hasToken();
  } catch(error) {
    if(!hasToken())return false;
    // A temporary outage does not silently convert a valid session into guest.
    throw error;
  }
}
const configured = () => {
  if (!/^https:\/\//.test(API_URL) && !/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(API_URL))
    throw new Error('VITE_API_URL must be an HTTPS server address.');
  return API_URL;
};
export async function request(path, options = {}) {
  const auth = getToken();
  const { responseType = 'json', ...fetchOptions } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let res;
  try {
    res = await fetch(configured() + path, {
      ...fetchOptions,
      headers: { ...(auth ? { Authorization: 'Bearer ' + auth } : {}), ...(options.body ? {'Content-Type':'application/json'} : {}), ...(options.headers || {}) },
      signal: options.signal || controller.signal, cache: 'no-store',
    });
  } catch {
    throw new Error('Cannot reach AWS backend. Check HTTPS certificate, CORS allowlist and network.');
  } finally { clearTimeout(timeout); }
  if (res.status === 401) { clearToken(); onExpired(); throw new Error('Session expired. Sign in again.'); }
  if (!res.ok) {
    const detail = await res.json().then(b => b.detail).catch(() => null);
    throw new Error(typeof detail === 'string' ? detail : 'AWS API returned '+res.status);
  }
  return res.status === 204 ? {} : responseType === 'blob' ? res.blob() : res.json();
}
export async function login(username,password,remember=false) {
  const result = await request('/api/auth/login',{method:'POST',body:JSON.stringify({username,password,remember})});
  if (!result?.token || !result?.role) throw new Error('Unexpected authentication response from backend');
  const record=makeWebsiteSession(result.token);
  clearToken();
  activate(record);
  try {
    (remember ? localStorage : sessionStorage).setItem(WEBSITE_SESSION_KEY,JSON.stringify(record));
  } catch { /* current browser tab stays authenticated for up to ten hours */ }
  return {name:result.user || username,role:result.role,plantId:result.plant_id};
}
export async function logoutRemote() {
  try { await request('/api/auth/logout',{method:'POST'}); } catch { /* clear locally regardless */ }
  finally { clearToken(); }
}
const secToHours = value => {
  if (value == null) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value/3600;
  const m = /^(\d+):(\d{2}):(\d{2})$/.exec(value);
  return m ? +(Number(m[1]) + Number(m[2])/60 + Number(m[3])/3600).toFixed(4) : null;
};
const finite = v => typeof v === 'number' && Number.isFinite(v) ? v : null;
const pretty = value => value ? value[0] + value.slice(1).toLowerCase() : null;
const imagePath = src => {
  // API returns site-relative image assets. Preserve them for the frontend host;
  // never load sensitive API URLs or invent a machine photo.
  if (typeof src !== 'string' || !src.startsWith('/') || src.startsWith('//')) return '';
  const base=import.meta.env?.BASE_URL || '/';
  return base.replace(/\/?$/, '/') + src.replace(/^\//,'');
};
export function mapSnapshot(packet) {
  const s = packet?.type === 'snapshot' ? packet.data : packet;
  if (!s || !Array.isArray(s.plants) || !Array.isArray(s.alerts)) throw new Error('Unsupported live API snapshot');
  const plants = s.plants.map(p => ({
    id:p.id,code:p.id,name:p.name,client:p.client,city:p.district || '',
    image:imagePath(p.image),photo:imagePath(p.image),target:null,power:null,
    gateway:p.machines.some(m => m.online) ? 'Online' : 'Offline',
    assignedUsers:p.assignedUsers,
    machines:(p.machines||[]).map(m => ({
      id:m.id,code:m.id,name:m.name,role:m.type||'Machine',protocol:m.source||'API',
      cameraId:m.cameraId, status:!m.online||m.state==='UNKNOWN'?'Offline':pretty(m.state),
      online:m.online===true,lastSeen:m.lastSeen||null,updated:m.lastSeen
        ? new Date(m.lastSeen).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'})
        : 'No reading',since:'—', stopReason:null,
      hz:finite(m.hz),reqHz:finite(m.targetHz),amps:finite(m.amps),tph:null,
      runtime:secToHours(m.runtime),downtime:secToHours(m.downtime),
      production:finite(m.production),alerts:Number.isFinite(m.alertCount)?m.alertCount:0,
      mode:pretty(m.mode),feeder:pretty(m.feeder),confidence:finite(m.aiConfidence),
      hasReadings:!!m.hasReadings,photo:null,
    })),
  }));
  const ids = new Map(plants.flatMap(p => p.machines.map(m => [p.id+'/'+m.id,{plant:p.name,machine:m.name}])));
  const alerts = s.alerts.map(a => {
    const names = ids.get(a.plantId+'/'+a.machineId);
    return {
      id:a.id,plantId:a.plantId,machineId:a.machineId,plant:names?.plant||a.plantId,
      machine:names?.machine||a.machineId,time:a.time||'',timestamp:a.timestamp||null,
      text:a.text||'',level:a.severity||'Info',
      // Backend does not expose acknowledgement/resolution, so don't claim "active".
      active:a.active===true,
    };
  });
  return {
    plants,alerts,reasons:[],settings:{},today:s.today,role:s.role,
    performance:s.performance||{},generatedAt:s.generatedAt,
    online:{plc:plants.some(p=>p.machines.some(m=>m.online)),camera:false},
    simulated:false,
  };
}
const dayISO = d => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const dateOffset = (date,offset) => { const d = new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10); };
const parseDuration = s => secToHours(s);
const sumKnown = a => { const nums=a.filter(x=>x!=null); return nums.length?nums.reduce((x,y)=>x+y,0):null; };
const oneDate = async (day,scope={}) => {
  const params=new URLSearchParams({start:day,end:day});
  if(scope.plantId)params.set('plant_id',scope.plantId);
  if(scope.machineId){if(!scope.plantId)throw Error('Choose a plant for machine-level reports.');params.set('machine_id',scope.machineId);}
  const s = await request('/api/reports?'+params.toString());
  const machines=s.plants.flatMap(p=>p.machines);
  return {
    full:day,key:day,tonnes:sumKnown(machines.map(m=>finite(m.production))),
    run:sumKnown(machines.map(m=>parseDuration(m.runtime))),
    down:sumKnown(machines.map(m=>parseDuration(m.downtime))),
  };
};
export async function fetchSeries(rangeIn,todayInput,scope={}) {
  const today=todayInput || dayISO(new Date());
  const begin=typeof rangeIn==='object'?rangeIn.from:dateOffset(today,rangeIn==='week'?-6:rangeIn==='month'?-29:0);
  const end=typeof rangeIn==='object'?rangeIn.to:today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(begin) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || begin>end || end>today) throw new Error('Invalid report range.');
  const days=Math.round((Date.parse(end)-Date.parse(begin))/864e5)+1;
  if (days>93)throw new Error('Maximum report range is 93 days.');
  if(!scope.plantId&&!scope.machineId&&end===today&&(days===1||days===7)){
    const snap=await request('/api/live');
    const mapped=mapSnapshot(snap);
    const period=days===1?'day':'week';
    const series=mapped.performance?.[period];
    if(series&&Array.isArray(series.labels)){
      const rows=series.labels.map((label,i)=>{
        const t=series.production?.[i],run=series.runtime?.[i];
        return {key:label,full:days===1?today+' '+label+':00':dateOffset(begin,i),
          tonnes:finite(t),run:finite(run),down:null};
      });
      const dayDowntime=days===1?sumKnown(mapped.plants.flatMap(p=>p.machines.map(m=>m.downtime))):null;
      return {rows,totals:{tonnes:sumKnown(rows.map(r=>r.tonnes)),run:sumKnown(rows.map(r=>r.run)),
        down:dayDowntime},unit:days===1?'hour':'day',reasons:[]};
    }
  }
  // Each dated report is independently aggregated by backend; never derive historical
  // plant production by proportional allocation of today's machine readings.
  const dates=Array.from({length:days},(_,i)=>dateOffset(begin,i));
  const rows=[];
  for(let i=0;i<dates.length;i+=4){
    rows.push(...await Promise.all(dates.slice(i,i+4).map(d=>oneDate(d,scope))));
  }
  const totals={
    tonnes:sumKnown(rows.map(r=>r.tonnes)),
    run:sumKnown(rows.map(r=>r.run)),
    down:sumKnown(rows.map(r=>r.down)),
  };
  const enriched=rows.map(r=>({...r,
    key:days===1?r.full:days<=7?new Date(r.full+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'}):r.full.slice(5)}));
  return {rows:enriched,totals,unit:days===1?'day':'day',reasons:[]};
}

// Private authenticated S3 images. Never expose image URLs or access tokens in <img>.
export const imageRoute = (kind, identifier) =>
  '/api/images/' + encodeURIComponent(kind) + '/' + encodeURIComponent(identifier);

export async function fetchStoredImage(kind, identifier) {
  try {
    const blob = await request(imageRoute(kind, identifier), { responseType: 'blob' });
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) return '';
    return URL.createObjectURL(blob);
  } catch (error) {
    if (error.message === 'Image not uploaded' || error.message === 'Image missing from storage') return '';
    throw error;
  }
}
export async function uploadStoredImage(kind, identifier, imageData) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageData || '');
  if (!match) throw Error('Choose a valid JPEG, PNG or WebP image.');
  const binarySize = Math.floor(match[2].length * 3 / 4);
  if (binarySize > 150 * 1024) throw Error('Image exceeds 150 KB. Choose a smaller image.');
  return request(imageRoute(kind, identifier), {
    method:'PUT', body:JSON.stringify({content_type:match[1],image_base64:match[2]})
  });
}
export const deleteStoredImage = (kind, identifier) =>
  request(imageRoute(kind, identifier), { method:'DELETE' });

// Server-persisted approvals; frontend never simulates an approved operation.
// The response includes a one-time ingest key only after machine approval.
export const fetchApprovals = async () => (await request('/api/admin/approvals')).requests || [];
export const submitApproval = async (kind, payload) =>
  request('/api/admin/approvals',{method:'POST',body:JSON.stringify({kind,payload})});
export const reviewApproval = async (id, decision, note) =>
  request('/api/admin/approvals/'+encodeURIComponent(id)+'/review',{
    method:'POST',body:JSON.stringify({decision,note})
  });
export const fetchUsers = async () => (await request('/api/admin/users')).users || [];
export const fetchActivity = async () => (await request('/api/admin/activity')).events || [];
export const createPlantRemote = async data => request('/api/admin/plants',{method:'POST',body:JSON.stringify(data)});
export const createMachineRemote = async (pid,data) => request('/api/admin/plants/'+encodeURIComponent(pid)+'/machines',{method:'POST',body:JSON.stringify(data)});
export const updatePlantRemote = async (pid,data) => request('/api/admin/plants/'+encodeURIComponent(pid),{method:'PATCH',body:JSON.stringify(data)});
export const updateMachineRemote = async (pid,mid,data) => request('/api/admin/plants/'+encodeURIComponent(pid)+'/machines/'+encodeURIComponent(mid),{method:'PATCH',body:JSON.stringify(data)});
export const deleteMachineRemote = async (pid,mid) => request('/api/admin/plants/'+encodeURIComponent(pid)+'/machines/'+encodeURIComponent(mid),{method:'DELETE'});
export const rotateKeyRemote = async (pid,mid) => request('/api/admin/plants/'+encodeURIComponent(pid)+'/machines/'+encodeURIComponent(mid)+'/rotate-key',{method:'POST'});
export const createUserRemote = async data => request('/api/admin/users',{method:'POST',body:JSON.stringify(data)});
export const setUserActiveRemote = async (username,active) => request('/api/admin/users/'+encodeURIComponent(username),{method:'PATCH',body:JSON.stringify({active})});
export const deleteUserRemote = async username => request('/api/admin/users/'+encodeURIComponent(username),{method:'DELETE'});
export const updateProfileRemote = async data => request('/api/auth/profile',{method:'PUT',body:JSON.stringify(data)});
export const fetchProfile = async () => request('/api/auth/profile');

// /ws/app is for JSON snapshots only. Camera frames require the scoped camera socket.
// Receive WebSocket snapshots, with authenticated REST polling when WS is down.
// A successful HTTP snapshot is real telemetry, not a demo or fabricated fallback.
export function connectLive({onSnapshot,onLost}) {
  let stopped=false;
  let socket=null;
  let watchdog=null;
  let reconnect=null;
  let pollTimer=null;
  let inFlight=false;
  let lastGood=0;
  let generation=0;
  let delay=1000;
  let wsHealthy=false;

  const clearWatchdog=()=>{clearTimeout(watchdog);watchdog=null;};
  const takeSnapshot=(snapshot)=>{
    const parsed=snapshot?.type==='snapshot'?snapshot:{type:'snapshot',data:snapshot};
    if(!Array.isArray(parsed.data?.plants)||!Array.isArray(parsed.data?.alerts))
      throw Error('Invalid API snapshot');
    onSnapshot(parsed);
    lastGood=Date.now();
  };

  async function poll(){
    if(stopped||inFlight||!getToken())return;
    inFlight=true;
    try{
      const snapshot=await request('/api/live');
      if(!stopped&&!wsHealthy)takeSnapshot(snapshot);
    }catch(err){
      if(!stopped&&Date.now()-lastGood>14000)
        onLost(err?.message || 'Cannot load readings from AWS backend.');
    }finally{inFlight=false;}
  }

  function retry(message){
    if(stopped)return;
    generation++;
    wsHealthy=false;
    clearWatchdog();
    try{socket?.close();}catch{}
    socket=null;
    // Don't erase a freshly received real HTTP snapshot when only WS fails.
    if(Date.now()-lastGood>14000)onLost(message);
    clearTimeout(reconnect);
    reconnect=setTimeout(openSocket,delay);
    delay=Math.min(delay*2,20000);
    // REST polling continues independently of websocket.
    void poll();
  }

  function arm(g){
    clearWatchdog();
    watchdog=setTimeout(()=>{
      if(!stopped&&g===generation)retry('WebSocket timed out; checking REST API.');
    },9000);
  }

  function openSocket(){
    if(stopped||!getToken())return;
    const g=++generation;
    try{socket=new WebSocket(configured().replace(/^http/,'ws')+'/ws/app');}
    catch{retry('WebSocket unavailable; checking REST API.');return;}
    arm(g);
    socket.onopen=()=>{
      if(!stopped&&g===generation)socket.send(JSON.stringify({token:getToken()}));
    };
    socket.onmessage=evt=>{
      if(stopped||g!==generation||typeof evt.data!=='string')return;
      try{
        const parsed=JSON.parse(evt.data);
        if(parsed?.type!=='snapshot')throw Error('Invalid WebSocket event');
        takeSnapshot(parsed);
        wsHealthy=true;
        delay=1000;
        arm(g);
      }catch{retry('Invalid WebSocket snapshot; checking REST API.');}
    };
    socket.onclose=evt=>{
      if(stopped||g!==generation)return;
      if(evt.code===4401){
        generation++;clearWatchdog();clearToken();onExpired();return;
      }
      retry('WebSocket disconnected; checking REST API.');
    };
    socket.onerror=()=>{/* close or timeout handles retry */};
  }

  // REST starts at once, so a blocked WS upgrade can't blank the dashboard.
  void poll();
  pollTimer=setInterval(()=>{
    // Only poll when WS isn't providing fresh events.
    if(!wsHealthy||Date.now()-lastGood>8000)void poll();
  },5000);
  openSocket();
  return()=>{
    stopped=true;generation++;clearWatchdog();
    clearTimeout(reconnect);clearInterval(pollTimer);
    try{socket?.close();}catch{}
  };
}
export function connectCamera(pid,mid,{onFrame,onLost}) {
  let stopped=false,ws=null,timer=null,expiry=null,seq=0,lastUrl=null;
  const cleanup=()=>{clearTimeout(expiry);if(lastUrl){URL.revokeObjectURL(lastUrl);lastUrl=null;}onLost();};
  function run(){
    if(stopped||!getToken()||!pid||!mid)return;
    const id=++seq;
    ws=new WebSocket(configured().replace(/^http/,'ws')+'/ws/camera/'+encodeURIComponent(pid)+'/'+encodeURIComponent(mid));
    ws.binaryType='blob';
    ws.onopen=()=>ws.send(JSON.stringify({token:getToken()}));
    ws.onmessage=e=>{
      if(stopped||id!==seq)return;
      if(typeof e.data==='string'){try{if(JSON.parse(e.data).online===false)cleanup();}catch{cleanup();}return;}
      if(lastUrl)URL.revokeObjectURL(lastUrl);
      lastUrl=URL.createObjectURL(new Blob([e.data],{type:'image/jpeg'}));
      onFrame(lastUrl);
      clearTimeout(expiry);expiry=setTimeout(cleanup,6000);
    };
    ws.onclose=e=>{if(stopped||id!==seq)return;cleanup();if(e.code===4401){clearToken();onExpired();return;}if(e.code!==4403)timer=setTimeout(run,3000);};
  }
  run();
  return ()=>{stopped=true;seq++;clearTimeout(timer);try{ws?.close()}catch{}cleanup();};
}
