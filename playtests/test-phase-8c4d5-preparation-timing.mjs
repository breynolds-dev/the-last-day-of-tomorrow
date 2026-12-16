import assert from 'node:assert/strict';
import {dayPlan,tactical,required,npcPresent,distance} from './preparation-timing.mjs';
import {summarize,trial} from './mixed-party-screen.mjs';
const granted=b=>Object.fromEntries(required[b].map(k=>[k,true]));
const k=dayPlan('kevin',{permissions:granted('kevin')}),a=dayPlan('aurelius',{permissions:granted('aurelius')});
assert.equal(k.ready,528);assert.equal(k.trigger,660);assert.equal(k.rationExpires,667);
assert.equal(a.ready,585);assert.equal(a.trigger,null);
assert.deepEqual(k.flags,[]);assert.deepEqual(a.flags,['treasury-authorized']);
for(const boss of ['kevin','aurelius'])for(const key of required[boss])assert.throws(()=>dayPlan(boss,{permissions:{...granted(boss),[key]:false}}),/actual permission/);
for(const plan of [k,a])for(let i=1;i<plan.rows.length;i++)assert.equal(plan.rows[i].start,plan.rows[i-1].end);
assert.equal(npcPresent('NPC-margaret','LOC-SA-02',610,615),true);
assert.equal(npcPresent('NPC-margaret','LOC-SA-02',615,616),false);
assert.equal(npcPresent('NPC-margaret','LOC-SA-02',654,655),false);
assert.equal(npcPresent('NPC-margaret','LOC-SA-02',655,660),true);
assert.equal(dayPlan('kevin',{permissions:granted('kevin'),late:90}).ready,618);
assert.throws(()=>dayPlan('kevin',{permissions:granted('kevin'),late:105}),/actor absent/);
assert.throws(()=>dayPlan('kevin',{permissions:granted('kevin'),late:135}),/window closed/);
assert.throws(()=>dayPlan('aurelius',{permissions:granted('aurelius'),late:545}),/deadline|window closed/);
let profiles=0;
for(const boss of ['kevin','aurelius'])for(const size of [3,4,5,6])for(const mask of [3,5,6,7])for(const preissue of [true,false])for(const speed of [25,30,35])for(const delay of [0,12,30]){
 const p=tactical({boss,size,mask,preissue,speed,delay});profiles++;
 assert.ok(p.stock.every(x=>x>=0&&x<=3));
 assert.equal(p.stock.reduce((x,y)=>x+y,0),6-p.history.filter(x=>x.action.startsWith('issue')).length);
 const turns=new Set(),positions=p.initialPositions.map(x=>x.pos);
 for(const h of p.history){
  const id=h.round+'|'+h.actor;assert.ok(!turns.has(id),'one main action per PC/round');turns.add(id);
  if(h.path){
   assert.deepEqual(h.path[0],positions[h.actor]);assert.deepEqual(h.path.at(-1),h.to);
   assert.ok(h.feet<=speed&&h.feet===(h.path.length-1)*5);
   for(let i=1;i<h.path.length;i++)assert.equal(distance(h.path[i-1],h.path[i]),5);
   positions[h.actor]=h.to;
  }
  if(h.expires!==undefined)assert.equal(h.expires-h.end,60);
 }
 if(mask&4)assert.ok(p.fullRounds<=10);
 assert.ok(p.activations<=2);
 assert.ok(!p.snapshots[0].exposure&&!p.snapshots[0].interrupt);
}
assert.equal(profiles,576);
for(const boss of ['kevin','aurelius']){
 const p=tactical({boss});assert.equal(p.fullRounds,9);assert.equal(p.firstFull,1);
 const q=tactical({boss,preissue:false});assert.equal(q.fullRounds,9);assert.equal(q.firstFull,2);
 assert.deepEqual([0,6,12,30,60].map(delay=>tactical({boss,delay}).fullRounds),[9,8,7,4,0]);
 assert.equal(tactical({boss,destroy:[{round:3,device:'interrupt'}]}).fullRounds,2);
 assert.equal(tactical({boss,destroy:[{round:3,device:'cabinet0'}]}).fullRounds,9);
 assert.equal(tactical({boss,destroy:[{round:-1,device:'cabinet0'}]}).fullRounds,0);
 assert.equal(tactical({boss,destroy:[{round:0,device:'exposure'}]}).fullRounds,0);
 assert.equal(tactical({boss,bossMoves:[{round:0,center:[200,200]}]}).fullRounds,0);
 assert.equal(tactical({boss,bossMoves:[{round:3,center:[200,200]}]}).fullRounds,2);
}
assert.equal(tactical({boss:'kevin',destroy:[{round:3,device:'exposure'}]}).fullRounds,9);
assert.equal(tactical({boss:'aurelius',destroy:[{round:3,device:'exposure'}]}).fullRounds,2);
assert.equal(tactical({boss:'aurelius',lineBreak:[2,3,4]}).fullRounds,6);
assert.equal(tactical({boss:'kevin',speed:25}).fullRounds,8);
const reentry=tactical({boss:'kevin',bossMoves:[{round:3,center:[135,95]},{round:5,center:[75,60]}]});
assert.equal(reentry.fullRounds,7);assert.equal(reentry.snapshots[3].interrupt,false);assert.equal(reentry.snapshots[5].interrupt,true);assert.equal(reentry.snapshots[11].interrupt,false);
assert.equal(tactical({boss:'kevin',beaconSide:1,westCount:2}).fullRounds,9);
assert.equal(tactical({boss:'kevin',westCount:1}).fullRounds,8);
assert.throws(()=>tactical({boss:'kevin',size:6,westCount:2}),/invalid cabinet allocation/);
assert.throws(()=>tactical({boss:'kevin',helper:true}),/NPC helper/);
assert.throws(()=>tactical({boss:'kevin',size:7}),/invalid party/);
const expected={
 kevin:{balanced:[[14,14],[40,1],[1,0],[100,95]],martial:[[28,28],[65,7],[0,0],[100,100]],caster:[[0,0],[0,0],[0,0],[90,24]]},
 aurelius:{balanced:[[2,2],[15,0],[51,1],[72,5]],martial:[[8,8],[31,0],[77,5],[95,11]],caster:[[0,0],[0,0],[45,0],[61,0]]}
};
for(const boss of ['kevin','aurelius'])for(const party of ['balanced','martial','caster']){
 const actual=[3,5,6,7].map(mask=>[true,false].map(preissue=>summarize({boss,party,mask,activationPlan:tactical({boss,mask,preissue})}).wins));
 assert.deepEqual(actual,expected[boss][party]);
}
const disruptionExpected={
 kevin:{balanced:[100,91,71,100,71],martial:[100,99,96,100,96],caster:[87,43,0,90,0]},
 aurelius:{balanced:[66,53,31,64,5],martial:[93,84,68,88,28],caster:[47,17,0,54,0]}
};
for(const boss of ['kevin','aurelius'])for(const party of ['balanced','martial','caster']){
 const cases=[{delay:12},{delay:30},{destroy:[{round:3,device:'interrupt'}]},{destroy:[{round:3,device:'exposure'}]},{bossMoves:[{round:3,center:[200,200]}]}];
 const actual=cases.map(o=>summarize({boss,party,mask:7,activationPlan:tactical({boss,...o})}).wins);
 assert.deepEqual(actual,disruptionExpected[boss][party]);
}
let missed=0;
for(const boss of ['kevin','aurelius'])for(let seed=1;seed<=50;seed++){
 const activationPlan=tactical({boss,preissue:false});
 const t=trial({boss,mask:7,activationPlan,seed:seed*7919});
 assert.ok(t.activationCounts.completed<=2&&t.activationCounts.issued<=4);
 missed+=t.activationCounts.missed;
}
assert.ok(missed>0,'incapacitated operator prevented activation');
console.log(profiles+' tactical timing profiles; 7800 conditional combat trials; 100 operator availability trials; schedule, range, stock and expiry guards passed');
