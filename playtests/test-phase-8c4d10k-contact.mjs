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
const travel=(s,id,operation,extra={})=>adjudicateTravel(s,ok(s,{actor:id,kind:id.startsWith('NPC-')?'npc':'pc',operation,...extra}),reg);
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
const pass={access:true,passageVerified:true}, transport={transportVerified:true};
const watch=(s,a,b)=>travel(s,a,'watch',{other:b,pursuitVerified:true});
const confirm=(s,a)=>travel(s,a,'confirm-contact',{contactVerified:true});
const resolve=(s,a,outcome)=>travel(s,a,'resolve-contact',{outcome,resolutionVerified:true});
const health=(s,id,hp,dead=false)=>tx(s,[{type:'pc-health',id,hp,dead}]);
const initM=s=>tx(s,[{type:'npc-combat-init',id:M,hp:170,conditions:[],resources:{fly:2,teleport:1,mistyStep:3,protectiveMagic:3}}]);
{
 // Offset by a full 6s: opposite walkers meet 447s after second departure,
 // at the midpoint of a shared interval. No teleport or automatic attack.
 let s=make();stage(s,M,E);initM(s);depart(s,'a',G,E);tick(s);depart(s,M,E,G);watch(s,'a',M);
 work(s,'b','source-off','primary');work(s,'b','source-off','primary');
 for(let i=0;i<40;i++)work(s,'c','outlet','fallback','contain');
 assert.equal(s.controlWork.outlet.done,40);
 advance(s,seconds('17:20'),ctx);assert.equal(s.clock,seconds('17:07')+36);
 assert.equal(s.travel.a.elapsed,453);assert.equal(s.travel[M].elapsed,447);assert.equal(s.travelWatches[0].offset,3);
 assert.equal(s.travelWatches[0].phase,'pending');
 reject(s,()=>advance(s,s.clock+6,ctx));reject(s,()=>resume(s,'a'));
 reject(s,()=>travel(s,'a','contact-outcome',{operations:[{type:'pc-health',id:'a',hp:0,dead:false}]}));
 reject(s,()=>resolve(s,'a','hostile'));
 assert.equal(compactState(s).travelWatches[0].phase,'pending');
 for(const mutate of [x=>x.travelWatches[0].position=0,x=>x.travelWatches[0].actors=['a','a'],x=>x.travel[M].elapsed=450]){const x=structuredClone(s);mutate(x);assert.throws(()=>validateSave(x,ctx,reg))}
 s=roundtrip(s);
 confirm(s,'a');assert.equal(s.travelWatches[0].phase,'engaged');
 reject(s,()=>travel(s,'a','contact-outcome',{operations:[{type:'pc-health',id:'b',hp:0,dead:false}]}));
 reject(s,()=>travel(s,'a','contact-outcome',{operations:[{type:'pc-health',id:'a',hp:0,dead:false},{type:'npc-resource-spent',id:M,key:'protectiveMagic',count:4}]}));
 travel(s,'a','contact-outcome',{operations:[{type:'pc-health',id:'a',hp:0,dead:false},{type:'npc-resource-spent',id:M,key:'protectiveMagic',count:1},{type:'resource',id:'a',key:'slot3',delta:-1}]});
 assert.equal(s.world.npcs[M].combat.resources.protectiveMagic,2);assert.equal(s.world.pcs[0].resources.slot3.current,1);
 for(let i=0;i<60;i++)work(s,'c','outlet','fallback','contain');
 assert.equal(s.travel.a.elapsed,453);assert.equal(s.travel[M].elapsed,447);
 resolve(s,M,'hostile');reject(s,()=>resume(s,'a'));
 travel(s,M,'attach',{passenger:{id:'a',kind:'pc'},...transport});
 travel(s,M,'reverse',{...pass,...transport});
 assert.equal(s.travel[M].direction,-1);assert.equal(s.travel.a.direction,1);
 until(s,s.clock+450);assert.equal(s.travel[M].phase,'awaiting-arrival');
 reject(s,()=>arrive(s,M,E));arrive(s,M,E,{passengerArrivalVerified:true});
 assert.equal(s.world.pcs[0].location,E);assert.equal(s.world.pcs[0].hp,0);
 assert.equal(s.world.npcs[M].location,E);assert(!s.world.npcs[M].support?.ready);
 while(!safe(s))tick(s);schedule(s,ok(s,{id:'release',actor:'d',type:'release',seconds:6,consent:true,warned:true}),ctx);tick(s);
 assert.equal(s.status,'victory');assertEnergy(s);assert.equal(s.energy.contained,9012);roundtrip(s);
 console.log('Hostile contact at '+(seconds('17:07')+36)+', partial crossing progress, scoped resource outcomes, rescue and safe release '+s.clock);
}
{
 // Same-edge pursuit at equal pace cannot catch up while target is moving.
 let s=make();stage(s,M,G);depart(s,'a',G,E);until(s,s.clock+60);depart(s,M,G,E);watch(s,M,'a');
 until(s,s.clock+120);assert.equal(s.travelWatches[0].phase,'watching');
 travel(s,'a','pause');advance(s,s.clock+120,ctx);assert.equal(s.travelWatches[0].phase,'pending');
 assert.equal(s.travel.a.elapsed,180);assert.equal(s.travel[M].elapsed,180);
 confirm(s,M);until(s,s.clock+30);resolve(s,M,'peaceful');
 resume(s,'a');travel(s,M,'reverse',pass);until(s,s.clock+180);
 arrive(s,M,G);until(s,s.clock+540);arrive(s,'a',E);assert(!s.travelWatches.length);
 assert.equal(s.world.pcs[0].hp,100);roundtrip(s);
}
{
 // No implicit encounter on unwatched overlap, and unrelated route monitoring is rejected.
 const s=make();stage(s,M,E);depart(s,'a',G,E);depart(s,M,E,G);
 until(s,s.clock+450);assert.equal(s.travel.a.phase,'moving');assert.equal(s.travel[M].phase,'moving');
 watch(s,'a',M);assert.equal(s.travelWatches[0].phase,'pending');assert.equal(s.travelWatches[0].offset,0);
 resolve(s,'a','no-contact');resume(s,'a');resume(s,M);until(s,s.clock+450);arrive(s,M,G);arrive(s,'a',E);
}
{
 let s=make();health(s,'a',0,true);stage(s,M,G);initM(s);
 reject(s,()=>depart(s,M,G,E,{passenger:{id:'a',kind:'pc'}}));
 depart(s,M,G,E,{passenger:{id:'a',kind:'pc'},...transport});
 reject(s,()=>resume(s,'a'));reject(s,()=>arrive(s,'a',E));reject(s,()=>tx(s,[{type:'pc-move',id:'a',location:E}]));
 until(s,s.clock+60);tx(s,[{type:'npc-health',id:M,hp:0,dead:false}]);assert.equal(s.travel[M].phase,'paused');assert.equal(s.travel.a.elapsed,60);
 until(s,s.clock+60);assert.equal(s.travel.a.elapsed,60);s=roundtrip(s);
 tx(s,[{type:'npc-health',id:M,hp:20,dead:false}]);reject(s,()=>resume(s,M));travel(s,M,'resume',{...pass,...transport});
 until(s,s.clock+60);travel(s,M,'pause');travel(s,M,'detach',transport);
 assert.equal(s.travel.a.phase,'paused');assert.equal(s.travel.a.elapsed,120);
 travel(s,M,'attach',{passenger:{id:'a',kind:'pc'},...transport});
 for(const mutate of [x=>x.travel.a.carriedBy='a',x=>x.travel.a.elapsed=121,x=>x.travel.a.direction=-1,x=>x.travel[M].carriedBy='a']){const x=structuredClone(s);mutate(x);assert.throws(()=>validateSave(x,ctx,reg))}
 travel(s,M,'reverse',{...pass,...transport});until(s,s.clock+120);arrive(s,M,G,{passengerArrivalVerified:true});assert.equal(s.world.pcs[0].location,G);assert(s.world.pcs[0].dead);
 depart(s,M,G,E);reject(s,()=>travel(s,M,'abandon',{to:E,access:true,arrivalVerified:true}));travel(s,M,'abandon',{to:G,access:true,arrivalVerified:true});
 depart(s,M,G,E);tick(s);reject(s,()=>travel(s,M,'abandon',{to:G,access:true,arrivalVerified:true}));
 voluntaryReset(s,baseline.pcs.map(p=>p.id));reset(s,ctx);assert.deepEqual(s.travel,{});assert.deepEqual(s.travelWatches,[]);roundtrip(s);
}
{
 const s=make();stage(s,M,T);depart(s,'a',G,E);depart(s,M,T,E);
 reject(s,()=>watch(s,'a',M));until(s,s.clock+120);assert.equal(s.travel.a.elapsed,120);assert.equal(s.travel[M].elapsed,120);
}
console.log('Peaceful cessation, equal-pace pursuit, opt-in contact, reversal, transport, carrier interruption, abandon, save/reset checks passed');
