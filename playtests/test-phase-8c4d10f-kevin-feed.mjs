import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,adjudicateNpcSupport,adjudicateKevinFeed,queueControlWork,schedule,advance,acknowledge,adjudicate,seconds,safe,assertEnergy,reset,voluntaryReset} from '../dm/runtime/state.mjs';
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
const approval=(s,extra={})=>({dmApproved:true,expectedRevision:s.revision,evidence:'conditional actual approvals, 10-minute K-G agreement and residue demo, actual extra gate operation and travel; no simulated recruitment or travel',...extra});
const tx=(s,operations)=>applyWorldTransaction(s,{...approval(s),operations},reg);
const stage=(s,id,location,dead=false)=>tx(s,[{type:'npc-state',id,location,dead,override:true}]);
const authorize=(s,id,extra={})=>adjudicateNpcSupport(s,approval(s,{actor:id,ref:id===M?'M-G':'K-G',role:id===K?'participant':id===H?'handler':'operator',location:s.world.npcs[id].location,access:true,authority:true,consent:true,coverage:true,ready:true,...extra}));
const feed=(s,extra={})=>adjudicateKevinFeed(s,approval(s,{handler:H,handlerKind:'npc',compatibility:'prior-demo',calm:true,willing:true,connected:true,communication:true,access:true,trained:true,ready:true,...extra}));
const prepare=s=>{for(const id of [K,H]){stage(s,id,A);authorize(s,id)}feed(s)};
let serial=0;
const queue=(s,id='c',sink='kevin',operation='outlet')=>queueControlWork(s,approval(s,{id:'work-'+(++serial),actor:id,operation,control:'fallback',...(sink?{sink}:{}),...(id===M?{operatorKind:'npc',npcAction:true}:{})}),ctx);
const timed=(s,id='c',sink='kevin')=>schedule(s,{id:'timed-'+(++serial),actor:id,type:'outlet',seconds:300,sink,dmApproved:true,evidence:'actual uninterrupted five-minute operation at console'},ctx);
const tick=s=>until(s,s.clock+6);
const work=(s,...args)=>{queue(s,...args);tick(s)};
const change=(s,patch)=>adjudicate(s,{...approval(s),...patch},ctx);
const select=(s,id='c')=>{for(let i=0;i<50;i++)work(s,id);assert.equal(s.energy.transfer,'kevin')};
const roundtrip=s=>{const loaded=decodeSave(encodeSave(s,ctx,reg),ctx,reg);assert.deepEqual(s,loaded);return loaded};

