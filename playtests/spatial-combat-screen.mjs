// Directed spatial state verifier, not production runtime or autonomous combat AI.
// Grid coordinates denote 5-ft squares; selected footprint/obstacle hypotheses are explicit.
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const clone=x=>structuredClone(x);
const key=p=>p.join(",");
const equal=(a,b)=>key(a)===key(b);
const dist=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
const physical=new Set(["bludgeoning","piercing","slashing"]);
const sizeRank={Tiny:0,Small:1,Medium:2,Large:3,Huge:4,Gargantuan:5};
const sizeCells={Tiny:1,Small:1,Medium:1,Large:2,Huge:3,Gargantuan:4};
export const mapSpecs={
 kevin:{bounds:[150,120],anchor:[65,50],solid:[[30,30],[120,25]],difficult:[[10,45,40,85]],
  devices:{westBeacon:{pos:[30,30],hp:40,ac:17,threshold:5},eastBeacon:{pos:[120,25],hp:40,ac:17,threshold:5},westCabinet:{pos:[30,30],hp:30,ac:15},eastCabinet:{pos:[120,25],hp:30,ac:15}}},
 aurelius:{bounds:[100,80],anchor:[40,45],solid:[[30,30],[70,30],[30,65],[70,65]],difficult:[],
  devices:{westCabinet:{pos:[20,30],hp:30,ac:17},eastCabinet:{pos:[80,30],hp:30,ac:17},prism:{pos:[50,45],hp:40,ac:17,threshold:5},interlock:{pos:[50,15],hp:40,ac:19,threshold:5},plate:{pos:[50,25],hp:40,ac:19},audit:{pos:[30,30],hp:30,ac:17},garnishment:{pos:[70,30],hp:30,ac:17},penalty:{pos:[30,65],hp:30,ac:17},seizure:{pos:[70,65],hp:30,ac:17}}}
};
// Canonical prism coordinate is (50,45). Because that overlaps the assumed dragon
// footprint at its initial center, require explicit nonoverlapping staging instead
// of relocating the fixture. Preserve original fixture coordinates.

