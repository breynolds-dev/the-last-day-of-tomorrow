// Directed encounter fixture, not a production runtime or authorization engine.
// All positions, travel, visibility, damage rolls and consent are explicit adjudicated inputs.
const OFFICE="LOC-AC-04";
export const endpoints=Object.freeze({M1:"LOC-AC-05",M2:OFFICE,M3:"LOC-AC-06",M4:"LOC-AC-07",M5:"LOC-TE-03",M6:"LOC-OL-06"});
const keys=Object.keys(endpoints),fixtureKeys=["capacitor","rack","switchboard"];
const check=(b,m)=>{if(!b)throw Error(m)};
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const log=(s,type,data={})=>s.log.push({type,round:s.round,turn:s.turn?.id??null,...structuredClone(data)});
const activeDevice=d=>d.connected&&!d.suppressed&&!d.spent&&d.hp!==0;
const first=s=>keys.find(k=>activeDevice(s.devices[k]))??null;
const alive=s=>s.boss.status==="alive";
const actor=(s,id)=>id==="boss"?s.boss:s.pcs[id];
const ready=(s,id)=>{check(s.turn?.id===id&&actor(s,id)?.hp>0&&(id!=="boss"||alive(s)),"not active turn");return s.turn};
const action=(s,id)=>{const t=ready(s,id);check(t.action,"action already spent");t.action=false};
const local=(s,id,loc)=>actor(s,id)?.location===loc;
const geometry=(s,id,target,e,max)=>{check(local(s,id,actor(s,target)?.location)&&e?.visible===true&&int(e.distance,0,max),"target not locally reachable/visible");};
const fixtureOn=(s,k)=>alive(s)&&s.boss.location===OFFICE&&s.fixtures[k].connected&&!s.fixtures[k].suppressed&&s.fixtures[k].hp>0;
function clearCap(s){s.boss.temp=0}
function death(s){
 const b=s.boss;check(b.status!=="dead","already dead");
 b.hp=0;b.status="dead";b.conc=null;b.temp=0;b.shield=false;b.conditions=[];b.reaction=false;
 s.corpses.push({body:b.body,location:b.location,gear:[...b.gear]});b.gear=[];
 const k=first(s);s.pending=k?{key:k,due:s.bossTurns+1}:null;
 log(s,"death",{body:b.body,pending:k,location:b.location});
}
function restore(s){
 const b=s.boss,p=s.pending;if(!p||p.due>s.bossTurns)return;
 if(!activeDevice(s.devices[p.key])){
  const k=first(s);
  s.pending=k?{key:k,due:s.bossTurns+1}:null;
  log(s,"return-deferred",{from:p.key,next:k});return;
 }
 s.devices[p.key].spent=true;s.pending=null;
 Object.assign(b,{status:"alive",hp:170,temp:0,location:endpoints[p.key],body:b.body+1,gear:[],conditions:[],conc:null,shield:false});
 log(s,"restored",{device:p.key,body:b.body,location:b.location});
}
export function createMortimer({party,order,disabled=[],fixturesOff=[],spent=[],agreedChallenge=false,studyKnown=[]}={}){
 check(Array.isArray(party)&&party.length>0,"party required");
 const pcs=Object.fromEntries(party.map(p=>{check(typeof p.id==="string"&&p.id!=="boss"&&typeof p.location==="string"&&int(p.hp,1,300)&&int(p.ac,1,30),"invalid party");return [p.id,{...p,max:p.hp}]}));
 check(Object.keys(pcs).length===party.length,"duplicate pc");
 order=order??["boss",...Object.keys(pcs)];
 check(order.length===party.length+1&&new Set(order).size===order.length&&order.includes("boss")&&Object.keys(pcs).every(id=>order.includes(id)),"invalid initiative order");
 check(disabled.every(k=>keys.includes(k))&&spent.every(k=>keys.includes(k))&&fixturesOff.every(k=>fixtureKeys.includes(k))&&studyKnown.every(k=>pcs[k]),"invalid setup");
 return {round:0,clock:0,order:[...order],cursor:0,turn:null,bossTurns:0,boss:{status:"alive",body:1,hp:170,temp:0,ac:17,location:OFFICE,gear:["wand"],conditions:[],soulConditions:[],conc:null,reaction:false,shield:false,uses:{protective:3,lightning:2,cone:1,fly:2,misty:3,scrying:1,teleport:1}},pcs,
 devices:Object.fromEntries(keys.map(k=>[k,{connected:!disabled.includes(k),spent:spent.includes(k),suppressed:false,hp:k==="M5"?null:30,progress:0}])),
 fixtures:Object.fromEntries(fixtureKeys.map(k=>[k,{connected:!fixturesOff.includes(k),suppressed:false,hp:25,progress:0}])),
 switchSpent:false,pending:null,corpses:[],warnings:{},studyKnown:[...studyKnown],challenge:agreedChallenge,challengeWon:false,log:[]};
}
function defeat(s,lethal){
 const b=s.boss;
 if(s.challenge&&!s.challengeWon){s.challengeWon=true;log(s,"agreed-challenge-won",{body:b.body})}
 if(lethal)death(s);else{b.status="unconscious";b.conc=null;b.reaction=false;b.shield=false;clearCap(s);log(s,"unconscious",{body:b.body})}
}
function hurtBoss(s,amount,lethal){const b=s.boss;check(alive(s)&&int(amount,0,1000),"invalid damage");const absorbed=Math.min(amount,b.temp);b.temp-=absorbed;b.hp=Math.max(0,b.hp-(amount-absorbed));if(!b.hp)defeat(s,lethal)}
function shield(s,total,roll,cover){
 const b=s.boss;if(!b.reaction||b.shield||roll===20||total<17+cover||total>=22+cover)return;
 if(fixtureOn(s,"switchboard")&&!s.switchSpent)s.switchSpent=true;
 else if(b.uses.protective>0)b.uses.protective--;
 else return;
 b.reaction=false;b.shield=true;log(s,"shield",{remaining:b.uses.protective,switchSpent:s.switchSpent});
}
function localFixture(s,e){
 const isDevice=keys.includes(e.key),d=isDevice?s.devices[e.key]:s.fixtures[e.key];
 check(d&&e.key!=="M5"&&d.hp>0&&local(s,e.id,isDevice?endpoints[e.key]:OFFICE)&&e.access===true&&int(e.distance,0,5),"fixture not physically accessible");
 return {d,isDevice};
}
function pcHit(s,e){
 const b=s.boss;
 check(s.pcs[e.id]&&alive(s)&&int(e.roll,1,20)&&int(e.bonus,-5,30)&&int(e.damage,0,300)&&typeof e.lethal==="boolean","invalid attack");
 check([5,120,150].includes(e.range),"selected reach/range");geometry(s,e.id,"boss",e,e.range);
 const cover=e.cover??0;check([0,2,5].includes(cover),"invalid cover");const total=e.roll+e.bonus;shield(s,total,e.roll,cover);
 if(e.roll!==1&&(e.roll===20||total>=17+cover+(b.shield?5:0)))hurtBoss(s,e.damage,e.lethal);
}
function mutate(s,e){
 const b=s.boss;
 switch(e.type){
 case "start":{
  check(!s.turn,"turn already open");
  if(s.cursor===0){s.round++;s.clock=(s.round-1)*6}
  const id=s.order[s.cursor];check(e.id===id,"initiative order");
  s.turn={id,action:true,bonus:true,bursts:0};
  for(const k of Object.keys(s.warnings))if(s.warnings[k]===id)delete s.warnings[k];
  if(id==="boss"){s.bossTurns++;restore(s);b.shield=false;b.reaction=alive(s);if(fixtureOn(s,"capacitor"))b.temp=30;}
  if(actor(s,id).hp===0||id==="boss"&&!alive(s)){s.turn.action=false;s.turn.bonus=false}
  log(s,"start",{id,location:actor(s,id).location});break;
 }
 case "end":check(s.turn?.id===e.id,"wrong turn");s.turn=null;s.cursor=(s.cursor+1)%s.order.length;break;
 case "cut":{
  const {d,isDevice}=localFixture(s,e);check(d.connected,"already disconnected");
  action(s,e.id);
  if(e.key==="M2"&&e.known!==true){check(int(e.arcana,0,50),"Arcana total required");if(e.arcana<16){log(s,"cut-failed",{key:e.key});break}}
  const needed=!isDevice||e.key==="M3"?2:1;
  if(++d.progress>=needed){d.connected=false;d.progress=0;if(e.key==="capacitor")clearCap(s);log(s,"cut",{key:e.key})}
  break;
 }
 case "cancelContract":{
  // External ten-minute temple event must already have completed in the authoritative ledger.
  check(!s.turn&&s.devices.M5.connected&&e.verified===true&&e.authority==="Mortis"&&e.location===endpoints.M5&&e.elapsed>=600&&["consent","documented-breach"].includes(e.basis),"contract cancellation not established");
  s.devices.M5.connected=false;log(s,"contract-cancelled",{basis:e.basis});break;
 }
 case "suppress":{
  // DM-adjudicated actual antimagic coverage, not an implicit cast or permanent cut.
  const d=s.devices[e.key]??s.fixtures[e.key];check(d&&e.key!=="M5"&&typeof e.on==="boolean"&&e.verified===true,"unsupported suppression");
  d.suppressed=e.on;if(e.on&&e.key==="capacitor")clearCap(s);log(s,"suppressed",{key:e.key,on:e.on});break;
 }
 case "destroy":{
  const {d}=localFixture(s,e);check(int(e.roll,1,20)&&int(e.bonus,-5,30)&&int(e.damage,0,300)&&typeof e.damageType==="string","invalid object attack");action(s,e.id);
  if(e.roll!==1&&(e.roll===20||e.roll+e.bonus>=17)&&!["poison","psychic"].includes(e.damageType)&&e.damage>=5){d.hp=Math.max(0,d.hp-e.damage);if(!d.hp){d.connected=false;d.progress=0;if(e.key==="capacitor")clearCap(s);log(s,"destroyed",{key:e.key})}}
  break;
 }
 case "study":{
  check(s.studyKnown.includes(e.id)&&alive(s),"study unavailable");geometry(s,e.id,"boss",e,60);
  if(e.ally!==undefined){check(e.ally!==e.id&&s.pcs[e.ally]?.hp>0&&e.hears===true,"ally unavailable");geometry(s,e.id,e.ally,{visible:true,distance:e.allyDistance},30)}
  action(s,e.id);for(const k of [e.id,e.ally].filter(Boolean))if(!s.warnings[k])s.warnings[k]=e.id;log(s,"study",{id:e.id,ally:e.ally});break;
 }
 case "pcMulti":{
  check(s.office&&Array.isArray(e.attacks)&&e.attacks.length>0&&e.attacks.length<=(s.pcs[e.id]?.attackLimit??0),"invalid selected multiattack");
  action(s,e.id);
  for(const attack of e.attacks){if(!alive(s))break;pcHit(s,{...attack,id:e.id});}break;
 }
 case "pcAttack":{
  action(s,e.id);pcHit(s,e);break;
 }
 case "pcSpell":{
  // A selected visible spell targeting Mortimer, all save/damage adjudication supplied.
  check(s.pcs[e.id]&&alive(s)&&int(e.damage,0,300)&&typeof e.lethal==="boolean","invalid spell");
  geometry(s,e.id,"boss",e,150);action(s,e.id);
  if(e.counter===true){
   check(b.reaction&&b.uses.protective>0&&e.distance<=60&&e.perceptible===true&&int(e.conTotal,0,50),"counterspell unavailable");
   b.reaction=false;b.uses.protective--;log(s,"counterspell",{id:e.id,success:e.conTotal<17});if(e.conTotal<17)break;
  }
  hurtBoss(s,e.damage,e.lethal);break;
 }
 case "burst":{
  const t=ready(s,"boss");check(s.pcs[e.target]?.hp>0&&t.bursts<4&&(t.action||t.bursts>0),"burst unavailable");
  geometry(s,"boss",e.target,e,150);
  const crit=e.roll===20,m=crit?2:1,rack=fixtureOn(s,"rack");
  check(int(e.roll,1,20)&&int(e.damage,4*m+5,(4*m)*10+5)&&(!rack||int(e.rack,m,10*m)),"invalid burst rolls");
  if(t.bursts===0)action(s,"boss");t.bursts++;
  const warning=!!s.warnings[e.target];delete s.warnings[e.target];
  const p=s.pcs[e.target],hit=crit||e.roll!==1&&e.roll+9>=p.ac+(warning?3:0)+(e.halfCover===true?2:0);
  if(hit)p.hp=Math.max(0,p.hp-e.damage-(rack?e.rack:0));log(s,"burst",{target:e.target,hit,warning,rack});break;
 }
 case "areaSpell":{
  check(["lightning","cone"].includes(e.spell)&&b.uses[e.spell]>0&&Array.isArray(e.targets)&&e.targets.length&&new Set(e.targets.map(x=>x.id)).size===e.targets.length,"invalid spell resource/targets");
  const max=e.spell==="lightning"?100:60,dice=e.spell==="lightning"?12:12,sides=e.spell==="lightning"?6:8;
  check(int(e.damage,dice,dice*sides),"invalid spell damage");
  for(const x of e.targets){check(s.pcs[x.id]&&int(x.total,0,50)&&x.inArea===true,"unadjudicated target");geometry(s,"boss",x.id,x,max)}
  action(s,"boss");b.uses[e.spell]--;for(const x of e.targets)s.pcs[x.id].hp=Math.max(0,s.pcs[x.id].hp-(x.total>=17?Math.floor(e.damage/2):e.damage));log(s,"area-spell",{spell:e.spell});break;
 }
 case "actualDeath":check(!alive(s)&&b.status==="unconscious"&&e.verified===true,"actual death not established");death(s);break;
 case "revive":{
  check(b.status==="dead"&&e.verified===true&&int(e.hp,1,170)&&e.body===b.body&&e.location===b.location,"resurrection not established");
  const corpse=s.corpses.at(-1);check(corpse?.body===b.body,"missing corpse");s.corpses.pop();b.gear=corpse.gear;b.hp=e.hp;b.status="alive";s.pending=null;log(s,"external-revival",{body:b.body});break;
 }
 case "depart":{
  // No route inference: only accept evidence of actual completed transition outside the local turn model.
  check(!s.turn&&alive(s)&&e.verified===true&&typeof e.location==="string"&&e.location!==b.location,"departure not established");
  b.location=e.location;clearCap(s);log(s,"depart",{location:e.location});break;
 }
 default:throw Error("unknown event");
 }
}
// Rejected events never partially modify state.
export function step(s,e){const next=structuredClone(s);mutate(next,e);Object.assign(s,next);return s}
