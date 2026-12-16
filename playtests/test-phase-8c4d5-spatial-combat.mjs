import assert from 'node:assert/strict';
import * as g from './spatial-combat-screen.mjs';
const p=(id,pos,extras={})=>({id,pos,...extras});
const turn=(s,id)=>g.startTurn(s,id);
const round=s=>g.beginRound(s);
const end=s=>g.endTurn(s);
const k=(pcs,opts={})=>g.create('kevin',{pcs,...opts});
const a=(pcs,opts={})=>g.create('aurelius',{pcs,...opts});
const bite=(s,target,damage=14)=>g.bossMultiattack(s,[{target,name:'bite',roll:15,damage}]);
// Reach is measured from closest occupied square, not boss center.
{
 const s=k([p('x',[60,55]),p('y',[45,55]),p('z',[30,55])]);
 assert.equal(g.reach(s,'boss','x'),5);assert.equal(g.reach(s,'boss','y'),20);assert.equal(g.reach(s,'boss','z'),35);
 round(s);turn(s,'boss');assert.throws(()=>bite(s,'y'),/out of reach/);assert.ok(s.turn.action);
 g.bossMultiattack(s,[{target:'x',name:'bite',roll:15,damage:14},{target:'y',name:'tail',roll:15,damage:13}]);
 assert.ok(s.actors.x.conditions.includes('restrained'));assert.ok(s.actors.y.conditions.includes('prone'));
 assert.throws(()=>bite(s,'x'),/action unavailable/);end(s);
 turn(s,'x');assert.throws(()=>g.move(s,'x',[[55,55]]),/speed zero/);assert.equal(g.escapeGrapple(s,'x',20),true);
 assert.ok(!s.actors.x.conditions.includes('restrained'));end(s);
}
// Actual opportunity attack before reach exit, one reaction until own next turn.
{
 const s=k([p('x',[50,55]),p('y',[50,60])]);round(s);turn(s,'boss');end(s);
 turn(s,'x');let offers=0;
 const spent=g.move(s,'x',[[45,55],[40,55],[35,55]],{reaction:({options})=>{offers++;assert.deepEqual(options,['bite','claw']);return {name:'bite',roll:15,damage:14}}});
 assert.equal(offers,1);assert.equal(spent,0);assert.deepEqual(s.actors.x.pos,[50,55]);assert.ok(s.grapples.includes('x'));end(s);
 turn(s,'y');g.move(s,'y',[[45,60]],{reaction:()=>{throw Error('reaction spent')}});end(s);
}
// Disengage and forced movement, prone/difficult movement and illegal walls.
{
 const s=k([p('x',[50,55]),p('y',[45,45])],{solid:[[45,55]]});round(s);turn(s,'boss');end(s);
 turn(s,'x');assert.throws(()=>g.move(s,'x',[[45,55]]),/illegal move/);assert.equal(s.turn.move,30);
 g.disengage(s,'x');assert.equal(g.move(s,'x',[[45,50],[40,50]],{reaction:()=>{throw Error('disengaged')}}),15);
}
// Swallow prerequisites, sealed acid, no external healing/attack, per-turn damage threshold.
{
 const s=k([p('x',[60,55],{hp:200,temp:60,sealUntil:60,attackLimit:3}),p('y',[60,60])],{halter:true});
 round(s);turn(s,'boss');bite(s,'x');assert.ok(!s.grapples.includes('x'));assert.throws(()=>g.swallow(s,'x',10),/invalid swallow/);end(s);
 round(s);turn(s,'boss');g.removeHalter(s);assert.throws(()=>bite(s,'x'),/action unavailable/);end(s);
 round(s);turn(s,'boss');bite(s,'x');assert.equal(g.swallow(s,'x',27),false);assert.ok(s.grapples.includes('x'));end(s);
 round(s);turn(s,'boss');assert.equal(g.swallow(s,'x',26),true);assert.equal(s.actors.x.pos,null);assert.ok(!s.grapples.includes('x'));assert.ok(g.cover(s,'y','x').total);end(s);
 round(s);const hp=s.actors.x.hp,temp=s.actors.x.temp;g.startTurn(s,'boss',{acid:56});assert.equal(hp+s.actors.x.temp,s.actors.x.hp+temp-28);end(s);
 s.exposureUntil=60;turn(s,'x');g.pcMultiattack(s,'x',Array.from({length:3},()=>({target:'boss',roll:20,damage:20})));
 assert.throws(()=>end(s),/save required/);
 assert.throws(()=>g.endTurn(s,{conTotal:19,ejectPositions:{x:[60,60]}}),/free ejection/);
 g.endTurn(s,{conTotal:19,ejectPositions:{x:[60,55]}});assert.ok(!s.swallowed.length);assert.ok(s.actors.x.conditions.includes('prone'));
}
// Legendary resistance can avert ejection; corpse escape consumes 20 feet.
{
 const s=k([p('x',[60,55],{hp:200,attackLimit:3})]);s.exposureUntil=60;round(s);turn(s,'boss');bite(s,'x');g.swallow(s,'x',1);end(s);
 turn(s,'x');g.pcMultiattack(s,'x',Array.from({length:3},()=>({target:'boss',roll:20,damage:20})));
 g.endTurn(s,{conTotal:19,useLR:true});assert.equal(s.lrSpent,1);assert.equal(s.swallowed.length,1);
 round(s);turn(s,'boss');end(s);s.actors.boss.hp=20;turn(s,'x');g.pcAttack(s,'x','boss',{roll:20,damage:20});
 assert.equal(s.actors.boss.hp,0);assert.ok(!s.actors.x.conditions.includes('restrained'));assert.equal(s.turn.move,30);
 g.corpseEscape(s,'x',[60,55]);assert.equal(s.turn.move,10);assert.ok(s.actors.x.conditions.includes('prone'));end(s);
}
// Environmental cover, difficult terrain, sight and movement bounds.
{
 const wall=Array.from({length:24},(_,i)=>[55,i*5]);const s=k([p('x',[45,55])],{solid:wall});
 assert.ok(g.cover(s,'boss','x').total);
 round(s);turn(s,'boss');assert.throws(()=>g.bossMultiattack(s,[{target:'x',name:'bite',roll:20,damage:14}]),/total cover/);
 assert.throws(()=>g.bellow(s,['x'],{x:1},78),/target\/save invalid/);end(s);
}
{
 const s=k([p('x',[60,55],{conc:true}),p('y',[20,20],{conc:true})]);round(s);turn(s,'boss');g.bellow(s,['x'],{x:26},78);assert.ok(s.actors.x.conditions.includes('frightened'));end(s);
 turn(s,'x');end(s);assert.ok(!s.actors.x.conditions.includes('frightened'));
 round(s);g.startTurn(s,'boss',{recharge:4});assert.throws(()=>g.bellow(s,['x'],{x:27},78),/unavailable/);end(s);
 round(s);g.startTurn(s,'boss',{recharge:5});g.bellow(s,['y'],{y:27},78);assert.ok(!s.actors.y.conditions.includes('frightened'));end(s);
}
// Beacon activation gates Multiattack and shockwave, expires without refund.
{
 const s=k([p('x',[25,25],{conc:true}),p('y',[60,55],{conc:true})]);round(s);turn(s,'boss');end(s);
 turn(s,'x');g.activateDevice(s,'x','westBeacon');end(s);assert.throws(()=>g.worldShake(s),/suppressed/);
 round(s);turn(s,'boss');assert.throws(()=>g.bossMultiattack(s,[{target:'y',name:'bite'},{target:'y',name:'claw'},{target:'y',name:'tail'}]),/count/);end(s);
 for(let i=0;i<9;i++)round(s);turn(s,'boss');end(s);turn(s,'x');assert.throws(()=>g.activateDevice(s,'x','westBeacon'),/spent|charged/);end(s);
 g.worldShake(s);assert.equal(s.actors.y.conc,false);assert.ok(s.actors.y.conditions.includes('prone'));assert.equal(s.legendary,2);assert.throws(()=>g.worldShake(s),/timing|budget/);
}
// Distinct co-located devices, Siege Monster and threshold.
{
 const s=k([p('x',[75,55],{temp:60,sealUntil:60})],{anchor:[40,35]});round(s);turn(s,'boss');
 g.attackDevice(s,'boss','westBeacon',{roll:15,amount:2});assert.equal(s.devices.westBeacon.hp,40);end(s);
 round(s);turn(s,'boss');g.attackDevice(s,'boss','westBeacon',{roll:15,amount:20});assert.equal(s.devices.westBeacon.hp,0);assert.equal(s.devices.westCabinet.hp,30);assert.equal(s.actors.x.temp,60);end(s);
}
// Actual placement conflict: canonical prism is within the initial dragon footprint.
{
 const s=a([p('x',[50,40])]);round(s);turn(s,'boss');end(s);g.auditTick(s);turn(s,'x');assert.throws(()=>g.activateDevice(s,'x','prism'),/range\/line/);end(s);
 const moved=a([p('x',[50,40])],{anchor:[40,50]});round(moved);turn(moved,'boss');end(moved);g.auditTick(moved);turn(moved,'x');g.activateDevice(moved,'x','prism');assert.equal(moved.exposureUntil,60);end(moved);
}
// Initiative 20 loses ties, exact effects, independent conduits, no refund.
{
 const s=a([p('x',[35,40],{initiative:20,slots:[0,2,1,0],items:[{id:'normal',magic:true,artifact:false},{id:'artifact',magic:true,artifact:true}],temp:60,sealUntil:60}),p('y',[30,35]),p('z',[65,40])]);
 round(s);turn(s,'boss');end(s);assert.throws(()=>g.auditTick(s,{device:'audit',target:'x',total:1,item:'normal'}),/ties/);
 turn(s,'x');end(s);assert.throws(()=>g.auditTick(s,{device:'audit',target:'x',total:1,item:'artifact'}),/nonartifact/);
 g.auditTick(s,{device:'audit',target:'x',total:1,item:'normal'});assert.equal(s.actors.x.suppressedItem,'normal');
 turn(s,'y');g.operateConduit(s,'y','audit');assert.equal(s.actors.x.suppressedItem,'normal');end(s);
 round(s);turn(s,'boss');end(s);turn(s,'x');end(s);assert.throws(()=>g.auditTick(s,{device:'audit',target:'x',total:1,item:'normal'}),/unavailable/);
 g.auditTick(s,{device:'garnishment',target:'x',total:1,slot:2});assert.equal(s.actors.x.slots[2],0);assert.equal(s.actors.x.suppressedItem,undefined);
 turn(s,'y');g.operateConduit(s,'y','audit');assert.ok(s.devices.audit.disconnected);end(s);
 g.disconnect(s,'garnishment');assert.equal(s.actors.x.slots[2],0);
 round(s);turn(s,'boss');end(s);turn(s,'x');end(s);g.auditTick(s,{device:'penalty',target:'x',total:1,amount:27});assert.equal(s.actors.x.temp,33); // outside shelter resistance
 round(s);turn(s,'boss');end(s);turn(s,'x');end(s);g.auditTick(s,{device:'seizure',target:'y',total:1});assert.ok(s.actors.y.auditRestraint);
 turn(s,'y');assert.throws(()=>g.move(s,'y',[[25,35]]),/speed zero/);assert.equal(g.escapeAudit(s,'y',19),false);end(s);
 g.disconnect(s,'seizure');assert.equal(s.actors.y.auditRestraint,false);
 g.settleAudit(s);round(s);turn(s,'boss');end(s);turn(s,'x');end(s);assert.throws(()=>g.auditTick(s,{device:'penalty',target:'x',total:1}),/unavailable/);
}
// Interlock blocks Banish; separate plate cap does not replenish used actions.
{
 const s=a([p('x',[50,20],{conc:true}),p('y',[35,40])]);round(s);turn(s,'boss');end(s);g.auditTick(s);turn(s,'x');end(s);
 g.legendaryBanish(s,'y',23,14,[35,40]);assert.ok(s.actors.y.banished);assert.equal(s.actors.y.pos,null);assert.equal(s.legendary,3);
 g.setPlate(s,true);assert.equal(s.legendary,2);g.setPlate(s,false);assert.equal(s.legendary,2);
 round(s);turn(s,'boss');assert.equal(s.actors.y.banished,false);assert.deepEqual(s.actors.y.pos,[35,40]);end(s);g.auditTick(s);
 turn(s,'x');g.activateDevice(s,'x','interlock');end(s);assert.throws(()=>g.legendaryBanish(s,'y',1,14,[35,40]),/unavailable/);
}
// Onslaught/Pounce require real movement, attack reach, and one use per ended turn.
{
 const s=k([p('x',[30,55]),p('y',[90,55])]);round(s);turn(s,'boss');end(s);turn(s,'x');end(s);
 assert.throws(()=>g.legendaryMoveAttack(s,[],'x',{name:'claw',roll:15,damage:14}),/out of reach/);assert.equal(s.legendary,3);
 g.legendaryMoveAttack(s,[[60,50],[55,50],[50,50],[45,50]],'x',{name:'claw',roll:15,damage:14});
 assert.equal(s.legendary,2);assert.equal(s.actors.x.hp,86);
 assert.throws(()=>g.legendaryMoveAttack(s,[],'x',{name:'claw',roll:15,damage:14}),/timing/);
}
// Stand consumes half speed; explicit forced movement provokes no opportunity reaction.
{
 const s=k([p('x',[50,55])]);round(s);turn(s,'boss');g.bossMultiattack(s,[{target:'x',name:'bite',roll:1,damage:14},{target:'x',name:'tail',roll:15,damage:13}]);end(s);
 turn(s,'x');g.stand(s,'x');assert.equal(s.turn.move,15);assert.equal(g.forcedMove(s,'x',[[45,55]],5),5);assert.ok(s.actors.boss.reaction);end(s);
}
// Peaceful release uses actual action, consent, and free space; no damage threshold.
{
 const s=k([p('x',[60,55],{hp:200})]);round(s);turn(s,'boss');bite(s,'x');g.swallow(s,'x',1);end(s);
 round(s);turn(s,'boss');assert.throws(()=>g.voluntaryRegurgitate(s,{x:[60,55]},{calm:true}),/consent/);
 g.voluntaryRegurgitate(s,{x:[60,55]},{calm:true,consent:true});assert.equal(s.swallowed.length,0);assert.ok(!s.turn.action);end(s);
}
// Intervening occupied square grants conservative sampled half cover.
{
 const s=k([p('x',[15,20]),p('y',[20,20]),p('z',[25,20])]);
 assert.deepEqual(g.cover(s,'x','z'),{total:false,half:true});
}
let cases=0;
// Distance/reach parity across board cells; no center-based false negatives.
for(const boss of ['kevin','aurelius'])for(let dx=-30;dx<=45;dx+=5)for(let dy=-30;dy<=45;dy+=5){
 const origin=g.mapSpecs[boss].anchor,xy=[origin[0]+dx,origin[1]+dy];
 if(xy[0]<0||xy[1]<0||xy[0]>=g.mapSpecs[boss].bounds[0]||xy[1]>=g.mapSpecs[boss].bounds[1]||dx>=0&&dx<=15&&dy>=0&&dy<=15||g.mapSpecs[boss].solid.some(o=>o.join()===xy.join()))continue;
 const s=g.create(boss,{pcs:[p('x',xy)]});const expected=Math.max(0,-dx,dx-15,-dy,dy-15);
 assert.equal(g.reach(s,'boss','x'),expected);cases++;
}
console.log(cases+' footprint-distance cases; directed movement, reaction, swallow, shockwave, device and audit regressions passed');