const rect=(p,r)=>p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3];
function cells(a,pos=a.pos){if(!pos)return [];const n=sizeCells[a.size]??1;return Array.from({length:n*n},(_,i)=>[pos[0]+5*(i%n),pos[1]+5*Math.floor(i/n)])}
function minDist(a,b){if(!a.length||!b.length)return Infinity;return Math.min(...a.flatMap(x=>b.map(y=>dist(x,y))))}
function ray(a,b){
 // Sample center-to-center 5-ft squares; corner contact is not an opaque wall.
 const steps=dist(a,b)/5,out=[];
 for(let i=1;i<steps;i++){const p=a.map((v,j)=>5*Math.round((v+(b[j]-v)*i/steps)/5));if(!equal(p,a)&&!equal(p,b)&&!out.some(x=>equal(x,p)))out.push(p)}
 return out;
}
export function create(boss,{pcs,anchor,solid=[],difficult=[],halter=false,fore=false,hind=false,hostileAudit=true,lifeCycle=false,tacticalSeed=null}={}){
 const map=mapSpecs[boss];check(map,"unknown boss");
 const actors={boss:{id:"boss",size:"Gargantuan",pos:anchor??map.anchor,hp:boss==="kevin"?697:546,max:boss==="kevin"?697:546,ac:boss==="kevin"?25:22,speed:boss==="kevin"?60:40,side:"boss",reach:boss==="kevin"?30:15,conditions:[],reaction:true,initiative:boss==="kevin"?28:26,conc:false,temp:0,slots:[0,0,0,0],items:[]}};
 for(const p of pcs??[{id:"p1",pos:[20,20]},{id:"p2",pos:[25,20]},{id:"p3",pos:[20,25]}]){
  check(p.id&&!actors[p.id],"duplicate actor");
  actors[p.id]={id:p.id,size:p.size??"Medium",pos:p.pos,hp:p.hp??100,max:p.hp??100,ac:p.ac??18,speed:p.speed??30,side:"party",reach:p.reach??5,conditions:[],reaction:true,initiative:p.initiative??10,attackLimit:p.attackLimit??1,conc:!!p.conc,temp:p.temp??0,sealUntil:p.sealUntil??0,slots:p.slots??[0,4,3,3],items:clone(p.items??[])};
 }
 const s={boss,lifeCycle,tacticalSeed,map:{bounds:map.bounds,solid:[...map.solid,...solid],difficult:[...map.difficult,...difficult]},actors,devices:clone(map.devices),turn:null,serial:0,clock:0,round:0,turned:[],lastInitiative:Infinity,halter,fore,hind,grapples:[],swallowed:[],insideDamage:0,legendary:boss==="kevin"?3:4,shakeUsed:false,banishUsed:false,bellowReady:true,fireReady:true,flameStrikeUsed:false,legendarySpent:0,lrSpent:0,hostileAudit,auditLast:null,auditRound:-1,auditEffects:[],plateDisconnected:false,exposureUntil:0,interrupts:{},mat:null,log:[],endedActor:null,legendaryAfter:null};
 for(const id of ["westCabinet","eastCabinet"])s.devices[id].stock=3;
 if(lifeCycle)for(const p of Object.values(actors).filter(a=>a.side==="party"))Object.assign(p,{dead:false,stable:false,deathFails:0,deathSuccess:0});
 for(const a of Object.values(actors))check(validFootprint(s,a,a.pos,true),"illegal starting footprint "+a.id);
 return s;
}
const actor=(s,id)=>{const a=s.actors[id];check(a,"unknown actor "+id);return a};
const bossActor=s=>s.actors.boss;
const inside=(s,id)=>s.swallowed.includes(id);
const available=a=>a.hp>0&&!a.conditions.includes("incapacitated")&&!a.banished;
const restrained=a=>a.conditions.includes("restrained")||!!a.auditRestraint;
const add=(a,c)=>{if(!a.conditions.includes(c))a.conditions.push(c)};
const remove=(a,c)=>a.conditions=a.conditions.filter(x=>x!==c);
const occupied=(s,id)=>Object.values(s.actors).filter(x=>x.id!==id&&x.pos&&!inside(s,x.id)&&!x.banished&&(x.hp>0||s.lifeCycle&&x.side==="party"&&!x.dead));
function validFootprint(s,a,pos,end=false){
 if(!Array.isArray(pos)||pos.length!==2||!pos.every(x=>Number.isInteger(x)&&x%5===0))return false;
 const cs=cells(a,pos);
 if(cs.some(p=>p[0]<0||p[1]<0||p[0]>=s.map.bounds[0]||p[1]>=s.map.bounds[1]||s.map.solid.some(o=>equal(o,p))))return false;
 for(const o of occupied(s,a.id))if(minDist(cs,cells(o))===0){
  if(end||!(a.side===o.side||o.conditions.includes("incapacitated")||o.size==="Tiny"||Math.abs(sizeRank[a.size]-sizeRank[o.size])>=2))return false;
 }
 return true;
}
export function reach(s,a,b){return minDist(cells(actor(s,a)),cells(actor(s,b)))}
function sightCells(s,from,to,sourceId,targetId){
 if(!from.length||!to.length)return {total:true,half:false};
 const walls=s.map.solid,others=Object.values(s.actors).filter(a=>a.id!==sourceId&&a.id!==targetId&&a.hp>0&&a.pos&&!a.banished&&!inside(s,a.id)).flatMap(a=>cells(a));
 let legal=0,clear=0;
 for(const x of from)for(const y of to){const line=ray(x,y);if(line.some(p=>walls.some(o=>equal(o,p))))continue;legal++;if(!line.some(p=>others.some(o=>equal(o,p))))clear++}
 return {total:!legal,half:legal>0&&!clear};
}
export function cover(s,source,target){
 const a=actor(s,source),b=actor(s,target);
 if(inside(s,source)||inside(s,target))return {total:source!=="boss"&&target!=="boss",half:false};
 return sightCells(s,cells(a),cells(b),source,target);
}
const visible=(s,a,b)=>!cover(s,a,b).total;
const ready=(s,id)=>{check(s.turn?.id===id&&available(actor(s,id)),"not active actor");return s.turn};
function use(s,id,kind="action"){const t=ready(s,id);check(t[kind],"no "+kind+" remaining");t[kind]=false}
const log=(s,type,data={})=>s.log.push({round:s.round,turn:s.turn?.id??null,type,...clone(data)});
// Separate deterministic support-roll stream survives transactional clones.
function supportDie(s,n){s.tacticalSeed=(Math.imul(s.tacticalSeed,1664525)+1013904223)>>>0;return 1+Math.floor(s.tacticalSeed/4294967296*n)}
const tactical=s=>s.tacticalSeed!==null;
export function aura(s,id){
 const a=actor(s,id);if(!tactical(s)||a.side!=="party"||!a.pos||a.banished||inside(s,id))return 0;
 return Object.values(s.actors).some(p=>p.role==="paladin"&&available(p)&&p.pos&&!inside(s,p.id)&&reach(s,p.id,id)<=10&&visible(s,p.id,id))?3:0;
}
export function blessed(s,id){return tactical(s)&&Object.values(s.actors).some(p=>p.conc&&available(p)&&p.blessUntil>s.clock&&p.blessTargets?.includes(id))}
export function saveBonus(s,id){return aura(s,id)+(blessed(s,id)?supportDie(s,4):0)}
export function castBless(s,id,targets,slot=1){
 const a=actor(s,id),t=ready(s,id);
 check(tactical(s)&&["paladin","cleric"].includes(a.role)&&[1,2,3].includes(slot)&&a.slots[slot]>0&&t.action&&!t.slotted&&!inside(s,id),"bless unavailable");
 check(targets.length>0&&targets.length<=slot+2&&new Set(targets).size===targets.length&&targets.every(x=>{const b=actor(s,x);return b.side==="party"&&!b.dead&&!b.banished&&!inside(s,x)&&reach(s,id,x)<=30&&visible(s,id,x)}),"bless targets unavailable");
 use(s,id);a.slots[slot]--;t.slotted=true;a.conc=true;a.blessUntil=s.clock+60;a.blessTargets=[...targets];log(s,"bless",{id,targets,slot});
}
function shieldedHit(s,from,to,roll,bonus,ac){
 const b=actor(s,to),total=roll+bonus;
 if(!tactical(s)||b.role!=="wizard")return roll===20||roll!==1&&total>=ac;
 if(roll===20)return true;if(roll===1)return false;
 const armor=ac+(b.shield?5:0);
 if(total<armor)return false;
 // Selected conservative policy: no reaction slot on own turn, only if it prevents the hit.
 if(!b.shield&&available(b)&&b.reaction&&b.slots[1]>0&&s.turn?.id!==to&&total<armor+5){
  b.slots[1]--;b.reaction=false;b.shield=true;log(s,"shield",{id:to,from,total});return false;
 }
 return true;
}
function expire(s){
 for(const a of Object.values(s.actors)){if(a.blessUntil&&a.blessUntil<=s.clock){a.conc=false;delete a.blessUntil;delete a.blessTargets;log(s,"bless-expired",{id:a.id})}if(a.sealUntil&&a.sealUntil<=s.clock){a.temp=0;a.sealUntil=0}if(a.weakenUntil&&a.weakenUntil<=s.clock)delete a.weakenUntil}
}
const seal=(s,a)=>a.side==="party"&&a.sealUntil>s.clock;
export function beginRound(s){check(!s.turn,"turn open");s.round++;s.turned=[];s.lastInitiative=Infinity;s.clock=(s.round-1)*6;expire(s);log(s,"round")}
export function startTurn(s,id,{acid=56,recharge=null}={}){
 check(!s.turn&&s.round>0,"round/turn boundary required");const a=actor(s,id);check(!a.banished&&!(s.lifeCycle&&a.dead),"banished or dead");
 check(!s.turned.includes(id)&&a.initiative<=s.lastInitiative,"duplicate or out-of-order turn");
 if(s.boss==="aurelius"&&a.initiative<20)check(s.auditRound===s.round,"resolve initiative 20 first");
 if(id==="boss")for(const p of Object.values(s.actors))if(p.banished)check(p.returnPos&&validFootprint(s,p,p.returnPos,true),"actual banish return square required");
 s.turned.push(id);s.lastInitiative=a.initiative;
 s.serial++;s.endedActor=null;s.turn={id,action:true,bonus:true,move:effectiveSpeed(s,a),moveUsed:0,disengage:false,attacks:0,startedDown:s.lifeCycle&&a.side==="party"&&!a.hp};
 a.reaction=available(a);if(tactical(s))a.shield=false;s.insideDamage=0;
 if(id==="boss"){
  s.legendary=legendaryCap(s);s.legendarySpent=0;s.shakeUsed=false;s.banishUsed=false;
  for(const p of Object.values(s.actors))if(p.banished){p.banished=false;check(p.returnPos&&validFootprint(s,p,p.returnPos,true),"actual banish return square required");p.pos=p.returnPos;delete p.returnPos;if(!s.lifeCycle||p.hp>0)remove(p,"incapacitated")}
  if(recharge!==null){check(Number.isInteger(recharge)&&recharge>=1&&recharge<=6,"invalid recharge roll");if(s.boss==="kevin"&&!s.bellowReady)s.bellowReady=recharge>=5;if(s.boss==="aurelius"&&!s.fireReady)s.fireReady=recharge>=5}
  check(Number.isInteger(acid)&&acid>=16&&acid<=96,"acid dice outside 16d6");
  if(s.boss==="kevin"&&a.hp>0)for(const v of s.swallowed)if(!s.lifeCycle||!actor(s,v).dead)damage(s,v,[["acid",acid]],{direct:true});
 }
 log(s,"start-turn",{id});
}
function effectiveSpeed(s,a){if(s.lifeCycle&&a.side==="party"&&!available(a))return 0;if(a.id==="boss")return s.boss==="kevin"&&s.hind?30:a.speed;if(restrained(a)||s.grapples.includes(a.id))return 0;return a.speed}
function legendaryCap(s){return s.boss==="kevin"||s.plateDisconnected?3:4}
function currentLR(s){return Math.max(0,(s.boss==="kevin"?6:s.plateDisconnected?4:5)-s.lrSpent)}
function lr(s){check(currentLR(s)>0,"no legendary resistance");s.lrSpent++}
export function setPlate(s,disconnected){
 check(s.boss==="aurelius","wrong boss");const spent=s.legendarySpent;
 s.plateDisconnected=disconnected;s.legendary=Math.min(s.legendary,Math.max(0,legendaryCap(s)-spent)); // no immediate refill
}
function damage(s,id,parts,{direct=false,source=null,critical=false}={}){
 const a=actor(s,id);if(s.lifeCycle&&a.dead)return 0;let total=0;
 for(const [type,n] of parts){check(Number.isInteger(n)&&n>=0,"invalid damage");
  let v=n;
  if(id==="boss"){if(type==="fire"||s.boss==="kevin"&&type==="poison")v=0;else if(s.boss==="kevin"&&physical.has(type)&&s.exposureUntil<=s.clock)v=Math.floor(v/2)}
  if(direct&&seal(s,a))v=Math.floor(v/2);total+=v;
 }
 const before=a.hp,absorb=Math.min(a.temp,total);a.temp-=absorb;a.hp=Math.max(0,a.hp-total+absorb);
 if(s.lifeCycle&&a.side==="party"&&total>0){
  if(total-absorb-before>=a.max)markDead(s,a,"massive damage");
  else if(!before){a.stable=false;a.deathFails+=critical?2:1;if(a.deathFails>=3)markDead(s,a,"damage at zero");}
  else if(!a.hp){a.stable=false;a.deathFails=0;a.deathSuccess=0;add(a,"unconscious");add(a,"incapacitated");add(a,"prone");a.reaction=false;log(s,"down",{id});if(s.turn?.id===id){s.turn.action=false;s.turn.bonus=false;s.turn.move=0}}
 }
 if(tactical(s)&&a.conc&&a.hp>0&&total>0){
  const dc=Math.min(30,Math.max(10,Math.floor(total/2))),roll=supportDie(s,20)+(a.role==="fighter"?7: a.role==="wizard"?2:3)+saveBonus(s,id);
  if(roll<dc)a.conc=false;log(s,"concentration-save",{id,dc,roll,held:a.conc});
 }
 if(id==="boss"&&source&&inside(s,source)&&s.turn?.id===source)s.insideDamage+=total;
 if(!a.hp){a.conc=false;if(id==="boss"){
   for(const p of s.grapples){remove(actor(s,p),"grappled");remove(actor(s,p),"restrained")}s.grapples=[];
   for(const p of s.swallowed){const v=actor(s,p);remove(v,"restrained");if(s.turn?.id===p)s.turn.move=Math.max(0,effectiveSpeed(s,v)-s.turn.moveUsed)}
  }}
 log(s,"damage",{id,total,source,direct});return total;
}
const deviceRange=(s,id)=>minDist(cells(bossActor(s)),[s.devices[id].pos])<=60;
function beaconActive(s){return Object.entries(s.interrupts).some(([id,until])=>until>s.clock&&s.devices[id]?.hp>0&&deviceRange(s,id))}
function interlockActive(s){return s.interrupts.interlock>s.clock&&s.devices.interlock.hp>0}
function weapon(s,id,name){
 if(id!=="boss")return {reach:actor(s,id).reach,bonus:9,min:1,max:60};
 if(s.boss==="aurelius"){check(name==="rend","wrong attack");return {reach:15,bonus:17,min:4,max:64}}
 const w={bite:{reach:15,bonus:19,min:14,max:106},claw:{reach:15,bonus:19,min:s.fore?12:14,max:s.fore?42:74},tail:{reach:30,bonus:19,min:13,max:58}}[name];check(w,"wrong attack");return w;
}
function attack(s,from,to,name,{roll=20,damage:amount=0,coverBonus=0,mode="melee",components=null,weakenPenalty=0,smite=null}={}){
 const a=actor(s,from),b=actor(s,to),w=weapon(s,from,name);
 check(available(a)&&(b.hp>0||s.lifeCycle&&b.side==="party"&&!b.dead)&&!b.banished,"invalid target/attacker");
 check(Number.isInteger(roll)&&roll>=1&&roll<=20,"roll required");check([0,2,5].includes(coverBonus),"invalid explicit cover");
 const c=cover(s,from,to);check(!c.total,"total cover");
 check(mode==="melee","only melee attack supported");
 check(inside(s,from)&&to==="boss"||!inside(s,from)&&!inside(s,to)&&reach(s,from,to)<=w.reach,"out of reach");
 // roll is the already adjudicated d20 after advantage/disadvantage; no free rolls.
 const prism=s.boss==="aurelius"&&liveExposure(s);
 const ac=to==="boss"?(s.boss==="kevin"&&s.exposureUntil>s.clock?15:prism?14:b.ac):b.ac;
 const hit=shieldedHit(s,from,to,roll,w.bonus+(blessed(s,from)?supportDie(s,4):0),ac+Math.max(c.half?2:0,coverBonus));
 if(!hit){delete b.guidedUntil;log(s,"miss",{from,to,name});if(s.lifeCycle&&a.role==="fighter"&&to==="boss")damage(s,to,[["slashing",5]],{source:from});return false}
 check(Number.isInteger(amount)&&amount>=w.min&&amount<=w.max,"damage outside fixture bound");
 // For Rend, explicit components supplied by caller (physical/fire resistance is per component).
 if(s.boss==="aurelius"&&from==="boss")check(components?.length===2&&components[0][0]==="slashing"&&components[1][0]==="fire"&&components[0][1]+components[1][1]===amount,"Rend damage components required");
 if(from!=="boss"&&components)check(components.every(([t,n])=>["slashing","radiant"].includes(t)&&Number.isInteger(n)&&n>=0)&&components.reduce((n,x)=>n+x[1],0)===amount,"invalid weapon components");
 const parts=from!=="boss"&&components?components:s.boss==="aurelius"&&from==="boss"?components:[[from==="boss"?(name==="bite"?"piercing":name==="tail"||s.fore?"bludgeoning":"slashing"):"slashing",amount]];
 if(smite&&s.lifeCycle&&a.role==="paladin"&&s.turn?.id===from&&s.turn.bonus){
  const level=smite.slot||1,m=roll===20?2:1;
  check([1,2,3].includes(level)&&Number.isInteger(smite.amount)&&smite.amount>=(level+1)*m&&smite.amount<=(level+1)*m*8&&(smite.slot?a.slots[level]>0:a.freeSmite),"invalid smite resource");
  // Spell's radiant addition belongs to the same hit, with a single weakening roll.
  use(s,from,"bonus");if(smite.slot){check(!tactical(s)||!s.turn.slotted,"slotted spell already cast");a.slots[level]--;if(tactical(s))s.turn.slotted=true}else a.freeSmite=false;
  parts.push(["radiant",smite.amount]);log(s,"smite",{id:from,slot:smite.slot});
 }
 const reduced=reduceDamage(s,from,parts,weakenPenalty);delete b.guidedUntil;
 damage(s,to,reduced,{direct:from==="boss",source:from,critical:roll===20||s.lifeCycle&&b.conditions.includes("unconscious")&&reach(s,from,to)<=5});
 if(from==="boss"&&s.boss==="kevin"&&b.hp>0){
  if(name==="bite"&&!s.halter&&!s.grapples.includes(to)){s.grapples.push(to);add(b,"grappled");add(b,"restrained")}
  if(name==="tail"&&sizeRank[b.size]<=4)add(b,"prone");
 }
 return true;
}
export function pcAttack(s,id,to,{roll,damage:amount,coverBonus=0,weakenPenalty=0,components=null}){
 // Single selected Attack action, not full class Extra Attack policy.
 check(s.turn?.id===id&&s.turn.action,"action unavailable");const hit=attack(s,id,to,"weapon",{roll,damage:amount,coverBonus,weakenPenalty,components});use(s,id);return hit
}
export function pcMultiattack(s,id,attacks){
 check(s.turn?.id===id&&s.turn.action&&attacks.length>0&&attacks.length<=actor(s,id).attackLimit,"attack count/action unavailable");
 const next=clone(s);use(next,id);
 for(const a of attacks){if(a.target==="boss"&&s.actors.boss.hp>0&&!next.actors.boss.hp)break;attack(next,id,a.target,"weapon",a);}
 Object.assign(s,next);
}
export function bossMultiattack(s,attacks){
 check(s.turn?.id==="boss"&&s.turn.action,"action unavailable");
 const cap=s.boss==="kevin"?(beaconActive(s)?2:4):3;
 check(attacks.length<=cap&&attacks.length>0,"multiattack count");
 if(s.boss==="kevin")check(attacks[0].name==="bite"&&attacks.slice(1).every(x=>["claw","tail"].includes(x.name)),"bite then limbs");
 // Resolve on a clone: malformed target/damage cannot partially consume the action.
 const next=clone(s);use(next,"boss");
 for(const a of attacks)attack(next,"boss",a.target,a.name,a);
 Object.assign(s,next);
}
export function stand(s,id){const a=actor(s,id),t=ready(s,id);check(a.conditions.includes("prone")&&!restrained(a)&&effectiveSpeed(s,a)>0,"cannot stand");const cost=Math.floor(effectiveSpeed(s,a)/2);check(t.move>=cost,"insufficient movement");t.move-=cost;t.moveUsed+=cost;remove(a,"prone")}
export function dash(s,id){use(s,id);s.turn.move+=effectiveSpeed(s,actor(s,id))}
export function disengage(s,id){use(s,id);s.turn.disengage=true}
function movementCost(s,a,pos){
 const cs=cells(a,pos),difficult=cs.some(p=>s.map.difficult.some(r=>rect(p,r)))||occupied(s,a.id).some(o=>o.side!==a.side&&o.size!=="Tiny"&&minDist(cs,cells(o))===0);
 return 5*(1+Number(difficult)+Number(a.conditions.includes("prone")));
}
function leaving(s,id,next,reaction){
 const a=actor(s,id),old=a.pos;
 for(const o of occupied(s,id).filter(x=>x.side!==a.side&&available(x)&&x.reaction)){
  const names=o.id==="boss"?(s.boss==="kevin"?["bite","claw","tail"]:["rend"]):["weapon"];
  const options=names.filter(n=>{const w=weapon(s,o.id,n);return minDist(cells(o),cells(a,old))<=w.reach&&minDist(cells(o),cells(a,next))>w.reach});
  if(!options.length||!visible(s,o.id,id))continue;
  if(!reaction)continue;const r=reaction({from:o.id,to:id,options,state:s});
  if(r){check(options.includes(r.name),"invalid opportunity weapon");attack(s,o.id,id,r.name,r);o.reaction=false;log(s,"opportunity",{from:o.id,to:id,name:r.name})}
 }
}
function walk(s,id,path,{budget,forced=false,disengaged=false,reaction=null}={}){
 const a=actor(s,id);check(a.pos&&!inside(s,id)&&available(a),"actor cannot move");check(forced||effectiveSpeed(s,a)>0,"speed zero");
 let spent=0;
 // Prevalidate path and costs on a copy; actual reactions can stop movement mid-path.
 const probe=clone(s),pa=actor(probe,id);
 for(let i=0;i<path.length;i++){const p=path[i];check(dist(pa.pos,p)===5&&validFootprint(probe,pa,p,i===path.length-1),"illegal move step");spent+=forced?5:movementCost(probe,pa,p);pa.pos=p;}
 check(spent<=budget,"movement budget exceeded");
 let actual=0;
 for(const p of path){
  if(!forced&&!disengaged)leaving(s,id,p,reaction);
  if(!available(a)||!forced&&effectiveSpeed(s,a)===0)break;
  const previous=a.pos;actual+=forced?5:movementCost(s,a,p);a.pos=p;
  // Grappled creatures move with Kevin if there is an actual legal translated space.
  // Otherwise release rather than teleporting or clipping through a blocked square.
  if(forced&&s.grapples.includes(id)&&reach(s,"boss",id)>15)release(s,id);
  if(id==="boss"&&s.boss==="kevin")for(const v of [...s.grapples]){
   const victim=actor(s,v),q=victim.pos.map((x,j)=>x+p[j]-previous[j]);
   if(validFootprint(s,victim,q,true))victim.pos=q;else release(s,v);
  }
 }
 log(s,"move",{id,feet:actual,pos:a.pos,forced});return actual
}
export function move(s,id,path,opts={}){const t=ready(s,id);const spent=walk(s,id,path,{budget:t.move,disengaged:t.disengage,reaction:opts.reaction});t.move-=spent;t.moveUsed+=spent;return spent}
export function forcedMove(s,id,path,budget){return walk(s,id,path,{budget,forced:true})}
function release(s,id){s.grapples=s.grapples.filter(x=>x!==id);const a=actor(s,id);remove(a,"grappled");remove(a,"restrained")}
export function escapeGrapple(s,id,total){check(s.grapples.includes(id)&&Number.isInteger(total),"not grappled");use(s,id);if(total>=20){release(s,id);s.turn.move=Math.max(0,effectiveSpeed(s,actor(s,id))-s.turn.moveUsed);return true}return false}
export function swallow(s,target,total){
 check(s.boss==="kevin"&&s.turn?.id==="boss"&&s.turn.bonus,"swallow requires boss bonus");
 check(!s.halter&&s.grapples.includes(target)&&sizeRank[actor(s,target).size]<=3&&s.swallowed.length<6,"invalid swallow target");
 check(Number.isInteger(total),"save total required");use(s,"boss","bonus");if(total>=27)return false;
 release(s,target);const a=actor(s,target);s.swallowed.push(target);a.pos=null;add(a,"blinded");add(a,"restrained");return true
}
function eject(s,positions){
 const next=clone(s);for(const id of [...next.swallowed]){
  const a=actor(next,id),p=positions?.[id];check(p&&minDist([p],cells(bossActor(next)))<=10&&validFootprint(next,a,p,true),"actual free ejection square required");
  next.swallowed=next.swallowed.filter(x=>x!==id);a.pos=p;remove(a,"blinded");remove(a,"restrained");add(a,"prone");
 }
 Object.assign(s,next)
}
export function voluntaryRegurgitate(s,positions,{calm=false,consent=false}={}){
 check(s.boss==="kevin"&&calm&&consent&&s.turn?.id==="boss"&&s.turn.action&&s.swallowed.length,"actual calm consent and action required");
 const next=clone(s);use(next,"boss");eject(next,positions);Object.assign(s,next);
}
export function endTurn(s,{conTotal=null,useLR=false,ejectPositions=null,weakenTotal=null}={}){
 const id=s.turn?.id;check(id,"no turn");
 if(s.boss==="kevin"&&s.insideDamage>=60&&bossActor(s).hp>0){check(Number.isInteger(conTotal),"regurgitation save required");if(conTotal<20){if(useLR)lr(s);else eject(s,ejectPositions)}}
 const a=actor(s,id);if(s.lifeCycle&&a.side==="party"&&!a.hp&&!a.dead&&!a.stable&&s.turn.startedDown)check(s.turn.deathSaved,"death save required");if(weakened(s,id)&&a.hp>0){check(Number.isInteger(weakenTotal),"weakening repeat save required");if(weakenTotal>=24)delete a.weakenUntil}
 if(id==="boss")for(const p of Object.values(s.actors))if(p.guidedUntil<=s.round)delete p.guidedUntil;
 if(a.bellowed){remove(a,"frightened");remove(a,"deafened");delete a.bellowed}
 s.turn=null;s.endedActor=id;s.legendaryAfter=null;log(s,"end-turn",{id});
}
export function corpseEscape(s,id,pos){
 check(!bossActor(s).hp&&inside(s,id)&&s.turn?.id===id&&actor(s,id).hp>0,"not inside dead boss");
 const a=actor(s,id);check(s.turn.move>=20&&minDist([pos],cells(bossActor(s)))===5&&validFootprint(s,a,pos,true),"escape needs 20 feet and legal adjacent square");
 s.turn.move-=20;s.turn.moveUsed+=20;s.swallowed=s.swallowed.filter(x=>x!==id);a.pos=pos;remove(a,"blinded");remove(a,"restrained");add(a,"prone")
}
export function worldShake(s,path=[],reaction=null){
 check(s.boss==="kevin","wrong boss");check(!s.turn&&s.endedActor&&s.endedActor!=="boss"&&s.legendaryAfter!==s.endedActor&&s.legendary>0&&!s.shakeUsed,"legendary timing/budget");
 check(!beaconActive(s)&&!(s.fore&&s.hind)&&!(s.mat&&cells(bossActor(s)).every(p=>rect(p,s.mat))),"shake suppressed");
 const next=clone(s);walk(next,"boss",path,{budget:effectiveSpeed(next,bossActor(next)),reaction});
 next.legendary--;next.legendarySpent++;next.shakeUsed=true;next.legendaryAfter=next.endedActor;
 for(const a of Object.values(next.actors))if(bossActor(next).hp>0&&a.id!=="boss"&&a.pos&&a.hp>0&&reach(next,"boss",a.id)<=60&&visible(next,"boss",a.id)){a.conc=false;if(sizeRank[a.size]<=2)add(a,"prone")}
 Object.assign(s,next)
}
export function legendaryMoveAttack(s,path,target,attackSpec,reaction=null){
 check(!s.turn&&s.endedActor&&s.endedActor!=="boss"&&s.legendaryAfter!==s.endedActor&&s.legendary>0,"legendary timing/budget");
 check(s.boss==="kevin"?!beaconActive(s):!interlockActive(s),"legendary suppressed");
 const spec=typeof attackSpec==="function"?null:attackSpec;
 if(spec)check(s.boss==="kevin"?["claw","tail"].includes(spec.name):spec.name==="rend","invalid legendary attack");
 const next=clone(s);walk(next,"boss",path,{budget:Math.floor(effectiveSpeed(next,bossActor(next))/2),reaction});
 if(bossActor(next).hp){const resolved=spec??attackSpec(next);check(s.boss==="kevin"?["claw","tail"].includes(resolved.name):resolved.name==="rend","invalid legendary attack");attack(next,"boss",target,resolved.name,resolved)}next.legendary--;next.legendarySpent++;next.legendaryAfter=next.endedActor;Object.assign(s,next)
}
export function legendaryBanish(s,target,total,amount,returnPos){
 check(s.boss==="aurelius"&&!s.turn&&s.endedActor&&s.endedActor!=="boss"&&s.legendaryAfter!==s.endedActor&&s.legendary>0&&!s.banishUsed&&!interlockActive(s),"banish unavailable");
 const a=actor(s,target);check(target!=="boss"&&available(a)&&reach(s,"boss",target)<=120&&visible(s,"boss",target)&&Number.isInteger(total)&&Number.isInteger(amount)&&amount>=7&&amount<=42,"invalid banish target/roll");
 if(total<24)check(returnPos&&minDist([returnPos],cells(bossActor(s)))<=120&&validFootprint(s,a,returnPos,true),"actual possible return position required");
 s.legendary--;s.legendarySpent++;s.banishUsed=true;s.legendaryAfter=s.endedActor;
 if(total<24){damage(s,target,[["force",amount]],{direct:true});if(s.lifeCycle&&a.dead)return;a.banished=true;a.returnPos=returnPos;a.pos=null;a.conc=false;add(a,"incapacitated")}
}
export function bellow(s,targets,rolls,amount){
 // Cone inclusion supplied by DM/fixture; check range and total cover independently.
 check(s.boss==="kevin"&&!s.halter&&s.bellowReady&&s.turn?.id==="boss"&&s.turn.action,"bellow unavailable");check(Number.isInteger(amount)&&amount>=12&&amount<=144,"invalid 12d12");
 check(new Set(targets).size===targets.length,"duplicate target");
 const next=clone(s);use(next,"boss");next.bellowReady=false;
 for(const id of targets){check(reach(next,"boss",id)<=150&&visible(next,"boss",id)&&Number.isInteger(rolls[id]),"target/save invalid");const fail=rolls[id]<27;
  damage(next,id,[["thunder",fail?amount:Math.floor(amount/2)]],{direct:true});if(fail){const a=actor(next,id);add(a,"deafened");add(a,"frightened");a.bellowed=true}}
 Object.assign(s,next)
}
export function attackDevice(s,id,device,{roll,amount,type="slashing"}){
 const a=actor(s,id),d=s.devices[device];check(d&&d.hp>0&&s.turn?.id===id&&s.turn.action&&available(a),"device action unavailable");
 check(minDist(cells(a),[d.pos])<=(id==="boss"?15:a.reach)&&!sightCells(s,cells(a),[d.pos],id,null).total,"device not in reach/visible");
 check(Number.isInteger(roll)&&roll>=1&&roll<=20&&Number.isInteger(amount)&&amount>=0,"bad attack input");use(s,id);
 if(roll===1||roll!==20&&roll+(id==="boss"?(s.boss==="kevin"?19:17):9)<d.ac+(sightCells(s,cells(a),[d.pos],id,null).half?2:0))return false;
 // Objects' listed Poison/Psychic immunity; Kevin Siege Monster doubles once.
 damageDevice(s,device,amount,type,id==="boss"&&s.boss==="kevin");return true
}
function clearAudit(s,device=null){
 for(const e of s.auditEffects.filter(x=>!device||x.device===device)){const a=actor(s,e.target);if(e.device==="seizure")a.auditRestraint=false;if(e.device==="audit")delete a.suppressedItem}
 s.auditEffects=s.auditEffects.filter(x=>device&&x.device!==device)
}
export function disconnect(s,device){check(["audit","garnishment","penalty","seizure"].includes(device)&&s.devices[device],"unknown conduit");s.devices[device].disconnected=true;clearAudit(s,device)}
export function operateConduit(s,id,device){
 const a=actor(s,id),d=s.devices[device];check(["audit","garnishment","penalty","seizure"].includes(device)&&d.hp>0&&!d.disconnected&&minDist(cells(a),[d.pos])<=5,"conduit inaccessible");
 use(s,id);d.progress=(d.progress??0)+1;if(d.progress===2)disconnect(s,device);
}
export function settleAudit(s){s.hostileAudit=false;clearAudit(s)}
export function auditTick(s,{device=null,target=null,total=null,slot=null,item=null,amount=27}={}){
 check(s.boss==="aurelius"&&!s.turn&&s.round>0&&s.auditRound!==s.round,"audit boundary already processed");
 check(s.lastInitiative>=20&&Object.values(s.actors).every(a=>a.initiative<20||a.hp<=0||a.banished||s.turned.includes(a.id)),"resolve initiative 20 ties first");
 const next=clone(s);clearAudit(next);next.auditRound=next.round;next.lastInitiative=20;
 // Caller schedules initiative 20 after ties. If no legal option, adjudicate none.
 if(!device){next.auditLast=null;Object.assign(s,next);return}
 check(next.hostileAudit&&next.devices[device]?.hp>0&&!next.devices[device].disconnected&&device!==next.auditLast&&["audit","garnishment","penalty","seizure"].includes(device),"audit option unavailable");
 check(target!=="boss"&&actor(next,target).hp>0&&reach(next,"boss",target)<=60&&visible(next,"boss",target)&&Number.isInteger(total),"invalid audit target/save");
 const a=actor(next,target);next.auditLast=device;
 if(device==="penalty"){check(Number.isInteger(amount)&&amount>=6&&amount<=48,"invalid 6d8");damage(next,target,[["psychic",total<20?amount:Math.floor(amount/2)]])}
 else if(total<20){
  if(device==="garnishment"){if(a.slots.slice(1,4).some(n=>n>0)){check([1,2,3].includes(slot)&&a.slots[slot]>0,"actual available slot required");a.slots[slot]--}}
  if(device==="seizure"){a.auditRestraint=true;next.auditEffects.push({device,target})}
  if(device==="audit"){check(a.items.some(x=>x.id===item&&x.magic===true&&!x.artifact),"actual nonartifact magic item required");a.suppressedItem=item;next.auditEffects.push({device,target})}
 }
 Object.assign(s,next)
}
export function escapeAudit(s,id,total){const a=actor(s,id);check(a.auditRestraint&&Number.isInteger(total),"not seized");use(s,id);if(total>=20){a.auditRestraint=false;s.auditEffects=s.auditEffects.filter(e=>e.target!==id||e.device!=="seizure");return true}return false}
export function activateDevice(s,id,device){
 const a=actor(s,id),d=s.devices[device];check(d&&d.hp>0&&s.turn?.id===id&&s.turn.action&&available(a),"device unavailable");
 check(minDist(cells(a),[d.pos])<=5,"not adjacent");
 check(!d.spent&&["westBeacon","eastBeacon","prism","interlock"].includes(device),"not a charged control");
 if(device==="prism")check(minDist([d.pos],cells(bossActor(s)))>0&&deviceRange(s,device)&&!sightCells(s,[d.pos],cells(bossActor(s)),null,"boss").total,"prism range/line");
 if(device.endsWith("Beacon"))check(deviceRange(s,device),"beacon range");
 use(s,id);d.spent=true;if(device==="prism")s.exposureUntil=s.clock+60;else s.interrupts[device]=s.clock+60
}
export function activateHarness(s,id,buckle){check(s.boss==="kevin"&&!s.harnessSpent&&s.harnessFitted&&minDist(cells(actor(s,id)),[buckle])<=5&&minDist([buckle],cells(bossActor(s)))<=5,"harness not accessible/fitted");use(s,id);s.harnessSpent=true;s.exposureUntil=s.clock+60}
export function removeHalter(s){check(s.boss==="kevin"&&s.halter,"no halter");use(s,"boss");s.halter=false}

