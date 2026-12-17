import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,queueControlWork,adjudicateNpcSupport,adjudicateNpcCombatAction,adjudicateKevinFeed,interruptControlWork,schedule,advance,acknowledge,adjudicate,seconds,safe,assertEnergy,reset,voluntaryReset} from '../dm/runtime/state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {encodeSave,decodeSave,validateSave} from '../dm/runtime/persistence.mjs';
import {compactState,prepareProposal} from '../dm/ai/interface.mjs';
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

const pools={[R]:{},[K]:{},[A]:{flameStrike:1,wordOfRecall:1},[M]:{fly:2,teleport:1,mistyStep:3,protectiveMagic:3},[X]:{divineAid:3,dispelEvilAndGood:1},[C]:{dispelMagic:1,greaterRestoration:1,counterspell:3},[L]:{dispelMagic:3,counterspell:3}};
const hp={[R]:285,[K]:697,[A]:546,[M]:170,[X]:297,[C]:199,[L]:450};
const index=read('srd/index/monsters.json');for(const [id,base] of [[K,'tarrasque'],[A,'ancient-gold-dragon'],[M,'archmage'],[X,'solar'],[C,'sphinx-of-valor']])assert.equal(hp[id],index.find(x=>x.id===base).hp);
const init=(s,id,extra={})=>tx(s,[{type:'npc-combat-init',id,hp:hp[id],conditions:[],resources:pools[id],...extra}]);
const action=(s,id,ability,extra={})=>adjudicateNpcCombatAction(s,approval(s,{actor:id,location:s.world.npcs[id].location,ability,npcAction:true,...extra}),reg);
const get=(s,id)=>s.world.npcs[id].combat;
const health=(s,id,hp,dead=false)=>tx(s,[{type:'npc-health',id,hp,dead}]);
const cond=(s,id,values)=>tx(s,[{type:'npc-conditions',id,values}]);
{
 let s=make();for(const id of Object.keys(pools)){stage(s,id,E);init(s,id);assert.equal(get(s,id).maxHp,hp[id]);reject(s,()=>init(s,id))}
 reject(s,()=>init(s,H,{hp:20,resources:{}}));
 reject(s,()=>action(s,M,'fly'));authorize(s,M);
 reject(s,()=>action(s,M,'fly',{expectedRevision:s.revision-1}));reject(s,()=>action(s,M,'fly',{npcAction:false}));reject(s,()=>action(s,M,'fly',{location:G}));
 reject(s,()=>action(s,M,'guard'));reject(s,()=>action(s,M,'lightningBolt'));
 action(s,M,'fly');assert.equal(get(s,M).resources.fly,1);reject(s,()=>queue(s,M,'source-off'));reject(s,()=>action(s,M,'fly'));
 action(s,M,'shield');assert.equal(get(s,M).resources.protectiveMagic,2);reject(s,()=>action(s,M,'counterspell'));
 action(s,M,'mistyStep');assert.equal(get(s,M).resources.mistyStep,2);reject(s,()=>action(s,M,'mistyStep'));tick(s);
 queue(s,M,'source-off');action(s,M,'counterspell');const id=s.pending[0].id;
 interruptControlWork(s,approval(s,{id}));reject(s,()=>queue(s,M,'source-off'));reject(s,()=>action(s,M,'fly'));tick(s);
 assert.equal(s.controlWork.fallback,0);action(s,M,'counterspell');assert.equal(get(s,M).resources.protectiveMagic,0);tick(s);
 reject(s,()=>action(s,M,'shield'));action(s,M,'fly');tick(s);reject(s,()=>action(s,M,'fly'));
 assert.equal(s.world.npcs[M].location,E); // spell expenditure alone does not move actor
 s=roundtrip(s);assert.equal(get(s,M).resources.protectiveMagic,0);
 assert(compactState(s,{limit:30}).nearbyNpcs.some(n=>n.id===M&&n.combat.resources.fly===0));
 reject(s,()=>prepareProposal(s,{id:'npc',kind:'npc-combat-action',loop:s.loop,expectedRevision:s.revision,reason:'test',refs:['M-G'],payload:{actor:M}}));
 reject(s,()=>prepareProposal(s,{id:'npc',kind:'transaction',loop:s.loop,expectedRevision:s.revision,reason:'test',refs:['M-G'],payload:{operations:[{type:'npc-resource-spent',id:M,key:'fly',count:1}]}}));
 console.log('Canonical HP parity, main/bonus/reaction budgets, shared Mortimer Shield/Counterspell and no refunded interrupted action');
}
{
 let s=make();stage(s,X,E);init(s,X);authorize(s,X,'protect');
 change(s,{pc:{id:'c',hp:20,dead:false}});const effects=[{type:'pc-health',id:'c',hp:35,dead:false}];
 reject(s,()=>action(s,X,'cureWounds',{operations:[{type:'pc-health',id:'c',hp:101,dead:false}]}));assert.equal(get(s,X).resources.divineAid,3);
 action(s,X,'cureWounds',{operations:effects});assert.equal(s.world.pcs.find(p=>p.id==='c').hp,35);assert.equal(get(s,X).resources.divineAid,2);
 reject(s,()=>action(s,X,'removeCurse'));action(s,X,'guard');tick(s);action(s,X,'lesserRestoration');tick(s);action(s,X,'removeCurse');tick(s);
 reject(s,()=>action(s,X,'cureWounds'));health(s,X,0,true);assert(!s.world.npcs[X].support.ready);reject(s,()=>stage(s,X,E,false));
 health(s,X,297,false);stage(s,X,T);reject(s,()=>action(s,X,'guard'));authorize(s,X,'escort');assert.equal(get(s,X).resources.divineAid,0);action(s,X,'guard');tick(s);
 // Actual restoration and legal arrival are DM inputs; no recharge on death/return.
 s=roundtrip(s);assert.equal(get(s,X).hp,297);assert.equal(get(s,X).resources.divineAid,0);
 console.log('Atomic Solar Divine Aid shared three uses, actual PC health outcome, no restored daily uses after body return');
}
{
 let s=make();stage(s,M,E);init(s,M,{hp:41,resources:{fly:1,teleport:1,mistyStep:2,protectiveMagic:1}});authorize(s,M);
 work(s,M,'source-off');queue(s,M,'source-off');cond(s,M,['Stunned']);assert(!s.pending.length);assert.equal(s.controlWork.fallback,1);
 reject(s,()=>authorize(s,M));cond(s,M,[]);authorize(s,M);reject(s,()=>queue(s,M,'source-off'));tick(s);
 queue(s,M,'source-off');health(s,M,0,false);assert(!s.pending.length);assert(!s.world.npcs[M].dead);assert(!s.world.npcs[M].support.ready);
 tick(s);health(s,M,20);authorize(s,M);work(s,M,'source-off');assert(!s.energy.sourceConnected);
 tx(s,[{type:'npc-resource-spent',id:M,key:'protectiveMagic',count:1}]);reject(s,()=>tx(s,[{type:'npc-resource-spent',id:M,key:'protectiveMagic',count:1}]));
 reject(s,()=>tx(s,[{type:'npc-resource-spent',id:M,key:'fly',count:-1}]));assert.equal(get(s,M).hp,20);
 for(let i=0;i<100;i++)work(s,M,'outlet','fallback','contain');
 while(!safe(s))tick(s);release(s,'d');tick(s);assert.equal(s.status,'victory');assertEnergy(s);s=roundtrip(s);
 assert.equal(get(s,M).resources.fly,1);assert.equal(get(s,M).resources.protectiveMagic,0);assert.equal(get(s,M).hp,20);
 console.log('Stun/downed operator interrupted, actual heal and fresh authorization, preserved partial work and safe release '+s.clock);
}
{
 const s=make();for(const [id,role] of [[A,'protect'],[C,'protect'],[R,'protect'],[L,'operator']]){stage(s,id,E);init(s,id);authorize(s,id,role)}
 action(s,A,'flameStrike');action(s,C,'counterspell');action(s,C,'greaterRestoration');action(s,R,'guard');action(s,R,'readOpening');action(s,L,'dispelMagic');action(s,L,'counterspell');
 tick(s);reject(s,()=>action(s,A,'flameStrike'));reject(s,()=>action(s,C,'greaterRestoration'));action(s,C,'dispelMagic');action(s,A,'wordOfRecall');assert.equal(s.world.npcs[A].location,E);
 authorize(s,R,'operator');queue(s,R,'source-off');reject(s,()=>action(s,R,'guard'));tick(s);
 stage(s,C,T);reject(s,()=>action(s,C,'counterspell'));authorize(s,C,'advise');action(s,C,'counterspell');
 for(const mutate of [x=>x.world.npcs[C].combat.resources.counterspell=4,x=>x.world.npcs[A].combat.hp=547,x=>x.world.npcs[C].combat.conditions=['Stunned']]){const x=structuredClone(s);mutate(x);assert.throws(()=>validateSave(x,ctx,reg))}
 voluntaryReset(s,baseline.pcs.map(p=>p.id));reset(s,ctx);for(const id of [A,C,R,L])assert(!s.world.npcs[id].combat);init(s,A);assert.equal(get(s,A).resources.flameStrike,1);
}
{
 const s=make(),apron='LOC-CI-01';stage(s,K,apron);init(s,K);authorize(s,K,'participant');stage(s,H,apron);authorize(s,H,'handler');
 adjudicateKevinFeed(s,approval(s,{handler:H,handlerKind:'npc',compatibility:'prior-demo',calm:true,willing:true,connected:true,communication:true,access:true,trained:true,ready:true}));
 for(let i=0;i<50;i++)work(s,'c','outlet','fallback','kevin');tick(s);assert.equal(s.energy.consumed,50);
 health(s,K,0,false);assert.equal(s.energy.transfer,null);assert.equal(s.world.npcs[K].dead,false);tick(s);assert.equal(s.energy.consumed,50);assertEnergy(s);
}
console.log('Selected finite NPC support combat ledger, scoped roles, actual health, no extra action, save/reset and Kevin incapacitation checks passed');
