import assert from "node:assert/strict";
import {createHall,hallStep,hallMeasure,roarArea,hallBattle,hallPortfolios,pathTo} from "./archivist-hall-screen.mjs";
const party=[{id:"a",role:"fighter",hp:103,ac:19,pos:[5,10,0],wind:4},{id:"b",role:"cleric",hp:91,ac:18,pos:[25,45,0],slots:[0,4,3,3,3,2,1]}];
const make=(opts={})=>{const s=createHall({party,bossPos:[5,30,0],service:true,verified:true,hostilities:true,...opts});return [s,(type,e={})=>hallStep(s,{type,...e})]};
const reject=(s,fn)=>{const before=structuredClone(s);assert.throws(fn);assert.deepEqual(s,before)};
const start=(g,id)=>g("start",{id}),end=(g,id)=>g("end",{id});
{
 const [s,g]=make();
 assert.equal(hallMeasure(s,"boss","b").visible,false);
 assert.deepEqual(roarArea(s),["a"]);
 start(g,"boss");reject(s,()=>g("roar",{saves:[{id:"a",rolls:[1,1],mod:0},{id:"b",rolls:[1,1],mod:0}],damage:40}));
 // Unverified caller flags are overridden by geometry.
 reject(s,()=>g("claw",{target:"b",visible:true,distance:5,rolls:[20,20],damage:20}));end(g,"boss");
 start(g,"a");g("deploy",{id:"a",key:"west"});reject(s,()=>g("deploy",{id:"a",key:"west"}));end(g,"a");
 start(g,"b");g("guide",{id:"b",key:"guideW"});assert(s.hall.objects.guideW.closed);end(g,"b");
 start(g,"boss");end(g,"boss");start(g,"a");g("deploy",{id:"a",key:"west"});assert.equal(hallMeasure(s,"boss","a").screened,true);assert.equal(hallMeasure(s,"boss","a").cover,2);
 reject(s,()=>g("move",{id:"a",path:[[5,15,0]]}));end(g,"a");
 start(g,"b");reject(s,()=>g("move",{id:"b",path:[[25,50,0]]}));g("guide",{id:"b",key:"guideW"});g("move",{id:"b",path:[[25,50,0]]});end(g,"b");
 start(g,"boss");g("move",{id:"boss",path:[[5,25,5],[5,25,10],[5,25,15],[5,30,20]]});assert.equal(hallMeasure(s,"boss","a").screened,false);assert.equal(s.turn.move,40);
 g("move",{id:"boss",path:[[5,25,15],[5,20,10],[5,20,5],[5,20,0]]});g("objectClaw",{key:"west",roll:20,damage:40});assert.equal(s.hall.objects.west.hp,0);assert.equal(hallMeasure(s,"boss","a").cover,0);
}
{
 const [s,g]=make({predeployed:["west"]});
 start(g,"boss");g("roar",{saves:[{id:"a",rolls:[1,20],mod:0,screened:false}],damage:40});assert.equal(s.pcs.a.frightenedUntil,0);end(g,"boss");
 start(g,"a");end(g,"a");start(g,"b");end(g,"b");
 start(g,"boss");g("roar",{saves:[{id:"a",rolls:[1,1],mod:0}],damage:40});assert(s.pcs.a.paralyzedUntil>0);end(g,"boss");
 start(g,"a");reject(s,()=>g("move",{id:"a",path:[[5,5,0]]}));g("repeat",{id:"a",rolls:[1,20],mod:0});assert.equal(s.pcs.a.paralyzedUntil,0);end(g,"a");start(g,"b");end(g,"b");
 start(g,"boss");g("roar",{saves:[{id:"a",rolls:[1,1],mod:0}],damage:40});assert.equal(s.pcs.a.hp,83);assert(s.pcs.a.prone);end(g,"boss");
}
{
 const [s,g]=make({party:[{...party[0],pos:[5,25,0]},{...party[1],pos:[40,40,0]}],bossPos:[40,35,0]});
 start(g,"boss");end(g,"boss");start(g,"a");reject(s,()=>g("disconnect",{id:"a",key:"binding",access:true,distance:0}));g("disconnect",{id:"a",key:"regulator"});end(g,"a");
 // Illegal Prowl destination in a solid shelf, even with caller's claim.
 reject(s,()=>g("prowl",{destination:[15,30,0],target:"a",destinationVisible:true,unoccupied:true,rolls:[20,20],damage:20}));
 start(g,"b");g("disconnect",{id:"b",key:"shield"});end(g,"b");start(g,"boss");end(g,"boss");start(g,"a");g("disconnect",{id:"a",key:"regulator"});assert(!s.controls.regulator.connected);end(g,"a");
 start(g,"b");g("disconnect",{id:"b",key:"shield"});assert(!s.controls.shield.connected);assert.equal(s.boss.temp,0);end(g,"b");
 g("prowl",{destination:[40,45,0],target:"b",rolls:[20,20],damage:20});assert.deepEqual(s.hall.pos.boss,[40,45,0]);
}
{
 const [s,g]=make({party:[{...party[0],pos:[40,5,0]},{...party[1],pos:[45,5,0]}],bossPos:[40,10,0]});start(g,"boss");g("roar",{saves:[{id:"a",rolls:[1,1],mod:0},{id:"b",rolls:[1,1],mod:0}],damage:40});end(g,"boss");
 start(g,"a");reject(s,()=>g("move",{id:"a",path:[[40,10,0]]}));reject(s,()=>g("move",{id:"a",path:[[40,0,0]]}));g("disengage",{id:"a"});g("move",{id:"a",path:[[40,0,0]]});g("exit",{id:"a"});assert.equal(s.pcs.a.scene,"LOC-AR-02/south-boundary");assert(!roarArea(s).includes("a"));end(g,"a");
}
const summary=[];
for(const portfolio of Object.keys(hallPortfolios))for(const fresh of [true,false]){
 const rows=Array.from({length:8},(_,i)=>hallBattle({portfolio,fresh,seed:i+1}));
 assert(rows.every(r=>r.rounds<=20&&r.roars<=3&&r.deaths<=4&&r.exits<=4));
 summary.push({portfolio,fresh,...Object.fromEntries(["deaths","standing","damage","moves","prowls","teleports","deployments","cutoffs","exits","objectHits"].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)])),outcomes:Object.fromEntries([...new Set(rows.map(r=>r.outcome))].map(k=>[k,rows.filter(r=>r.outcome===k).length]))});
}
console.log(JSON.stringify(summary));console.log("80 four-PC spatial hall trials; screen, guide, flight, reach, panel, roar and boundary guards passed");