// Shared spatial primitives for the selected opening policy. Path search is bounded
// by the actual remaining movement; a legal partial approach never implies access.
export function canTarget(s,id,target,range){
 const a=actor(s,id),b=actor(s,target);
 return available(a)&&!b.banished&&b.hp>0&&(inside(s,id)?target==="boss":!inside(s,target)&&reach(s,id,target)<=range)&&visible(s,id,target);
}
export function approach(s,id,{target,point,range=5,sight=true,budget=s.turn?.move??0,avoidBoss=false}){
 const a=actor(s,id);if(!a.pos||!available(a)||effectiveSpeed(s,a)===0)return {path:[],reached:false,feet:0};
 const goal=target?cells(actor(s,target)): [point];check(goal.length&&goal[0],"missing goal");
 const metric=p=>minDist(cells(a,p),goal);
 const reached=p=>metric(p)<=range&&(!sight||!sightCells(s,cells(a,p),goal,id,target??null).total);
 const start=a.pos,queue=[{p:start,path:[],feet:0}],costs=new Map([[key(start),0]]);
 let best=queue[0];
 while(queue.length){
  queue.sort((x,y)=>x.feet-y.feet);const cur=queue.shift();
  if(cur.feet!==costs.get(key(cur.p)))continue;
  if(validFootprint(s,a,cur.p,true)){
   if(reached(cur.p))return {path:cur.path,reached:true,feet:cur.feet};
   if(metric(cur.p)<metric(best.p))best=cur;
  }
  for(const dx of [-5,0,5])for(const dy of [-5,0,5]){
   if(!dx&&!dy)continue;const p=[cur.p[0]+dx,cur.p[1]+dy];
   if(!validFootprint(s,a,p,false)||avoidBoss&&minDist(cells(a,p),cells(bossActor(s)))===0)continue;
   const feet=cur.feet+movementCost(s,a,p),k=key(p);
   if(feet>budget||feet>=(costs.get(k)??Infinity))continue;
   costs.set(k,feet);queue.push({p,path:[...cur.path,p],feet});
  }
 }
 return {path:best.path,reached:false,feet:best.feet};
}
export function issueSeal(s,id,device,{preissue=false,elapsed=0}={}){
 const a=actor(s,id),d=s.devices[device];
 check(["westCabinet","eastCabinet"].includes(device)&&d?.prepared&&d.hp>0&&d.stock>0&&!a.sealIssued&&available(a)&&minDist(cells(a),[d.pos])<=5,"seal unavailable");
 if(preissue)check(!s.round&&Number.isInteger(elapsed)&&elapsed>=0&&elapsed<60,"preissue timing");else use(s,id);
 d.stock--;a.sealIssued=true;a.temp=60;a.sealUntil=preissue?60-elapsed:s.clock+60;log(s,"seal",{id,device});
}
export function selectedHeal(s,id,target,{amount,slot=0,bonus=false,range=5}){
 const a=actor(s,id),b=actor(s,target);
 check(b.side==="party"&&a.side==="party"&&!b.dead&&!b.banished&&!inside(s,id)&&!inside(s,target)&&reach(s,id,target)<=range&&visible(s,id,target),"healing target unavailable");
 check(Number.isInteger(amount)&&amount>0&&(!slot||a.slots[slot]>0&&(!tactical(s)||!s.turn?.slotted)),"healing resource unavailable");
 use(s,id,bonus?"bonus":"action");if(slot){a.slots[slot]--;if(tactical(s))s.turn.slotted=true}healParty(s,b,amount);log(s,"heal",{id,target,amount,slot});
}
export function actionSurge(s,id){
 const a=actor(s,id),t=ready(s,id);check(!t.action&&a.surge>0,"surge unavailable");a.surge--;t.action=true;log(s,"surge",{id});
}
export function selectedSaveSpell(s,id,{name,slot=0,amount,total,useLR=false,point=null,weakenPenalty=0}){
 const a=actor(s,id);
 const spec={sacredFlame:{range:60,type:"radiant",level:0,half:false,min:8,max:29},chainLightning:{range:150,type:"lightning",level:6,half:true,min:10,max:80},acidSplash:{range:60,type:"acid",level:0,half:false,min:3,max:18},lightningBolt:s.lifeCycle&&[3,4,5].includes(slot)?{range:100,type:"lightning",level:slot,half:true,min:slot+5,max:6*(slot+5)}:null}[name];
 check(spec&&slot===spec.level&&(!slot||a.slots[slot]>0&&(!tactical(s)||!s.turn?.slotted))&&canTarget(s,id,"boss",spec.range),"spell target/resource unavailable");
 check(Number.isInteger(amount)&&amount>=spec.min&&amount<=spec.max&&Number.isInteger(total),"resolved spell roll required");
 if(name==="acidSplash"){
  check(point&&cells(bossActor(s)).some(p=>equal(p,point))&&minDist(cells(a),[point])<=60&&!sightCells(s,cells(a),[point],id,"boss").total,"invalid splash origin");
  check(Object.values(s.actors).filter(p=>p.side==="party"&&p.pos&&(p.hp>0||s.lifeCycle&&!p.dead)).every(p=>minDist(cells(p),[point])>5),"splash would affect ally");
 }
 if(name==="lightningBolt")check(lightningLine(s,id,point),"lightning line blocked or would affect ally");
 if(useLR)check(total<17&&currentLR(s)>0,"invalid legendary resistance");
 const reduced=reduceDamage(s,id,[[spec.type,amount]],weakenPenalty)[0][1];
 use(s,id);if(slot){a.slots[slot]--;if(tactical(s))s.turn.slotted=true}if(useLR)lr(s);
 damage(s,"boss",[[spec.type,total>=17||useLR?spec.half?Math.floor(reduced/2):0:reduced]],{source:id});log(s,"spell",{id,name,slot});
}
export function selectedBossAttack(s,choose){
 check(s.turn?.id==="boss"&&s.turn.action,"action unavailable");
 const cap=s.boss==="kevin"?(beaconActive(s)?2:4):3;
 use(s,"boss");
 for(let i=0;i<cap&&bossActor(s).hp;i++){
  const a=choose(i,s);if(!a)break;
  check(s.boss==="kevin"?i===0?a.name==="bite":["claw","tail"].includes(a.name):a.name==="rend","invalid sequence");
  attack(s,"boss",a.target,a.name,a);
 }
}
export const liveInterrupt=s=>s.boss==="kevin"?beaconActive(s):interlockActive(s);
export const footprint=(s,id)=>cells(actor(s,id));
export function freeAdjacent(s,id,range=5){
 const a=actor(s,id);
 for(let x=0;x<s.map.bounds[0];x+=5)for(let y=0;y<s.map.bounds[1];y+=5)
  if(minDist([[x,y]],cells(bossActor(s)))<=range&&validFootprint(s,a,[x,y],true))return [x,y];
 return null;
}


