import assert from "node:assert/strict";
import {createReception,spatialStep,measure,teleportTargets,receptionBattle} from "./executioner-reception-screen.mjs";
const party=[{id:"a",hp:103,ac:19,pos:[10,20,0],role:"fighter"},{id:"b",hp:91,ac:18,pos:[50,25,0],role:"cleric"}];
const make=(opts={})=>{const s=createReception({party,screenAccess:true,...opts});return [s,(type,e={})=>spatialStep(s,{type,...e})]};
const reject=(s,fn)=>{const prev=structuredClone(s);assert.throws(fn);assert.deepEqual(s,prev)};
{
 const [s,go]=make();go("start",{id:"boss"});go("notice",{audible:true});go("end",{id:"boss"});
 go("start",{id:"a"});go("deploy",{id:"a",key:"west"});assert.equal(s.space.screens.west.deployed,false);reject(s,()=>go("deploy",{id:"a",key:"west"}));go("end",{id:"a"});
 go("start",{id:"b"});reject(s,()=>go("deploy",{id:"b",key:"east"}));go("end",{id:"b"});
 go("start",{id:"boss"});go("end",{id:"boss"});go("start",{id:"a"});go("deploy",{id:"a",key:"west"});assert.equal(s.space.screens.west.deployed,true);
 assert.equal(measure(s,"boss","a").visible,false);reject(s,()=>go("move",{id:"a",path:[[15,20,0]]}));go("end",{id:"a"});
 go("start",{id:"b"});go("end",{id:"b"});go("start",{id:"boss"});
 reject(s,()=>go("bow",{target:"a",visible:true,distance:5,rolls:[1,1],mod:0,piercing:20,radiant:40}));
 go("move",{id:"boss",path:[[30,25,5],[30,25,10],[30,25,15],[30,25,20],[25,25,20],[20,25,20]]});
 assert.equal(measure(s,"boss","a").visible,true);assert.equal(s.turn.move,120);
 go("screenSword",{key:"west",roll:20,slash:32,radiant:20});assert.equal(s.space.screens.west.hp,0);
 go("end",{id:"boss"});
}
{
 const [s,go]=make({predeployed:["west"]});go("start",{id:"boss"});go("notice",{audible:true});go("end",{id:"boss"});go("start",{id:"a"});go("end",{id:"a"});go("start",{id:"b"});go("end",{id:"b"});go("start",{id:"boss"});go("end",{id:"boss"});go("start",{id:"a"});go("end",{id:"a"});
 assert.deepEqual(teleportTargets(s,[20,20,0]),[]);assert.deepEqual(teleportTargets(s,[10,25,0]),["a"]);
 reject(s,()=>go("teleport",{destination:[10,25,0],saves:[{id:"a",rolls:[1,1],mod:0}],damage:10})); // hidden destination
 reject(s,()=>go("teleport",{destination:[20,20,0],saves:[{id:"a",rolls:[1,1],mod:0}],damage:10}));
 go("teleport",{destination:[20,20,0],saves:[],damage:10});assert.deepEqual(s.space.pos.boss,[20,20,0]);assert.equal(s.pcs.a.hp,103);assert.equal(s.boss.legendary,2);
}
{
 const [s,go]=make({bossPos:[20,20,0]});go("start",{id:"boss"});go("notice",{audible:true});go("end",{id:"boss"});go("start",{id:"a"});
 reject(s,()=>go("move",{id:"a",path:[[5,20,0]]}));go("disengage",{id:"a"});go("move",{id:"a",path:[[5,20,0]]});assert.equal(s.turn.move,25);
 reject(s,()=>go("exit",{id:"a"}));
}
const summaries=[];
for(const portfolio of ["raw","reviewed","method","sealed"])for(const fresh of [true,false])for(const shelter of [false,true]){
 const rows=Array.from({length:8},(_,i)=>receptionBattle({seed:i+1,portfolio,fresh,shelter}));
 summaries.push({portfolio,fresh,shelter,...Object.fromEntries(["deaths","exits","moves","teleports","destroyed","deployments","bodyDamage"].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)])),outcomes:Object.fromEntries([...new Set(rows.map(r=>r.outcome))].map(k=>[k,rows.filter(r=>r.outcome===k).length]))});
 assert(rows.every(r=>r.rounds<=20&&r.deaths<=4&&r.exits===0));
}
for(const portfolio of ["raw","reviewed","method","sealed"])for(let seed=1;seed<=8;seed++){
 const r=receptionBattle({portfolio,seed,withdraw:true});assert.equal(r.outcome,"local-withdrawal");assert.equal(r.exits,4);assert.equal(r.deaths,0);
}
console.log(JSON.stringify(summaries));
console.log("160 reception policy trials (128 fights, 32 boundary withdrawals), spatial and transactional checks passed");
