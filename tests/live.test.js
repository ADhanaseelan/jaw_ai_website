import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source=(await readFile(new URL('../src/lib/live.js',import.meta.url),'utf8'))
  .replace('import.meta.env.VITE_API_URL',JSON.stringify('https://13.204.243.60'))
  .replace(/^import \{WEBSITE_SESSION_KEY,makeWebsiteSession,validWebsiteSession\} from '\.\/websiteSession\.js';/m,
    "const WEBSITE_SESSION_KEY='test-session'; const makeWebsiteSession=()=>({}); const validWebsiteSession=()=>false;");
const {mapSnapshot,isLive,API_URL}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

const sample=()=>({
 type:'snapshot',data:{today:'2027-01-01',role:'admin',generatedAt:'2027-01-01T09:00:00Z',
 plants:[
  {id:'Plant1',name:'Kannan',client:'Kannan Blue Metals',district:'Erode',image:'/admin-client-kannan.svg',
    machines:[
      {id:'A1',name:'Jaw Crusher A1',type:'Jaw Crusher',source:'api',state:'RUNNING',online:true,lastSeen:'2027-01-01T08:55:00Z',
       runtime:'02:15:00',downtime:'00:15:00',production:23.2,hz:38.5,targetHz:40,amps:72,alertCount:1,hasReadings:true},
      {id:'A2',name:'Crusher A2',state:'UNKNOWN',online:false,runtime:null,downtime:null,production:null,hz:null,alertCount:0,hasReadings:false},
    ]},
  {id:'Plant2',name:'RMC',client:'RMS',district:'Coimbatore',image:'/admin-client-rmx.svg',machines:[]},
 ],
 alerts:[{id:'a1',plantId:'Plant1',machineId:'A1',text:'Feeder blocked',severity:'Alarm',time:'01 Jan 14:00',timestamp:'2027-01-01T08:30:00Z'}],
 performance:{day:{labels:['09'],production:[23.2],runtime:[2.25]}},
 }});
test('live backend is required; demo mode is disabled',()=>{
 assert.equal(isLive,true);
 assert.equal(API_URL,'https://13.204.243.60');
});
test('multi-plant snapshot preserves identity and source metrics',()=>{
 const result=mapSnapshot(sample());
 assert.equal(result.plants.length,2);
 assert.equal(result.plants[0].machines[0].id,'A1');
 assert.equal(result.plants[0].machines[0].status,'Running');
 assert.equal(result.plants[0].machines[0].production,23.2);
 assert.equal(result.plants[0].machines[0].runtime,2.25);
 assert.equal(result.plants[0].machines[0].hz,38.5);
 assert.equal(result.plants[1].machines.length,0);
 assert.equal(result.alerts[0].machine,'Jaw Crusher A1');
 assert.equal(result.alerts[0].active,false); // no invented acknowledgement state
});
test('offline or missing sensor readings stay unknown instead of becoming zero',()=>{
 const r=mapSnapshot(sample());
 assert.equal(r.plants[0].machines[1].status,'Offline');
 assert.equal(r.plants[0].machines[1].production,null);
 assert.equal(r.plants[0].machines[1].runtime,null);
});
test('malformed snapshots are rejected, not silently replaced with demo data',()=>{
 assert.throws(()=>mapSnapshot({type:'snapshot',data:{plants:'wrong',alerts:[]}}),/Unsupported/);
 assert.throws(()=>mapSnapshot({plants:[],alerts:null}),/Unsupported/);
});