// Conditional pre-initiative staging only; no authority or calm is inferred.
// Each selected 6-second window is charged separately by the caller.
export function stageWalk(s,id,path,{authorized=false,calm=false}={}){
 const a=actor(s,id);
 check(!s.round&&!s.turn&&a.side==="party"&&authorized&&calm,"actual calm authorized staging required");
 const recipients=Object.values(s.actors).filter(p=>p.side==="party"&&p.sealIssued);
 check(recipients.includes(a)&&(s.stagingSeconds??0)+6<=Math.min(...recipients.map(p=>60-p.sealUntil)),"staging interval exhausted");
 check(path.every(p=>minDist(cells(a,p),cells(bossActor(s)))>0),"staging cannot cross boss footprint");
 const spent=walk(s,id,path,{budget:effectiveSpeed(s,a)});
 s.stagingSeconds=(s.stagingSeconds??0)+6;log(s,"stage",{id,feet:spent});return spent;
}
export function controlReady(s,device){
 if(device==="harness")return s.boss==="kevin"&&s.harnessFitted&&!s.harnessSpent;
 const d=s.devices[device];if(!d||d.hp<=0||d.spent)return false;
 if(device==="prism")return deviceRange(s,device)&&minDist([d.pos],cells(bossActor(s)))>0&&!sightCells(s,[d.pos],cells(bossActor(s)),null,"boss").total;
 if(device.endsWith("Beacon"))return deviceRange(s,device);
 return device==="interlock";
}
export function liveExposure(s){
 return s.exposureUntil>s.clock&&(s.boss==="kevin"||s.devices.prism.hp>0&&deviceRange(s,"prism")&&!sightCells(s,[s.devices.prism.pos],cells(bossActor(s)),null,"boss").total);
}

