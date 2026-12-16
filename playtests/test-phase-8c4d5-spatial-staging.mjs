import assert from 'node:assert/strict';
import * as g from './spatial-combat-screen.mjs';
import {opening} from './spatial-party-opening.mjs';
{
 const s=g.create("kevin",{pcs:[{id:"x",pos:[25,30]}]});
 s.devices.westCabinet.prepared=true;
 g.issueSeal(s,"x","westCabinet",{preissue:true,elapsed:12});
 assert.throws(()=>g.stageWalk(s,"x",[[25,35]]),/authorized/);
 assert.throws(()=>g.stageWalk(s,"x",[[30,30]],{authorized:true,calm:true}),/illegal move/);
 assert.equal(s.stagingSeconds,undefined);
 assert.equal(g.stageWalk(s,"x",[[25,35]],{authorized:true,calm:true}),5);
 assert.equal(g.stageWalk(s,"x",[[25,40]],{authorized:true,calm:true}),5);
 assert.throws(()=>g.stageWalk(s,"x",[[25,45]],{authorized:true,calm:true}),/interval exhausted/);
 assert.equal(s.actors.x.sealUntil,48);
 assert.equal(s.round,0);assert.equal(s.turn,null);assert.equal(s.stagingSeconds,12);
}
{
 const overlapped=g.create("aurelius");
 assert.equal(g.controlReady(overlapped,"prism"),false);
 const clear=g.create("aurelius",{anchor:[40,50],pcs:[{id:"x",pos:[50,40]}]});
 assert.equal(g.controlReady(clear,"prism"),true);
 g.beginRound(clear);g.startTurn(clear,"boss");
 g.move(clear,"boss",[[40,45]]);assert.equal(g.controlReady(clear,"prism"),false);
 g.endTurn(clear);g.auditTick(clear);g.startTurn(clear,"x");
 assert.throws(()=>g.activateDevice(clear,"x","prism"),/prism range\/line/);
 assert.equal(clear.turn.action,true);
}
assert.throws(()=>opening({strategy:"staged",preissue:false}),/bad staging/);
let n=0;const summary={};
const boards=[["kevin",false,"Kevin"],["aurelius",false,"Aurelius default"],["aurelius",true,"Aurelius north"],["aurelius","south","Aurelius south"]];
for(const [boss,clearPrism,label] of boards)for(const party of ["balanced","martial","caster"])
for(const strategy of ["fixed","adaptive","staged"])for(const seed of [1,2,3,4]){
 const r=opening({boss,clearPrism,party,strategy,seed});const {s,stats}=r;
 assert.equal(stats.issued,4);assert.equal(s.devices.westCabinet.stock+s.devices.eastCabinet.stock,2);
 assert(stats.activation<=2);assert.equal(stats.activations.length,stats.activation);assert.equal(new Set(stats.activations.map(x=>x.op)).size,stats.activation);
 assert(stats.coverage<=2&&stats.fullCoverage<=stats.coverage);
 assert(stats.stagedFeet<=60&&stats.stagedSeconds<=12);
 assert.equal(s.stagingSeconds??0,stats.stagedSeconds);
 if(strategy!=="staged")assert.equal(stats.stagedFeet+stats.stagedSeconds,0);
 for(const e of stats.activations){
  if(e.op==="prism"){const [x,y]=e.bossPos;assert(!(50>=x&&50<=x+15&&45>=y&&45<=y+15));}
  assert(e.round>=1&&e.round<=3);
 }
 const key=[label,strategy].join("/"),v=summary[key]??={n:0,both:0,coverage:0,damage:0,down:0};v.n++;v.both+=Number(stats.activation===2);v.coverage+=stats.coverage;v.damage+=r.bossDamage;v.down+=stats.downed;
 n++;
}
for(const boss of ["kevin","aurelius"])for(const party of ["balanced","martial","caster"])for(const strategy of ["fixed","adaptive"])for(const seed of [1,2,3,4]){
 const r=opening({boss,party,strategy,seed,preissue:false});const {stats,s}=r;
 assert(stats.issued<=4&&stats.activation<=2);assert.equal(stats.issued,6-s.devices.westCabinet.stock-s.devices.eastCabinet.stock);assert.equal(stats.stagedFeet+stats.stagedSeconds,0);
 const key=[boss+" during",strategy].join("/"),v=summary[key]??={n:0,both:0,coverage:0,damage:0,down:0};v.n++;v.both+=Number(stats.activation===2);v.coverage+=stats.coverage;v.damage+=r.bossDamage;v.down+=stats.downed;n++;
}
console.log(JSON.stringify(summary));console.log(n+" conditional staging and reassignment openings; timing, prism clearance, stock and overlap checks passed");
