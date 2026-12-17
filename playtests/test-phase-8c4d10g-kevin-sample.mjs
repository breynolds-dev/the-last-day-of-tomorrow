import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,adjudicateNpcSupport,adjudicateKevinFeed,adjudicateKevinSample,queueControlWork,invalidateControlWork,schedule,advance,acknowledge,adjudicate,seconds,safe,assertEnergy,reset,voluntaryReset} from '../dm/runtime/state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {encodeSave,decodeSave,validateSave} from '../dm/runtime/persistence.mjs';
import {compactState,prepareProposal} from '../dm/ai/interface.mjs';
const A='LOC-CI-01',E='LOC-CI-05',T='LOC-CI-04',K='NPC-kevin',H='NPC-margaret',M='NPC-mortimer';
const read=x=>JSON.parse(readFileSync(new URL('../'+x,import.meta.url),'utf8'));
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:read('world/travel.json').flags};
const reg=registry({placements:read('artifacts/placements.json'),npcs:read('npcs/schedules.json'),locations:read('world/locations.json'),facts:read('knowledge/facts.json')});
const baseline=initializeWorld(['a','b','c','d'].map((id,i)=>({id,hp:100,maxHp:100,dead:false,location:[A,T,E,E][i]})),reg);
const reject=(s,f)=>{const before=structuredClone(s);assert.throws(f);assert.deepEqual(s,before)};
const ack=s=>{for(const d of [...s.decisions])acknowledge(s,d.id,'fixture actual notice resolved; no additional changes')};
const until=(s,t)=>{while(s.status==='active'&&s.clock<t){ack(s);advance(s,t,ctx)}ack(s)};
const make=(at='17:00')=>{const s=createRuntime({...ctx,baseline});until(s,seconds(at));return s};
const approval=(s,extra={})=>({dmApproved:true,expectedRevision:s.revision,evidence:'conditional actual approvals, 10-minute K-G agreement and feeding card read, actual extra gate operation and travel; no simulated recruitment or travel',...extra});
const tx=(s,operations)=>applyWorldTransaction(s,{...approval(s),operations},reg);
const stage=(s,id,location,dead=false)=>tx(s,[{type:'npc-state',id,location,dead,override:true}]);
const authorize=(s,id,extra={})=>adjudicateNpcSupport(s,approval(s,{actor:id,ref:id===M?'M-G':'K-G',role:id===K?'participant':id===H?'handler':'operator',location:s.world.npcs[id].location,access:true,authority:true,consent:true,coverage:true,ready:true,...extra}));
const feed=(s,extra={})=>adjudicateKevinFeed(s,approval(s,{handler:H,handlerKind:'npc',compatibility:'sample-pending',calm:true,willing:true,connected:true,communication:true,access:true,trained:true,ready:true,...extra}));
const prepare=s=>{for(const id of [K,H]){stage(s,id,A);authorize(s,id)}feed(s)};
let serial=0;
const queue=(s,id='c',sink='kevin',operation='outlet')=>queueControlWork(s,approval(s,{id:'work-'+(++serial),actor:id,operation,control:'fallback',...(sink?{sink}:{}),...(id===M?{operatorKind:'npc',npcAction:true}:{})}),ctx);
const timed=(s,id='c',sink='kevin')=>schedule(s,{id:'timed-'+(++serial),actor:id,type:'outlet',seconds:300,sink,dmApproved:true,evidence:'actual uninterrupted five-minute operation at console'},ctx);
const tick=s=>until(s,s.clock+6);
const work=(s,...args)=>{queue(s,...args);tick(s)};
const change=(s,patch)=>adjudicate(s,{...approval(s),...patch},ctx);
const select=(s,id='c')=>{for(let i=0;i<50;i++)work(s,id);assert.equal(s.energy.transfer,null);assert.equal(s.kevinSample.window.clock,s.clock)};
const roundtrip=s=>{const loaded=decodeSave(encodeSave(s,ctx,reg),ctx,reg);assert.deepEqual(s,loaded);return loaded};

