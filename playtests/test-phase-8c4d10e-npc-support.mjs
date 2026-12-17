import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,queueControlWork,adjudicateNpcSupport,schedule,advance,acknowledge,adjudicate,seconds,safe,assertEnergy,reset,voluntaryReset} from '../dm/runtime/state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {encodeSave,decodeSave,validateSave} from '../dm/runtime/persistence.mjs';
import {compactState,prepareProposal} from '../dm/ai/interface.mjs';
import {shortest} from '../finale/routes/route-engine.mjs';
const G='LOC-CI-03',T='LOC-CI-04',E='LOC-CI-05',M='NPC-mortimer',R='NPC-reginald',A='NPC-aurelius',X='NPC-executioner',C='NPC-archivist',L='NPC-malachar',K='NPC-kevin',H='NPC-margaret';
const read=x=>JSON.parse(readFileSync(new URL('../'+x,import.meta.url),'utf8'));
const travel=read('world/travel.json'),locations=read('world/locations.json');
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:travel.flags},reg=registry({placements:read('artifacts/placements.json'),npcs:read('npcs/schedules.json'),locations,facts:read('knowledge/facts.json')});
const baseline=initializeWorld(['a','b','c','d'].map((id,i)=>({id,hp:100,maxHp:100,dead:false,location:[G,T,E,E][i],resources:{slot3:{current:2,max:2}}})),reg);
const reject=(s,f)=>{const before=structuredClone(s);assert.throws(f);assert.deepEqual(s,before)};
const ack=s=>{for(const d of [...s.decisions])acknowledge(s,d.id,'fixture actual notice resolved; no further changes')};
const until=(s,t)=>{while(s.status==='active'&&s.clock<t){ack(s);advance(s,t,ctx)}ack(s)};
const make=(at='17:00')=>{const s=createRuntime({...ctx,baseline});until(s,seconds(at));return s};
const approval=(s,extra={})=>({dmApproved:true,expectedRevision:s.revision,evidence:'conditional actual approved recruitment, authority, coverage, current access and action',...extra});
const tx=(s,operations)=>applyWorldTransaction(s,{...approval(s),operations},reg);
const stage=(s,id,location,dead=false)=>tx(s,[{type:'npc-state',id,location,dead,override:true}]);
const refs={[M]:'M-G',[R]:'R9',[A]:'A8',[X]:'E8',[C]:'C9',[L]:'F4',[K]:'K-G',[H]:'K-G'};
const authorize=(s,id,role='operator',extra={})=>adjudicateNpcSupport(s,approval(s,{actor:id,ref:refs[id],role,location:s.world.npcs[id]?.location,access:true,authority:true,consent:true,coverage:true,ready:true,...extra}));
let serial=0;
const queue=(s,id,operation,control='fallback',sink,extra={})=>queueControlWork(s,approval(s,{id:'work-'+(++serial),actor:id,operation,control,...(sink?{sink}:{}),...(id.startsWith('NPC-')?{operatorKind:'npc',npcAction:true}:{}),...extra}),ctx);
const tick=s=>until(s,s.clock+6);
const work=(s,...args)=>{queue(s,...args);tick(s)};
const change=(s,patch)=>adjudicate(s,{...approval(s),...patch},ctx);
const release=(s,id)=>schedule(s,{id:'release-'+(++serial),actor:id,type:'release',seconds:6,dmApproved:true,evidence:'actual warning, consent and safeguard action',consent:true,warned:true},ctx);
const roundtrip=s=>{const loaded=decodeSave(encodeSave(s,ctx,reg),ctx,reg);assert.deepEqual(loaded,s);return loaded};