{
 const s=make('15:59');reject(s,()=>queue(s));reject(s,()=>timed(s));for(const id of [K,H]){stage(s,id,A);authorize(s,id)}reject(s,()=>feed(s));
 until(s,seconds('16:00'));feed(s);
 for(const k of ['calm','willing','connected','communication','access','trained'])reject(s,()=>feed(s,{[k]:false}));
 reject(s,()=>feed(s,{compatibility:null}));reject(s,()=>feed(s,{compatibility:'metered-sample'}));
 reject(s,()=>feed(s,{handler:K}));reject(s,()=>feed(s,{expectedRevision:s.revision-1}));reject(s,()=>feed(s,{dmApproved:false}));
 reject(s,()=>timed(s,'a'));reject(s,()=>queue(s,'a'));reject(s,()=>queue(s,H));
 assert(compactState(s).kevinFeed.ready);
 reject(s,()=>prepareProposal(s,{id:'feed',kind:'kevin-feed',loop:s.loop,expectedRevision:s.revision,reason:'fixture',refs:['K-G'],payload:{}}));
}
{
 let s=make();prepare(s);stage(s,M,E);authorize(s,M);
 work(s,'c'); // one actual setup interval
 for(let i=0;i<23;i++)work(s,M);
 queue(s,M);feed(s,{willing:false,ready:false});assert(!s.pending.length);tick(s);assert.equal(s.controlWork.outlet.done,24);
 reject(s,()=>queue(s,M));feed(s);for(let i=0;i<26;i++)work(s,M);
 assert.equal(s.energy.transfer,'kevin');assert.equal(s.energy.consumed,0);s=roundtrip(s);tick(s);assert.equal(s.energy.consumed,50);
 authorize(s,K,{consent:false,ready:false});assert.equal(s.energy.transfer,null);assert(!s.kevinFeed.ready);tick(s);assert.equal(s.energy.consumed,50);
 authorize(s,K);reject(s,()=>queue(s));feed(s);assert.equal(s.energy.transfer,null);
 // Another outlet can take over without refunding already accepted energy.
 work(s,'c',null,'source-off');work(s,'d',null,'source-off');
 for(let i=0;i<100;i++)work(s,'c','contain');
 while(!safe(s))tick(s);
 schedule(s,{id:'release',actor:'d',type:'release',seconds:6,consent:true,warned:true,dmApproved:true,evidence:'actual warning, PC consent and safeguard'},ctx);tick(s);
 assert.equal(s.status,'victory');assert.equal(s.energy.consumed,50);assertEnergy(s);roundtrip(s);
 console.log('24/50 paused, NPC/PC handoff, voluntary withdrawal after 5 DEU, alternate outlet actual safe release at '+s.clock);
}
{
 const s=make();prepare(s);for(let i=0;i<11;i++)work(s);
 queue(s);feed(s,{connected:false,ready:false});assert(!s.pending.length);assert.equal(s.controlWork.outlet,null);tick(s);
 feed(s);select(s);tick(s);const used=s.energy.consumed;
 stage(s,K,T);assert.equal(s.energy.transfer,null);stage(s,K,A);authorize(s,K);reject(s,()=>queue(s));feed(s);
 timed(s);stage(s,H,A,true);assert(!s.pending.length);until(s,s.clock+300);assert.equal(s.energy.consumed,used);
 stage(s,H,A);authorize(s,H);feed(s);timed(s);until(s,s.clock+300);assert.equal(s.energy.transfer,'kevin');tick(s);
 stage(s,K,A,true);assert.equal(s.energy.transfer,null);assert.equal(s.energy.consumed,used+50);tick(s);assertEnergy(s);
}
{
 const s=make();stage(s,K,A);authorize(s,K);feed(s,{handler:'a',handlerKind:'pc'});select(s);tick(s);
 tx(s,[{type:'conditions',id:'a',values:['Stunned']}]);assert.equal(s.energy.transfer,null);assert(!s.kevinFeed.ready);
 tx(s,[{type:'conditions',id:'a',values:[]}]);reject(s,()=>queue(s));feed(s,{handler:'a',handlerKind:'pc'});timed(s);
 tx(s,[{type:'pc-move',id:'a',location:T}]);assert(!s.pending.length);tx(s,[{type:'pc-move',id:'a',location:A}]);reject(s,()=>timed(s));
 feed(s,{handler:'a',handlerKind:'pc'});timed(s);until(s,s.clock+300);tick(s);
 change(s,{pc:{id:'a',hp:0,dead:false}});assert.equal(s.energy.transfer,null);assert.equal(s.energy.consumed,100);
 change(s,{pc:{id:'a',hp:20,dead:false}});feed(s,{handler:'a',handlerKind:'pc'});
 change(s,{sink:{id:'kevin',enabled:true,capacity:125}});timed(s);until(s,s.clock+300);tick(s);assert.equal(s.energy.consumed,125);assert.equal(s.energy.transfer,null);
 // Exhaustion cannot refund or increase stored energy.
 tick(s);assert.equal(s.energy.consumed,125);assertEnergy(s);reject(s,()=>change(s,{sink:{id:'kevin',enabled:true,capacity:124}}));
 roundtrip(s);voluntaryReset(s,baseline.pcs.map(p=>p.id));reset(s,ctx);assert.equal(s.kevinFeed,null);assert.equal(s.energy.consumed,0);assert(!s.world.npcs[K].support);
}
{
 const s=make();prepare(s);select(s);tick(s);const used=s.energy.consumed;
 for(const patch of [x=>delete x.kevinFeed,x=>x.kevinFeed.calm=false,x=>x.world.npcs[K].location=T,x=>x.world.npcs[H].support.ready=false]){const x=structuredClone(s);patch(x);assert.throws(()=>validateSave(x,ctx,reg))}
 feed(s,{communication:false,ready:false});assert.equal(s.energy.transfer,null);tick(s);assert.equal(s.energy.consumed,used);feed(s);
 timed(s);change(s,{sink:{id:'kevin',enabled:false,capacity:14000}});assert(!s.pending.length);assert(!s.kevinFeed.ready);
 change(s,{sink:{id:'kevin',enabled:true,capacity:14000}});reject(s,()=>timed(s));feed(s);
 const x=structuredClone(s);delete x.kevinFeed;validateSave(x,ctx,reg); // inactive legacy file remains readable
}
{
 const s=make();prepare(s);work(s,'c',null,'source-off');work(s,'d',null,'source-off');select(s);
 while(!safe(s))tick(s);assert.equal(s.energy.consumed,9008);assert.equal(s.energy.stored,0);
 schedule(s,{id:'release',actor:'d',type:'release',seconds:6,consent:true,warned:true,dmApproved:true,evidence:'actual safe and consented release'},ctx);tick(s);
 assert.equal(s.status,'victory');assert.equal(s.clock,seconds('17:23')+24);assertEnergy(s);roundtrip(s);
 console.log('Direct Kevin feed safe release 17:23:24, 900.8 DEU conserved');
}
console.log('Kevin prior-demo feed, apron/console roles, NPC setup, interrupted timed and incremental work, handler loss, finite consumption, save/reset and actual alternate release passed');