const sample=(s,extra={})=>adjudicateKevinSample(s,approval(s,{accepted:true,evidence:'Actual metered 1 DEU accepted, compatibility observed at setup completion',...extra}));
{
 let s=make();prepare(s);reject(s,()=>sample(s));reject(s,()=>feed(s,{compatibility:'metered-sample'}));
 work(s,'c',null,'source-off');work(s,'d',null,'source-off');stage(s,M,E);authorize(s,M);
 for(let i=0;i<49;i++)work(s,i%2?'c':M);
 reject(s,()=>sample(s));queue(s,M);tick(s);
 assert.equal(s.kevinSample.window.actor,M);assert.equal(s.energy.consumed,0);assert.equal(s.energy.stored,9008);
 reject(s,()=>advance(s,s.clock+6,ctx));reject(s,()=>sample(s,{expectedRevision:s.revision-1}));reject(s,()=>sample(s,{dmApproved:false}));reject(s,()=>sample(s,{accepted:undefined}));
 assert.equal(compactState(s).kevinSample.window.clock,s.clock);
 reject(s,()=>prepareProposal(s,{id:'sample',kind:'kevin-sample',loop:s.loop,expectedRevision:s.revision,reason:'fixture',refs:['K-G'],payload:{}}));
 s=roundtrip(s);sample(s);assert.equal(s.energy.consumed,10);assert.equal(s.energy.stored,8998);assert.equal(s.energy.transfer,'kevin');
 reject(s,()=>sample(s));reject(s,()=>feed(s));s=roundtrip(s);
 for(const patch of [x=>x.kevinSample.creditAt=null,x=>x.kevinSample.testedAt-=6,x=>delete x.kevinSample,x=>x.log=x.log.filter(l=>l.type!=='kevin-sample-resolved')]){const x=structuredClone(s);patch(x);assert.throws(()=>validateSave(x,ctx,reg))}
 tick(s);assert.equal(s.energy.consumed,50);assert.equal(s.energy.stored,8958);assert.equal(s.kevinSample.creditAt,null);tick(s);assert.equal(s.energy.consumed,100);
 while(!safe(s))tick(s);assert.equal(s.energy.consumed,9008);assertEnergy(s);
 schedule(s,{id:'release',actor:'d',type:'release',seconds:6,consent:true,warned:true,dmApproved:true,evidence:'actual safe and consented release'},ctx);tick(s);
 assert.equal(s.status,'victory');assert.equal(s.clock,seconds('17:23')+24);roundtrip(s);
 console.log('Metered sample: 1 + 4 DEU first interval; 900.8 total, actual release 17:23:24');
}
{
 const s=make();prepare(s);timed(s);const target=s.clock+600;advance(s,target,ctx);
 assert.equal(s.clock,target-300);assert(s.kevinSample.window);assert.equal(s.energy.consumed,0);
 sample(s,{accepted:false,evidence:'No energy accepted; no compatibility established'});assert.equal(s.energy.consumed,0);assert.equal(s.kevinSample.testedAt,null);assert.equal(s.energy.transfer,null);
 tick(s);timed(s);advance(s,s.clock+600,ctx);assert(s.kevinSample.window);sample(s);
 authorize(s,K,{consent:false,ready:false});assert.equal(s.energy.transfer,null);tick(s);assert.equal(s.energy.consumed,10);assert.equal(s.kevinSample.creditAt,null);
 authorize(s,K);feed(s,{compatibility:'metered-sample'});timed(s);until(s,s.clock+300);assert.equal(s.energy.transfer,'kevin');tick(s);
 assert.equal(s.energy.consumed,60);reject(s,()=>sample(s));assertEnergy(s);roundtrip(s);
 voluntaryReset(s,baseline.pcs.map(p=>p.id));reset(s,ctx);assert.deepEqual(s.kevinSample,{window:null,testedAt:null,creditAt:null});assert.equal(s.energy.consumed,0);
}
{
 const s=make();prepare(s);select(s);authorize(s,K,{consent:false,ready:false});assert.equal(s.kevinSample.window,null);reject(s,()=>sample(s));assert.equal(s.energy.consumed,0);tick(s);
 authorize(s,K);feed(s);timed(s);until(s,s.clock+300);assert(s.kevinSample.window);
 feed(s,{connected:false,ready:false});assert.equal(s.kevinSample.window,null);reject(s,()=>sample(s));assert.equal(s.energy.consumed,0);
 feed(s);timed(s);until(s,s.clock+300);change(s,{sink:{id:'kevin',enabled:true,capacity:9}});assert.equal(s.kevinSample.window,null);reject(s,()=>sample(s));
 timed(s);until(s,s.clock+300);reject(s,()=>sample(s));sample(s,{accepted:false,evidence:'Insufficient remaining capacity; nothing accepted'});assert.equal(s.energy.consumed,0);
 change(s,{sink:{id:'kevin',enabled:true,capacity:10}});timed(s);until(s,s.clock+300);sample(s);assert.equal(s.energy.consumed,10);assert.equal(s.energy.transfer,null);tick(s);assert.equal(s.energy.consumed,10);assertEnergy(s);roundtrip(s);
}
{
 const s=make();prepare(s);change(s,{sink:{id:'kevin',enabled:true,capacity:25}});select(s);sample(s);tick(s);assert.equal(s.energy.consumed,25);assert.equal(s.energy.transfer,null);assertEnergy(s);
}
{
 const s=make();prepare(s);select(s);invalidateControlWork(s,approval(s,{component:"outlet",componentChanged:true}));assert.equal(s.kevinSample.window,null);reject(s,()=>sample(s));timed(s);until(s,s.clock+300);voluntaryReset(s,baseline.pcs.map(p=>p.id));assert.equal(s.kevinSample.window,null);roundtrip(s);reset(s,ctx);
 assert.equal(s.kevinSample.testedAt,null);
}
{
 const s=make();prepare(s);select(s);tx(s,baseline.pcs.map(p=>({type:'pc-health',id:p.id,hp:0,dead:true})));assert.equal(s.status,'reset-required');assert.equal(s.kevinSample.window,null);roundtrip(s);
}
{
 const s=make();prepare(s);for(let i=0;i<24;i++)work(s);queue(s);feed(s,{calm:false,ready:false});tick(s);assert.equal(s.controlWork.outlet.done,24);assert.equal(s.kevinSample.window,null);feed(s);for(let i=0;i<26;i++)work(s);assert(s.kevinSample.window);sample(s);tick(s);assert.equal(s.energy.consumed,50);
}
{
 // Existing active outlet during setup; no vessel energy can be fabricated for the sample.
 const s=make('16:00');prepare(s);work(s,'c',null,'source-off');work(s,'d',null,'source-off');
 schedule(s,{id:'return',actor:'c',type:'outlet',seconds:600,sink:'return',dmApproved:true,evidence:'actual approved original network selection'},ctx);until(s,s.clock+600);
 while(!safe(s))tick(s);
 assert.equal(s.energy.transfer,'return');timed(s);until(s,s.clock+300);assert(s.kevinSample.window);assert.equal(s.energy.stored,0);
 reject(s,()=>sample(s));sample(s,{accepted:false,evidence:'No stored energy available, no acceptance'});assert.equal(s.energy.consumed,0);assertEnergy(s);
}
{
 // Compatibility proof is not inferred from prior-demo at any time; no extra debit.
 const s=make();prepare(s);feed(s,{compatibility:'prior-demo'});timed(s);until(s,s.clock+300);assert.equal(s.energy.transfer,'kevin');reject(s,()=>sample(s));tick(s);assert.equal(s.energy.consumed,50);
 const legacy=structuredClone(s);delete legacy.kevinSample;validateSave(legacy,ctx,reg);
}
console.log('Kevin metered sample boundary, interruption, declined sample, capacity, re-selection, legacy and save/reset checks passed');
