import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,advance,acknowledge,seconds,adjudicateTravel,adjudicateNpcSupport,queueControlWork,schedule,safe,assertEnergy,voluntaryReset,reset,adjudicateKevinFeed} from '../dm/runtime/state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {encodeSave,decodeSave,validateSave} from '../dm/runtime/persistence.mjs';
import {compactState,playerState,prepareProposal} from '../dm/ai/interface.mjs';
import {directLeg} from '../dm/runtime/travel.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const graph=read('world/travel.json'),locations=read('world/locations.json');
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:graph.flags},reg=registry({placements:read('artifacts/placements.json'),npcs:read('npcs/schedules.json'),locations,facts:read('knowledge/facts.json')});
const G='LOC-CI-03',E='LOC-CI-05',T='LOC-CI-04',M='NPC-mortimer',K='NPC-kevin',H='NPC-margaret',A='LOC-CI-01';
const baseline=initializeWorld(['a','b','c','d'].map((id,i)=>({id,hp:100,maxHp:100,dead:false,location:[G,T,E,E][i],resources:{slot3:{current:2,max:2}}})),reg);
const ack=s=>{for(const d of [...s.decisions])acknowledge(s,d.id,'Actual conditional notice resolved')};
const until=(s,t)=>{while(s.status==='active'&&s.clock<t){ack(s);advance(s,t,ctx)}ack(s)};
const make=(at='17:00')=>{const s=createRuntime({...ctx,baseline});until(s,seconds(at));return s};
const ok=(s,extra={})=>({dmApproved:true,expectedRevision:s.revision,evidence:'Actual conditional passage and current DM adjudication',...extra});
const tx=(s,operations)=>applyWorldTransaction(s,ok(s,{operations}),reg);
const reject=(s,f)=>{const before=structuredClone(s);assert.throws(f);assert.deepEqual(s,before)};
const travel=(s,id,operation,extra={})=>adjudicateTravel(s,ok(s,{actor:id,kind:id.startsWith('NPC-')?'npc':'pc',operation,...extra}));
const depart=(s,id,from,to,extra={})=>travel(s,id,'depart',{from,to,access:true,passageVerified:true,...extra});
const resume=(s,id)=>travel(s,id,'resume',{access:true,passageVerified:true});
const arrive=(s,id,to,extra={})=>travel(s,id,'arrive',{to,access:true,arrivalVerified:true,...extra});
const stage=(s,id,location)=>tx(s,[{type:'npc-state',id,location,dead:false,override:true}]);
const auth=(s,id,role,ref,location)=>adjudicateNpcSupport(s,ok(s,{actor:id,role,ref,location,access:true,authority:true,consent:true,coverage:true,ready:true}));
let n=0;
const queue=(s,id,operation,control='fallback',sink)=>queueControlWork(s,ok(s,{id:'work-'+(++n),actor:id,operation,control,...(sink?{sink}:{}),...(id.startsWith('NPC-')?{operatorKind:'npc',npcAction:true}:{})}),ctx);
const tick=s=>until(s,s.clock+6);
const work=(s,...args)=>{queue(s,...args);tick(s)};
const roundtrip=s=>{const loaded=decodeSave(encodeSave(s,ctx,reg),ctx,reg);assert.deepEqual(loaded,s);return loaded};
for(const e of graph.edges){assert.equal(directLeg(e.from,e.to).seconds,e.minutes*60);assert.deepEqual(directLeg(e.from,e.to).requires,e.requires)}
assert.equal(directLeg(G,E).seconds,900);assert.equal(directLeg(A,E).seconds,600);assert.equal(directLeg(G,'LOC-IN-02'),null);
{
 let s=make();stage(s,M,G);tx(s,[{type:'npc-combat-init',id:M,hp:170,conditions:[],resources:{fly:2,teleport:1,mistyStep:3,protectiveMagic:3}}]);auth(s,M,'operator','M-G',G);
 reject(s,()=>depart(s,'a',G,E,{access:false}));reject(s,()=>depart(s,'a',G,E,{expectedRevision:s.revision-1}));
 depart(s,'a',G,E);depart(s,M,G,E);
 assert(!s.world.npcs[M].support.ready);reject(s,()=>auth(s,M,'operator','M-G',G));
 reject(s,()=>tx(s,[{type:'pc-move',id:'a',location:E}]));reject(s,()=>stage(s,M,E));reject(s,()=>arrive(s,'a',E));
 reject(s,()=>schedule(s,ok(s,{id:'room-note',actor:'a',type:'note',seconds:6}),ctx));
 assert.equal(compactState(s).pcs.find(p=>p.id==='a').location,null);assert.equal(playerState(s,'a',[]).location,null);
 assert(!compactState(s,{limit:30}).nearbyNpcs.some(x=>x.id===M));
 reject(s,()=>prepareProposal(s,{id:'travel',kind:'travel',loop:s.loop,expectedRevision:s.revision,reason:'test',refs:['SC-09'],payload:{}}));
 work(s,'b','source-off','primary');work(s,'b','source-off','primary');
 for(let i=0;i<40;i++)work(s,'c','outlet','fallback','contain');
 assert.equal(s.travel.a.elapsed,252);assert.equal(s.controlWork.outlet.done,40);
 tx(s,[{type:'pc-health',id:'a',hp:0,dead:false},{type:'npc-conditions',id:M,values:['Stunned']},{type:'npc-resource-spent',id:M,key:'protectiveMagic',count:1}]);
 assert.equal(s.travel.a.phase,'paused');assert.equal(s.travel[M].phase,'paused');
 s=roundtrip(s);until(s,s.clock+120);assert.equal(s.travel.a.elapsed,252);assert.equal(s.travel[M].elapsed,252);
 reject(s,()=>resume(s,'a'));tx(s,[{type:'pc-health',id:'a',hp:20,dead:false},{type:'npc-conditions',id:M,values:[]}]);
 assert.equal(s.travel.a.phase,'paused');resume(s,'a');resume(s,M);
 until(s,s.clock+648);assert.equal(s.travel.a.phase,'awaiting-arrival');assert.equal(s.world.pcs[0].location,G);
 reject(s,()=>arrive(s,'a',E,{arrivalVerified:false}));tick(s);assert.equal(s.travel.a.elapsed,900);
 arrive(s,'a',E);arrive(s,M,E);assert.equal(s.world.npcs[M].combat.resources.protectiveMagic,2);
 reject(s,()=>queue(s,M,'outlet','fallback','contain'));auth(s,M,'operator','M-G',E);
 for(let i=0;i<60;i++)work(s,i%2===0?'a':M,'outlet','fallback','contain');
 while(!safe(s))tick(s);schedule(s,ok(s,{id:'release',actor:'d',type:'release',seconds:6,consent:true,warned:true}),ctx);tick(s);
 assert.equal(s.status,'victory');assertEnergy(s);assert.equal(s.energy.contained,9008);roundtrip(s);
 console.log('Interrupted concurrent PC/NPC transit, 40/100 handoff, finite NPC resource and safe release at '+s.clock);
}
{
 const s=make('15:00');tx(s,[{type:'pc-move',id:'a',location:'LOC-TE-07'}]);
 reject(s,()=>depart(s,'a','LOC-TE-07',A));until(s,seconds('16:00'));depart(s,'a','LOC-TE-07',A);
 travel(s,'a','pause');until(s,s.clock+60);assert.equal(s.travel.a.elapsed,0);resume(s,'a');until(s,s.clock+300);arrive(s,'a',A);
 depart(s,'a',A,E);tick(s);
 for(const mutate of [x=>x.travel.a.elapsed=601,x=>x.travel.a.total=42,x=>x.travel.a.phase='awaiting-arrival',x=>x.travel.a.to='LOC-IN-02',x=>x.world.pcs[0].location=E,x=>x.travel.a.reason='forged']){const x=structuredClone(s);mutate(x);assert.throws(()=>validateSave(x,ctx,reg))}
 voluntaryReset(s,baseline.pcs.map(p=>p.id));reset(s,ctx);assert.deepEqual(s.travel,{});assert.equal(s.world.pcs[0].location,G);
 delete s.travel;roundtrip(s);
}
{
 const s=make();stage(s,K,A);auth(s,K,'participant','K-G',A);stage(s,H,A);auth(s,H,'handler','K-G',A);
 adjudicateKevinFeed(s,ok(s,{handler:H,handlerKind:'npc',compatibility:'prior-demo',calm:true,willing:true,connected:true,communication:true,access:true,trained:true,ready:true}));
 for(let i=0;i<50;i++)work(s,'c','outlet','fallback','kevin');tick(s);assert.equal(s.energy.consumed,50);
 depart(s,H,A,E);assert.equal(s.energy.transfer,null);tick(s);assert.equal(s.energy.consumed,50);roundtrip(s);
}
{
 const s=make('10:00'),from='LOC-CR-05',to='LOC-CR-03';
 tx(s,[{type:'pc-move',id:'a',location:from}]);
 const flag=(set,clear)=>{schedule(s,ok(s,{id:'flag-'+(++n),actor:'b',type:'flags',seconds:6,set,clear}),ctx);tick(s)};
 reject(s,()=>depart(s,'a',from,to)); // explicit locked same-district edge takes priority
 flag(['treasury-authorized'],[]);depart(s,'a',from,to);until(s,s.clock+60);
 flag([],['treasury-authorized']);assert.equal(s.travel.a.phase,'paused');assert.equal(s.travel.a.elapsed,66);
 until(s,s.clock+60);assert.equal(s.travel.a.elapsed,66);reject(s,()=>resume(s,'a'));
 flag(['treasury-authorized'],[]);assert.equal(s.travel.a.phase,'paused');resume(s,'a');until(s,s.clock+234);arrive(s,'a',to);
}
console.log('Canonical direct legs, gated departure, approval, actual arrival, legacy save, reset and Kevin feed availability passed');
