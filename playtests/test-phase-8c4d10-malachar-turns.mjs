import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createMalachar,malacharStep,malacharBattle,portfolios,anchorActive} from "./malachar-turn-screen.mjs";
import {createRuntime,schedule,advance,acknowledge,seconds,safe,assertEnergy} from "../dm/runtime/state.mjs";
const party=[{id:"a",hp:103,ac:19,role:"fighter",wind:4,attackLimit:3},{id:"b",hp:91,ac:18,role:"cleric",slots:[0,4,3,3,3,2,1]},{id:"c",hp:103,ac:20,role:"paladin",lay:55,attackLimit:2}];
const make=(opts={})=>{const s=createMalachar({party,verified:true,...opts});return [s,(type,e={})=>malacharStep(s,{type,...e})]};
const reject=(s,fn)=>{const before=structuredClone(s);assert.throws(fn);assert.deepEqual(s,before)};
const start=(g,id)=>g("start",{id,recharge:1}),end=(g,id)=>g("end",{id});
const hit=(g,id,damage=100,extra={})=>g("attack",{id,visible:true,distance:5,range:5,attuned:true,hits:[{rolls:[20,20],bonus:9,damage,...extra}]});
{
 const [s,g]=make({divine:["a"],swordHolder:"a"});
 start(g,"boss");end(g,"boss");start(g,"a");hit(g,"a",50,{execute:true});assert.equal(s.boss.hp,450);assert(s.sword.spent);end(g,"a");
 start(g,"b");hit(g,"b",100);assert.equal(s.boss.hp,450);end(g,"b");start(g,"c");end(g,"c");start(g,"boss");end(g,"boss");
 start(g,"a");hit(g,"a",150);assert.equal(s.boss.hp,300);end(g,"a");start(g,"b");end(g,"b");start(g,"c");end(g,"c");start(g,"boss");assert.equal(s.boss.hp,400);
}
{
 const [s,g]=make({bellHolder:"b",swordHolder:"c"});
 start(g,"boss");end(g,"boss");start(g,"a");end(g,"a");start(g,"b");g("bell",{id:"b",magicLegal:true,inRange:true});assert(!anchorActive(s,"life")&&!anchorActive(s,"form")&&anchorActive(s,"power")&&anchorActive(s,"rule"));end(g,"b");
 start(g,"c");hit(g,"c",0,{execute:true});assert(s.boss.dead&&s.boss.pending);end(g,"c");start(g,"boss");assert(s.boss.dead);end(g,"boss");
 start(g,"a");end(g,"a");start(g,"b");end(g,"b");start(g,"c");end(g,"c");g("bellRange",{verified:true,inRange:false});start(g,"boss");assert.equal(s.boss.body,2);assert.equal(s.boss.hp,450);assert(!s.boss.pending&&s.sword.spent&&s.bell.spent);
}
{
 const [s,g]=make({bellHolder:"b",swordHolder:"c",shearsHolder:"a"});
 start(g,"boss");end(g,"boss");start(g,"a");end(g,"a");start(g,"b");g("bell",{id:"b",magicLegal:true,inRange:true});end(g,"b");start(g,"c");hit(g,"c",0,{execute:true});end(g,"c");
 start(g,"boss");end(g,"boss");start(g,"a");g("shears",{id:"a",key:"life",identified:true,magicLegal:true,access:true,distance:5});assert(!s.boss.pending);end(g,"a");start(g,"b");end(g,"b");start(g,"c");end(g,"c");g("bellRange",{verified:true,inRange:false});start(g,"boss");assert(s.boss.dead);assert.equal(s.boss.body,1);
}
{
 const [s,g]=make();
 start(g,"boss");end(g,"boss");start(g,"a");g("disconnect",{id:"a",key:"power",access:true,distance:5});end(g,"a");start(g,"b");g("disconnect",{id:"b",key:"form",access:true,distance:5});end(g,"b");start(g,"c");g("disconnect",{id:"c",key:"form",access:true,distance:5});end(g,"c");
 start(g,"boss");g("repair",{id:"boss",key:"power",access:true,distance:5});assert(!anchorActive(s,"power"));reject(s,()=>g("repair",{id:"boss",key:"power",access:true,distance:5}));end(g,"boss");
 start(g,"a");g("housingAttack",{id:"a",key:"form",access:true,distance:5,rolls:[20,20],bonus:9,damage:60,damageType:"slashing"});end(g,"a");start(g,"b");hit(g,"b",150);end(g,"b");start(g,"c");end(g,"c");
 start(g,"boss");g("repair",{id:"boss",key:"power",access:true,distance:5});assert(anchorActive(s,"power"));assert.equal(s.boss.hp,300);end(g,"boss");
 start(g,"a");end(g,"a");start(g,"b");end(g,"b");start(g,"c");end(g,"c");start(g,"boss");assert.equal(s.boss.hp,400);reject(s,()=>g("repair",{id:"boss",key:"form",access:true,distance:5}));
}
{
 const [s,g]=make({learned:["a"]});
 start(g,"boss");g("pwk",{target:"a",visible:true,distance:5,damage:12});assert.equal(s.pcs.a.hp,91);reject(s,()=>g("pwk",{target:"b",visible:true,distance:5}));end(g,"boss");
 start(g,"a");g("study",{id:"a",ally:"b",distance:5,seesOrHears:true,allyDistance:5,signal:true});end(g,"a");
 g("explain",{target:"b",hearing:true,distance:5,mod:7,rolls:[1,20]});assert.equal(s.pcs.b.incapUntil,0);assert(!s.warnings.b);
 start(g,"b");g("ward",{id:"b",target:"c",visible:true,distance:5});end(g,"b");
 g("legendScepter",{target:"c",visible:true,distance:5,rolls:[20,20],damage:100});assert.equal(s.pcs.c.hp,3);start(g,"c");end(g,"c");
 start(g,"boss");g("disintegrate",{target:"c",visible:true,distance:5,rolls:[1,1],mod:0,damage:80});assert.equal(s.pcs.c.hp,1);assert(!s.pcs.c.disintegrated);end(g,"boss");
}
{
 const [s,g]=make();
 start(g,"boss");g("catastrophe",{telegraphed:true,exactArea:true,saves:[{id:"a",inArea:true,rolls:[1,1],mod:0}],damage:20});assert(!s.boss.catastrophe);end(g,"boss");
 start(g,"a");end(g,"a");g("explain",{target:"a",hearing:true,distance:5,mod:0,rolls:[1,1]});start(g,"b");end(g,"b");start(g,"c");end(g,"c");
 start(g,"boss");assert(!s.boss.catastrophe);g("meteor",{exactArea:true,fourVisiblePoints:true,objectsResolved:true,saves:[{id:"b",inArea:true,rolls:[20,20],mod:10}],fire:20,bludgeoning:20});assert.equal(s.pcs.b.hp,71);end(g,"boss");
 start(g,"a");reject(s,()=>hit(g,"a"));end(g,"a");assert.equal(s.pcs.a.incapUntil,0);
}
{
 const [s,g]=make({hostile:false});
 start(g,"boss");end(g,"boss");for(const [id,stage] of [["a","overload"],["b","consequence"],["c","alternative"]]){start(g,id);g("negotiate",{id,stage,communication:true,evidence:true,capacity:true,timing:true});end(g,id)}
 start(g,"boss");g("agree",{consent:true});g("surrender",{id:"boss",custody:true});assert(s.agreement&&!s.boss.scepter&&s.sourceConnected);end(g,"boss");
 start(g,"a");hit(g,"a",10);assert(s.hostile&&!s.agreement);end(g,"a");
}
// Direct actual runtime integration, with conditional uninterrupted remote operator,
// no competing control operations or combat damage at the outlet.
const read=x=>JSON.parse(readFileSync(new URL("../"+x,import.meta.url),"utf8"));
const ctx={config:read("finale/energy-config.json"),events:read("timeline/events.json"),allowedFlags:read("world/travel.json").flags};
const baseline={pcs:party.map(p=>({id:p.id,hp:p.hp,maxHp:p.hp,dead:false})),flags:["seal-intact"],npcs:{},items:{}};
const runTo=(s,target)=>{while(s.status==="active"){for(const d of [...s.decisions])acknowledge(s,d.id,"fixture adjudicated; no additional changes");if(s.clock>=target)break;advance(s,target,ctx)}return s};
const approve=(s,type,duration,extra={})=>schedule(s,{id:type+"-"+s.revision,actor:"c",type,seconds:duration,evidence:"fixture: actual accessible console and uninterrupted dedicated operator",dmApproved:true,...extra},ctx);
{
 const r=runTo(createRuntime({...ctx,baseline}),seconds("17:00"));
 const [s,g]=make({cut:["life","form"],swordHolder:"a",party:party.map(p=>p.id==="c"?{...p,scene:"LOC-CI-05"}:p)});
 start(g,"boss");end(g,"boss");start(g,"a");hit(g,"a",0,{execute:true});end(g,"a");start(g,"b");end(g,"b");start(g,"c");end(g,"c");
 assert(s.boss.dead&&!s.boss.pending&&r.energy.sourceConnected&&!safe(r));runTo(r,seconds("17:00")+6);assert.equal(r.energy.stored,9004);
 reject(r,()=>approve(r,"source-off",6));approve(r,"source-off",12);runTo(r,seconds("17:00")+12);assert(r.energy.sourceConnected);runTo(r,seconds("17:00")+18);assert(!r.energy.sourceConnected);assert.equal(r.energy.stored,9012);g("sourceState",{verified:true,connected:r.energy.sourceConnected});assert(!s.sourceConnected&&anchorActive(s,"power"));assert(!safe(r));
 approve(r,"release",6,{consent:true,warned:true});runTo(r,seconds("17:00")+24);assert.equal(r.status,"active");assert(!r.energy.safeguardDisengaged);
 approve(r,"outlet",600,{sink:"contain"});runTo(r,seconds("17:34"));assert(safe(r));assert.equal(r.energy.contained,9012);assertEnergy(r);assert.equal(r.status,"active");
 approve(r,"release",6,{consent:true,warned:true});runTo(r,seconds("17:34")+6);assert.equal(r.status,"victory");assertEnergy(r);
}
{
 const [s,g]=make({party:party.map(p=>p.id==="a"?{...p,hp:100,temp:50}:p)});
 start(g,"boss");g("pwk",{target:"a",visible:true,distance:5});assert(s.pcs.a.dead);assert.equal(s.pcs.a.temp,50);end(g,"boss");
}
{
 const r=runTo(createRuntime({...ctx,baseline}),seconds("16:45"));
 const [s,g]=make({hostile:false});
 start(g,"boss");end(g,"boss");for(const [id,stage] of [["a","overload"],["b","consequence"],["c","alternative"]]){start(g,id);g("negotiate",{id,stage,evidence:true,communication:true,capacity:true,timing:true});end(g,id)}
 start(g,"boss");g("agree",{consent:true});end(g,"boss");start(g,"a");end(g,"a");start(g,"b");end(g,"b");start(g,"c");end(g,"c");
 runTo(r,seconds("16:45")+12);assert(s.agreement&&r.energy.sourceConnected);
 // Conditional actual 15-minute travel CI-03 -> CI-05, separately authorized.
 g("travel",{id:"c",verified:true,actualTravel:true,scene:"LOC-CI-05"});runTo(r,r.clock+900);
 approve(r,"source-off",60);runTo(r,r.clock+60);g("sourceState",{verified:true,connected:r.energy.sourceConnected});
 assert(!s.sourceConnected&&s.boss.hp===450&&anchorActive(s,"life")&&anchorActive(s,"form")&&anchorActive(s,"rule"));
 approve(r,"outlet",600,{sink:"return"});runTo(r,r.clock+600);runTo(r,seconds("17:45"));assert(safe(r));
 approve(r,"release",60,{consent:true,warned:true});runTo(r,r.clock+60);assert.equal(r.status,"victory");assertEnergy(r);
}
const summary=[];
for(const portfolio of Object.keys(portfolios))for(const fresh of [true,false]){
 const rows=Array.from({length:12},(_,i)=>malacharBattle({portfolio,fresh,seed:i+1}));
 assert(rows.every(r=>r.rounds<=20&&r.deaths<=4&&r.spells<=3&&r.counters<=3));
 summary.push({portfolio,fresh,...Object.fromEntries(["deaths","standing","damage","blocked","returns","spells","counters"].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)])),outcomes:Object.fromEntries([...new Set(rows.map(r=>r.outcome))].map(k=>[k,rows.filter(r=>r.outcome===k).length]))});
}
console.log(JSON.stringify(summary));console.log("120 Malachar turn trials; anchors, artifact, daily powers, negotiation and actual finale runtime guards passed");