// Ground-plane cone hypothesis: a leading occupied square supplies the origin;
// width is length at that distance (half-width = forward/2). Sample cell centers
// and a ray from that actual origin. Not a full three-dimensional template.
export function coneContents(s,{origin,direction,length}){
 const bc=cells(bossActor(s)),norm=Math.hypot(...direction);
 check(Array.isArray(origin)&&bc.some(p=>equal(p,origin))&&direction.length===2&&Number.isFinite(norm)&&norm>0&&[90,150].includes(length),"invalid cone geometry");
 const unit=direction.map(x=>x/norm);
 const dot=p=>p[0]*unit[0]+p[1]*unit[1];
 check(bc.every(p=>dot(p)<=dot(origin)+1e-8),"cone origin not leading square");
 const included=p=>{
  const q=p.map((x,i)=>x-origin[i]),forward=dot(q),lateral=Math.abs(q[0]*unit[1]-q[1]*unit[0]);
  return forward>0&&forward<=length+1e-8&&lateral<=forward/2+1e-8&&!ray(origin,p).some(x=>s.map.solid.some(o=>equal(o,x)));
 };
 const targets=Object.values(s.actors).filter(a=>a.side==="party"&&(a.hp>0||s.lifeCycle&&!a.dead)&&a.pos&&!a.banished&&!inside(s,a.id)&&cells(a).some(included)).map(a=>a.id);
 const objects=Object.entries(s.devices).filter(([,d])=>d.hp>0&&included(d.pos)).map(([id])=>id);
 return {targets,objects};
}
export function bestCone(s,length,{eligible=null}={}){
 const bc=cells(bossActor(s)),center=bc[0].map((x,i)=>(x+bc.at(-1)[i])/2);
 const dirs=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1],...Object.values(s.actors).filter(a=>a.side==="party"&&a.hp>0&&a.pos).map(a=>a.pos.map((x,i)=>x-center[i]))];
 let best=null;
 for(const direction of dirs){
  if(!Math.hypot(...direction))continue;
  const dot=p=>p[0]*direction[0]+p[1]*direction[1],max=Math.max(...bc.map(dot));
  for(const origin of bc.filter(p=>Math.abs(dot(p)-max)<1e-8)){
   const cone={origin,direction,length},hit=coneContents(s,cone);
   const score=eligible?hit.targets.filter(id=>eligible(id)).length:hit.targets.length;
   if(!best||score>best.score)best={...cone,...hit,score};
  }
 }
 return best;
}
function damageDevice(s,device,amount,type,siege){
 const d=s.devices[device];check(d&&d.hp>0&&Number.isInteger(amount)&&amount>=0,"invalid device damage");
 let n=["poison","psychic"].includes(type)?0:amount*(siege?2:1);
 if(n<(d.threshold??0))n=0;d.hp=Math.max(0,d.hp-n);
 if(!d.hp&&s.boss==="aurelius"&&["audit","garnishment","penalty","seizure"].includes(device))disconnect(s,device);
 if(!d.hp&&device==="plate")setPlate(s,true);
 log(s,"device-damage",{device,amount:n,hp:d.hp});
}
export function bossCone(s,cone,rolls,amount){
 const k=s.boss==="kevin";check(cone.length===(k?150:90),"wrong breath length");
 const hit=coneContents(s,cone);
 check(Object.keys(rolls).length===hit.targets.length&&hit.targets.every(id=>Number.isInteger(rolls[id])),"all actual cone saves required");
 if(k){
  bellow(s,hit.targets,rolls,amount);
  // The Bellow affects unworn/unheld fixtures in its actual area; Siege Monster once.
  for(const id of hit.objects)damageDevice(s,id,amount,"thunder",true);
 }else{
  check(s.turn?.id==="boss"&&s.turn.action&&s.fireReady,"fire breath unavailable");
  check(Number.isInteger(amount)&&amount>=13&&amount<=130,"invalid 13d10");
  use(s,"boss");s.fireReady=false;
  for(const id of hit.targets)damage(s,id,[["fire",rolls[id]<24?amount:Math.floor(amount/2)]],{direct:true});
 }
 log(s,k?"bellow":"fire-breath",{origin:cone.origin,direction:cone.direction,targets:hit.targets,objects:k?hit.objects:[]});return hit;
}
export function canAttackDevice(s,id,device){
 const a=actor(s,id),d=s.devices[device];return !!d&&d.hp>0&&available(a)&&minDist(cells(a),[d.pos])<=(id==="boss"?15:a.reach)&&!sightCells(s,cells(a),[d.pos],id,null).total;
}
export function removeBootPair(s,pair){
 check(s.boss==="kevin"&&["fore","hind"].includes(pair)&&s[pair],"boot pair unavailable");
 use(s,"boss");s[pair]=false;if(pair==="hind")s.turn.move=Math.max(0,effectiveSpeed(s,bossActor(s))-s.turn.moveUsed);log(s,"remove-boots",{pair});
}
export function removeHarness(s){
 check(s.boss==="kevin"&&s.harnessFitted,"harness unavailable");use(s,"boss");s.harnessFitted=false;log(s,"remove-harness");
}
export function shakeReady(s){return s.boss==="kevin"&&!s.shakeUsed&&!beaconActive(s)&&!(s.fore&&s.hind)&&!(s.mat&&cells(bossActor(s)).every(p=>rect(p,s.mat)))}
export function returnBanishSquare(s,id){
 const a=actor(s,id);check(a.banished&&a.returnPos,"not banished");
 const original=a.returnPos,legal=p=>minDist([p],cells(bossActor(s)))<=120&&validFootprint(s,a,p,true);
 if(legal(original))return original;
 const candidates=[];for(let x=0;x<s.map.bounds[0];x+=5)for(let y=0;y<s.map.bounds[1];y+=5)if(legal([x,y]))candidates.push([x,y]);
 candidates.sort((x,y)=>dist(x,original)-dist(y,original)||x[0]-y[0]||x[1]-y[1]);check(candidates.length,"no actual return square");return candidates[0];
}
export const bossSpeed=s=>effectiveSpeed(s,bossActor(s));


