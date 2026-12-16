import assert from 'node:assert/strict';
import * as g from './spatial-combat-screen.mjs';
import {opening} from './spatial-party-opening.mjs';
const p=(id,pos,extras={})=>({id,pos,...extras});
{
 const s=g.create("kevin",{pcs:[p("x",[20,30])],solid:[[25,30]]});
 g.beginRound(s);g.startTurn(s,"boss");g.endTurn(s);g.startTurn(s,"x");
 const plan=g.approach(s,"x",{point:[35,30],range:5,sight:false});assert(plan.reached);assert(!plan.path.some(x=>x.join()==="25,30"));
 assert.equal(g.move(s,"x",plan.path),plan.feet);assert(s.turn.move>=0);
}
{
 const s=g.create("aurelius",{pcs:[p("x",[15,30]),p("y",[20,35])]});
 assert.throws(()=>g.issueSeal(s,"x","westCabinet",{preissue:true}),/unavailable/);
 s.devices.westCabinet.prepared=true;g.issueSeal(s,"x","westCabinet",{preissue:true,elapsed:12});
 assert.equal(s.devices.westCabinet.stock,2);assert.equal(s.actors.x.sealUntil,48);
 assert.throws(()=>g.issueSeal(s,"x","westCabinet",{preissue:true}),/unavailable/);
 g.beginRound(s);g.startTurn(s,"boss");g.endTurn(s);g.auditTick(s);g.startTurn(s,"y");
 g.issueSeal(s,"y","westCabinet");assert.equal(s.turn.action,false);assert.equal(s.devices.westCabinet.stock,1);
}
{
 const s=g.create("kevin",{pcs:[p("x",[20,20],{slots:[0,0,0,0,0,0,1]})]});
 g.beginRound(s);g.startTurn(s,"boss");g.endTurn(s);g.startTurn(s,"x");
 assert.throws(()=>g.selectedSaveSpell(s,"x",{name:"sacredFlame",amount:20,total:0,slot:1}),/unavailable/);
 g.selectedSaveSpell(s,"x",{name:"chainLightning",slot:6,amount:40,total:12,useLR:true});
 assert.equal(s.actors.x.slots[6],0);assert.equal(s.lrSpent,1);assert.equal(s.actors.boss.hp,677);assert.equal(s.turn.action,false);
}
let count=0;const summary={};
for(const boss of ["kevin","aurelius"])for(const party of ["balanced","martial","caster"])
for(const mask of [0,3,5,6,7])for(const preissue of [true,false])for(const seed of [1,2,3,4]) {
 const result=opening({boss,party,mask,preissue,prior:mask!==0,seed});const {s,stats}=result;
 assert(s.round<=3);assert(stats.activation<=2);assert(stats.issued<=4);
 assert.equal(stats.issued,6-s.devices.westCabinet.stock-s.devices.eastCabinet.stock);
 assert(stats.slots<=12);assert(s.lrSpent<=(boss==="kevin"?6:mask===0?5:4));
 for(const a of Object.values(s.actors)){assert(a.hp>=0&&a.hp<=a.max);assert(a.slots.every(x=>x>=0));assert(a.temp>=0)}
 assert.equal(s.turn,null);assert(stats.legendary<=12);if(mask===0)assert.equal(stats.activation+stats.issued,0);
 if(mask===7){const k=[boss,party,preissue?"pre":"during"].join("/");const x=summary[k]??={n:0,both:0,damage:0,down:0,seals:0};x.n++;x.both+=Number(stats.activation===2);x.damage+=result.bossDamage;x.down+=stats.downed;x.seals+=stats.issued;}
 count++;
}
console.log(JSON.stringify(summary));console.log(count+" conditional three-round spatial openings; directed path, seal and spell checks passed");
