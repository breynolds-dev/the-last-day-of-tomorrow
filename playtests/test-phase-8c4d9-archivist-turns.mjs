import assert from "node:assert/strict";
import {createArchivist,archivistStep,archivistBattle,portfolios} from "./archivist-turn-screen.mjs";
const party=[{id:"a",hp:103,ac:19,role:"fighter",attackLimit:3,wind:4},{id:"b",hp:91,ac:18,role:"cleric",slots:[0,4,3,3,3,2,1]}];
const newState=(opts={})=>{const s=createArchivist({party,...opts});return [s,(type,e={})=>archivistStep(s,{type,...e})]};
const reject=(s,fn)=>{const prev=structuredClone(s);assert.throws(fn);assert.deepEqual(s,prev)};
const start=(go,id)=>go("start",{id}),end=(go,id)=>go("end",{id});
const salvo=(go,n,saves)=>go("roar",{exactArea:true,area:["a","b"],saves,damage:40});
const saves=(a=[1,20],b=[1,1])=>[{id:"a",mod:0,rolls:a,screened:true},{id:"b",mod:0,rolls:b}];
{
 const [s,go]=newState({verified:true,hostilities:true,learned:["a"]});
 start(go,"boss");assert.equal(s.boss.temp,40);assert.equal(s.boss.legendary,4);
 salvo(go,1,saves());assert.equal(s.pcs.a.frightenedUntil,0);assert.equal(s.pcs.b.frightenedUntil,60);
 reject(s,()=>salvo(go,1,saves()));end(go,"boss");
 start(go,"a");go("study",{id:"a",ally:"b",distance:5,seesOrHears:true,allyDistance:5,signal:true});end(go,"a");
 go("paper",{target:"a",distance:5,visible:true,rolls:[1,1],mod:0});assert.equal(s.boss.legendary,3);
 start(go,"b");end(go,"b");go("years",{target:"a",distance:5,visible:true,rolls:[1,1],mod:0});assert.equal(s.pcs.a.exhaustion,1);
 start(go,"boss");salvo(go,2,saves([20,20],[1,1]));assert.equal(s.boss.roars,2);assert(s.pcs.a.paralyzedUntil>0);assert(s.pcs.b.paralyzedUntil>0);end(go,"boss");
 start(go,"a");reject(s,()=>go("study",{id:"a",distance:5,seesOrHears:true}));reject(s,()=>end(go,"a"));go("repeat",{id:"a",mod:5,rolls:[20,20],screened:true});assert.equal(s.pcs.a.paralyzedUntil,0);end(go,"a");assert.equal(s.pcs.a.paper,null);
 start(go,"b");go("repeat",{id:"b",mod:5,rolls:[1,20]});assert(s.pcs.b.paralyzedUntil>0);end(go,"b");
 start(go,"boss");salvo(go,3,saves([1,1],[20,20]));assert.equal(s.pcs.a.hp,83);assert.equal(s.pcs.b.hp,71);assert(s.pcs.a.prone);assert.equal(s.boss.roars,3);end(go,"boss");
}
{
 const [s,go]=newState({verified:true,hostilities:true});
 start(go,"boss");end(go,"boss");start(go,"a");go("disconnect",{id:"a",key:"shield",access:true,distance:5});reject(s,()=>go("disconnect",{id:"a",key:"shield",access:true,distance:5}));end(go,"a");
 start(go,"b");go("disconnect",{id:"b",key:"shield",access:true,distance:5});assert.equal(s.boss.temp,0);assert.equal(s.controls.shield.connected,false);end(go,"b");
 go("travel",{id:"boss",verified:true,actualTravel:true,scene:"LOC-AR-01"});assert.equal(s.boss.legendary,3);assert.equal(s.boss.lr,3);
 go("travel",{id:"boss",verified:true,actualTravel:true,scene:"LOC-AR-02"});assert.equal(s.boss.legendary,3);assert.equal(s.boss.lr,3);start(go,"boss");assert.equal(s.boss.legendary,4);assert.equal(s.boss.temp,0);
}
{
 const [s,go]=newState({verified:true,hostilities:true,disabled:["regulator","binding"]});
 start(go,"boss");end(go,"boss");start(go,"a");end(go,"a");go("paper",{target:"a",visible:true,distance:5,rolls:[1,1],mod:0});assert.equal(s.boss.legendary,2);
 start(go,"b");const slot=s.pcs.b.slots[4];go("spell",{id:"b",visible:true,distance:5,range:30,slot:4,dc:17,mod:11,rolls:[1,1],useLR:true,half:true,parts:[["necrotic",40]],counter:{visible:true,distance:5,components:true,mod:0,rolls:[1,1]}});
 assert.equal(s.pcs.b.slots[4],slot);assert.equal(s.boss.lr,4);assert.equal(s.boss.counter,2);assert.equal(s.log.find(x=>x.type==="counterspell").level,3);reject(s,()=>go("spell",{id:"b",visible:true,distance:5,slot:4}));end(go,"b");
 start(go,"boss");end(go,"boss");start(go,"a");end(go,"a");start(go,"b");
 go("spell",{id:"b",visible:true,distance:5,range:30,slot:4,dc:17,mod:11,rolls:[1,1],useLR:true,half:true,parts:[["necrotic",40]],counter:{visible:true,distance:5,components:true,mod:10,rolls:[20,20]}});
 assert.equal(s.pcs.b.slots[4],slot-1);assert.equal(s.boss.lr,3);assert.equal(s.boss.temp,30);assert.equal(s.boss.counter,1);end(go,"b");
}
{
 const [s,go]=newState();
 start(go,"boss");reject(s,()=>go("claw",{target:"a",visible:true,distance:5,rolls:[20,20],damage:30}));
 go("warning",{id:"a",received:true});end(go,"boss");
 start(go,"a");go("credential",{id:"a",kind:"staff",verified:true,received:true,actualDuty:true,compliant:true});end(go,"a");
 reject(s,()=>go("misconduct",{id:"a",verified:true,continued:true}));
 go("loan",{id:"a",verified:true,signed:true,actualTransfer:true,item:"ART-08",due:"18:00"});
 reject(s,()=>go("loan",{id:"b",verified:true,signed:true,actualTransfer:true,item:"ART-08",due:"18:00"}));
 start(go,"b");go("proposal",{id:"b",evidence:true,credible:true,nonviolent:true});end(go,"b");start(go,"boss");
 go("undertaking",{consent:true,honored:true});reject(s,()=>go("roar",{exactArea:true,area:["a","b"],saves:[]}));end(go,"boss");
 start(go,"a");go("attack",{id:"a",visible:true,distance:5,range:5,hits:[{rolls:[20,20],bonus:9,parts:[["slashing",10]]}]});assert.equal(s.undertaking,null);assert.equal(s.pcs.a.duty,false);end(go,"a");go("prowl",{target:"a",visible:true,distance:5,destinationVisible:true,unoccupied:true,teleportDistance:30,rolls:[20,20],damage:20});
}
{
 const [s,go]=newState({verified:true,hostilities:true,learned:["a"]});
 start(go,"boss");salvo(go,1,saves([20,20],[20,20]));end(go,"boss");start(go,"a");end(go,"a");start(go,"b");end(go,"b");
 start(go,"boss");salvo(go,2,saves([20,20],[1,1]));end(go,"boss");
 start(go,"a");go("study",{id:"a",ally:"b",distance:5,seesOrHears:true,allyDistance:5,signal:true});end(go,"a");
 start(go,"b");go("repeat",{id:"b",mod:0,rolls:[1,20]});assert.equal(s.pcs.b.paralyzedUntil,0);assert(!s.warnings.b);assert(s.log.some(x=>x.kind==="repeat"&&x.warning));end(go,"b");
 reject(s,()=>go("prowl",{target:"a",visible:true,distance:5,destinationVisible:false,unoccupied:true,teleportDistance:30,rolls:[20,20],damage:20}));
 go("prowl",{target:"a",visible:true,distance:5,teleportDistance:0,rolls:[20,20],damage:20});assert.equal(s.pcs.a.hp,83);
}
const summary=[];
for(const portfolio of Object.keys(portfolios))for(const fresh of [true,false]){
 const rows=Array.from({length:12},(_,i)=>archivistBattle({portfolio,fresh,seed:i+1}));
 assert(rows.every(r=>r.rounds<=20&&r.roars<=3&&r.counters<=3&&r.deaths<=4&&r.standing<=4));
 summary.push({portfolio,fresh,...Object.fromEntries(["deaths","standing","damage","roars","counters","blocked","repeat"].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)])),outcomes:Object.fromEntries([...new Set(rows.map(r=>r.outcome))].map(k=>[k,rows.filter(r=>r.outcome===k).length]))});
}
console.log(JSON.stringify(summary));console.log("120 four-PC Archivist turn trials; sequence, save, reaction, jurisdiction, resource and travel guards passed");