// The selected dragon spell layer uses the established 2024 attack/damage tuples.
export const weakened=(s,id)=>(actor(s,id).weakenUntil??0)>s.clock;
export const guided=(s,id)=>(actor(s,id).guidedUntil??-1)>=s.round;
function reduceDamage(s,id,parts,penalty){
 check(Number.isInteger(penalty)&&(weakened(s,id)?penalty>=1&&penalty<=10:penalty===0),"actual weakening damage roll required");
 // One reduction per damage roll, not per component. Apply in listed component order.
 return parts.map(([type,n])=>{const removed=Math.min(n,penalty);penalty-=removed;return [type,n-removed]});
}
export function weakTargets(s,cone){
 check(s.boss==="aurelius"&&cone.length===90,"wrong weakening cone");
 return coneContents(s,cone).targets.filter(id=>!weakened(s,id));
}
function weakeningBreath(s,cone,rolls){
 const ids=weakTargets(s,cone);
 check(Object.keys(rolls).length===ids.length&&ids.every(id=>Number.isInteger(rolls[id])),"all eligible weakening saves required");
 for(const id of ids)if(rolls[id]<24)actor(s,id).weakenUntil=s.clock+60;
 log(s,"weakening-breath",{targets:ids,failed:ids.filter(id=>weakened(s,id))});
}
function guidingBolt(s,id,{roll,amount}){
 check(s.boss==="aurelius"&&canTarget(s,"boss",id,120)&&id!=="boss","guiding target unavailable");
 check(Number.isInteger(roll)&&roll>=1&&roll<=20,"invalid guiding attack");
 const crit=roll===20;check(Number.isInteger(amount)&&amount>=(crit?14:7)&&amount<=(crit?84:42),"invalid guiding damage");
 const a=actor(s,id),coverBonus=cover(s,"boss",id).half?2:0;
 const hit=shieldedHit(s,"boss",id,roll,16,a.ac+coverBonus);
 delete a.guidedUntil;
 if(hit){damage(s,id,[["radiant",amount]],{direct:true,source:"boss",critical:crit});if(a.hp)a.guidedUntil=s.round+1}
 log(s,"guiding-bolt",{id,hit});return hit;
}
export function dragonMultiattack(s,choose){
 check(s.boss==="aurelius"&&s.turn?.id==="boss"&&s.turn.action,"dragon multiattack unavailable");
 const next=clone(s);use(next,"boss");let replaced=false;
 for(let i=0;i<3&&bossActor(next).hp;i++){
  const spec=choose(i,next);if(!spec)break;
  if(spec.name==="rend"){attack(next,"boss",spec.target,"rend",spec);continue}
  check(!replaced&&["guidingBolt","weakeningBreath"].includes(spec.name),"only one multiattack replacement");
  replaced=true;
  if(spec.name==="guidingBolt")guidingBolt(next,spec.target,spec);else weakeningBreath(next,spec.cone,spec.rolls);
 }
 Object.assign(s,next);
}
export function legendaryGuidingLight(s,id,spec){
 check(s.boss==="aurelius"&&!s.turn&&s.endedActor&&s.endedActor!=="boss"&&s.legendaryAfter!==s.endedActor&&s.legendary>0&&!interlockActive(s),"guiding light unavailable");
 const next=clone(s);guidingBolt(next,id,spec);next.legendary--;next.legendarySpent++;next.legendaryAfter=next.endedActor;
 log(next,"guiding-light",{id});Object.assign(s,next);
}
// Ground-plane section of a 10-ft-radius vertical cylinder. Actual unobstructed
// line to the chosen center and target cells is required in this 2D fixture.
export function flameStrikeTargets(s,point){
 check(s.boss==="aurelius"&&Array.isArray(point)&&point.length===2&&point.every((x,i)=>Number.isInteger(x)&&x%5===0&&x>=0&&x<s.map.bounds[i])&&minDist(cells(bossActor(s)),[point])<=60&&!sightCells(s,cells(bossActor(s)),[point],"boss",null).total,"invalid flame strike center");
 const included=a=>cells(a).some(p=>Math.hypot(p[0]-point[0],p[1]-point[1])<=10&&!ray(point,p).some(x=>s.map.solid.some(o=>equal(o,x))));
 return Object.values(s.actors).filter(a=>(a.hp>0||s.lifeCycle&&a.side==="party"&&!a.dead)&&a.pos&&!a.banished&&!inside(s,a.id)&&included(a)).map(a=>a.id);
}
export function flameStrike(s,point,rolls,fire,radiant){
 check(s.boss==="aurelius"&&s.turn?.id==="boss"&&s.turn.action&&!s.flameStrikeUsed,"flame strike unavailable");
 check([fire,radiant].every(x=>Number.isInteger(x)&&x>=6&&x<=36),"invalid level-six damage");
 const ids=flameStrikeTargets(s,point);check(Object.keys(rolls).length===ids.length&&ids.every(id=>Number.isInteger(rolls[id])),"all cylinder saves required");
 use(s,"boss");s.flameStrikeUsed=true;
 for(const id of ids){const half=rolls[id]>=24;damage(s,id,[["fire",half?Math.floor(fire/2):fire],["radiant",half?Math.floor(radiant/2):radiant]],{direct:true,source:"boss"})}
 log(s,"flame-strike",{point,targets:ids});
}