{
 let s=make();for(const id of [M,R,A,X,C,L,K,H])stage(s,id,E);
 reject(s,()=>queue(s,M,'source-off'));reject(s,()=>authorize(s,M,'operator',{ref:'A8'}));
 for(const key of ['access','authority','coverage','consent'])reject(s,()=>authorize(s,M,'operator',{[key]:false}));
 reject(s,()=>authorize(s,M,'operator',{location:T}));reject(s,()=>authorize(s,M,'operator',{expectedRevision:s.revision-1}));reject(s,()=>authorize(s,M,'operator',{dmApproved:false}));
 for(const [id,role] of [[A,'advise'],[X,'escort'],[C,'protect'],[K,'participant'],[H,'handler']]){
  reject(s,()=>authorize(s,id,'operator'));authorize(s,id,role);reject(s,()=>queue(s,id,'source-off'));
 }
 authorize(s,M);reject(s,()=>queue(s,M,'source-off','fallback',undefined,{npcAction:false}));reject(s,()=>queue(s,M,'source-off','primary'));reject(s,()=>queue(s,M,'outlet','fallback','kevin'));reject(s,()=>release(s,M));
 queue(s,M,'source-off');reject(s,()=>queue(s,'c','source-off'));s=roundtrip(s);tick(s);assert.equal(s.controlWork.fallback,1);
 queue(s,M,'source-off');authorize(s,M,'operator',{consent:false,ready:false});assert(!s.pending.length);tick(s);assert.equal(s.controlWork.fallback,1);assert(s.energy.sourceConnected);
 work(s,'c','source-off');assert(!s.energy.sourceConnected&&s.energy.stored===9012);
 authorize(s,R);for(let i=0;i<37;i++)work(s,R,'outlet','fallback','contain');
 queue(s,R,'outlet','fallback','contain');stage(s,R,E,true);assert(!s.pending.length);tick(s);assert.equal(s.controlWork.outlet.done,37);
 stage(s,R,E,false);reject(s,()=>queue(s,R,'outlet','fallback','contain'));
 authorize(s,L);for(let i=0;i<62;i++)work(s,L,'outlet','fallback','contain');assert.equal(s.controlWork.outlet.done,99);
 queue(s,L,'outlet','fallback','contain');stage(s,L,T);assert(!s.pending.length);tick(s);assert.equal(s.controlWork.outlet.done,99);
 stage(s,L,E);reject(s,()=>queue(s,L,'outlet','fallback','contain'));authorize(s,L);work(s,L,'outlet','fallback','contain');
 assert.equal(s.energy.transfer,'contain');assert.equal(s.log.filter(x=>x.type==='control-work-complete'&&x.operation==='outlet').length,100);assert.equal(s.energy.stored,9012);
 while(!safe(s))tick(s);
 reject(s,()=>release(s,L));release(s,'d');tick(s);assert.equal(s.status,'victory');assertEnergy(s);roundtrip(s);
 console.log('NPC/PC handoff, consent loss, actual death/return and movement interruptions, 100 credited actions, 901.2 DEU, PC-only release '+s.clock);
}
{
 // NPC transit is explicitly adjudicated; no new route/automatic support scheduling.
 const s=make();stage(s,M,G);authorize(s,M);const route=shortest(travel,locations,G,E,s.world.flags);assert.equal(route.minutes,15);
 const depart=s.clock,eta=depart+route.minutes*60;authorize(s,M,'operator',{ready:false,evidence:'actual departure toward console; unavailable during transit'});
 // Conditional 2-minute corridor delay, actual DM adjudicated, no fight simulated.
 const actualEta=eta+120;
 const arrive=()=>{assert(s.clock>=actualEta,'journey incomplete');stage(s,M,E);authorize(s,M)};
 reject(s,arrive);
 work(s,'c','source-off');work(s,'d','source-off');for(let i=0;i<40;i++)work(s,'c','outlet','fallback','contain');
 change(s,{pc:{id:'c',hp:0,dead:false}});reject(s,()=>queue(s,M,'outlet','fallback','contain'));
 until(s,eta);reject(s,arrive);assert.equal(s.controlWork.outlet.done,40);
 until(s,actualEta);arrive();for(let i=0;i<60;i++)work(s,M,'outlet','fallback','contain');
 assert.equal(s.clock,seconds('17:23'));assert.equal(s.energy.transfer,'contain');assert.equal(s.energy.stored,9008);
 while(!safe(s))tick(s);release(s,'d');tick(s);assert.equal(s.status,'victory');assert.equal(s.clock,seconds('17:45')+42);assertEnergy(s);
 console.log('Delayed NPC backup: 15-minute trip + 2-minute interruption, 40/100 handoff, 900.8 DEU released 17:45:42');
}
{
 const s=make();stage(s,M,E);authorize(s,M);
 assert(compactState(s,{limit:30}).nearbyNpcs.some(n=>n.id===M&&n.support.ready));
 reject(s,()=>prepareProposal(s,{id:'npc',kind:'support',loop:s.loop,expectedRevision:s.revision,reason:'fixture',refs:['M-G'],payload:{actor:M}}));
 queue(s,M,'source-off');const broken=structuredClone(s);broken.world.npcs[M].support.ready=false;assert.throws(()=>validateSave(broken,ctx,reg));const forged=structuredClone(s);forged.pending[0].npcAction=false;assert.throws(()=>validateSave(forged,ctx,reg));tick(s);
 voluntaryReset(s,baseline.pcs.map(p=>p.id));reset(s,ctx);assert(!s.world.npcs[M].support);assert.equal(s.world.npcs[M].location,baseline.npcs[M].location);assert.equal(s.controlWork.fallback,0);
}
{
 const s=make();stage(s,M,E);authorize(s,M);queue(s,M,'source-off');
 tx(s,baseline.pcs.map(p=>({type:'pc-health',id:p.id,hp:0,dead:true})));
 assert.equal(s.status,'reset-required');assert(!s.pending.length);assert(!s.world.npcs[M].dead);
}
console.log('Authorized NPC support roles, real action intervals, save/reset and PC-only release guards passed');