function markDead(s,a,reason){
 a.dead=true;a.hp=0;a.stable=false;a.conc=false;a.reaction=false;if(s.grapples.includes(a.id))release(s,a.id);
 add(a,"unconscious");add(a,"incapacitated");add(a,"prone");log(s,"death",{id:a.id,reason});
}
function healParty(s,a,amount){
 const down=!a.hp;a.hp=Math.min(a.max,a.hp+amount);
 if(s.lifeCycle&&down&&a.hp){a.deathFails=0;a.deathSuccess=0;a.stable=false;remove(a,"unconscious");if(!a.banished)remove(a,"incapacitated");log(s,"revived",{id:a.id});}
}
export function deathSave(s,id,roll){
 const a=actor(s,id);check(s.lifeCycle&&s.turn?.id===id&&a.side==="party"&&!a.hp&&!a.dead&&!a.stable&&!s.turn.deathSaved,"death save unavailable");
 check(Number.isInteger(roll)&&roll>=1&&roll<=20,"invalid death save");s.turn.deathSaved=true;
 if(roll===20){healParty(s,a,1);s.turn.action=true;s.turn.bonus=true;s.turn.move=effectiveSpeed(s,a);a.reaction=true}
 else if(roll===1||roll+saveBonus(s,id)<10){a.deathFails+=roll===1?2:1;if(a.deathFails>=3)markDead(s,a,"death saves")}
 else{a.deathSuccess++;if(a.deathSuccess>=3){a.stable=true;a.deathFails=0;a.deathSuccess=0}}
 log(s,"death-save",{id,roll,dead:a.dead,stable:a.stable});
}
export function layOnHands(s,id,target,amount){
 const a=actor(s,id);check(s.lifeCycle&&a.role==="paladin"&&Number.isInteger(amount)&&amount>0&&amount<=a.lay,"lay on hands unavailable");
 selectedHeal(s,id,target,{amount,bonus:true,range:5});a.lay-=amount;log(s,"lay",{id,target,amount});
}
export function missile(s,id,{slot,amount,weakenPenalty=0}){
 const a=actor(s,id);check(s.lifeCycle&&Number.isInteger(slot)&&slot>=1&&slot<=5&&a.slots[slot]>0&&(!tactical(s)||!s.turn?.slotted)&&canTarget(s,id,"boss",120),"missile unavailable");
 check(Number.isInteger(amount)&&amount>=(slot+2)*2&&amount<=(slot+2)*5,"invalid missile damage");
 const parts=reduceDamage(s,id,[["force",amount]],weakenPenalty);
 use(s,id);a.slots[slot]--;if(tactical(s))s.turn.slotted=true;
 if(s.boss==="kevin"&&!(s.appetiteSuppressedUntil>s.clock)){const b=bossActor(s);b.hp=Math.min(b.max,b.hp+10*slot);log(s,"appetite",{id,slot})}
 else damage(s,"boss",parts,{source:id});
 log(s,"spell",{id,name:"magicMissile",slot});
}

export function lightningLine(s,id,direction){
 const a=actor(s,id);if(!s.lifeCycle||!a.pos||inside(s,id)||!Array.isArray(direction)||direction.length!==2)return false;
 const norm=Math.hypot(...direction);if(!Number.isFinite(norm)||!norm)return false;
 const unit=direction.map(x=>x/norm),origin=a.pos;
 const touch=p=>{const q=p.map((x,i)=>x-origin[i]),f=q[0]*unit[0]+q[1]*unit[1],side=Math.abs(q[0]*unit[1]-q[1]*unit[0]);return f>0&&f<=100&&side<=2.5+1e-8&&!ray(origin,p).some(x=>s.map.solid.some(o=>equal(o,x)))};
 return cells(bossActor(s)).some(touch)&&!Object.values(s.actors).some(p=>p.id!==id&&p.side==="party"&&!p.dead&&p.pos&&cells(p).some(touch));
}
