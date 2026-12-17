// Directed actual-turn fixture for ENC-06; not a DM authority/access or 3D geometry engine.
const check=(x,m)=>{if(!x)throw Error(m)};
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const gearKeys=["clasp","calibrator","brooch"];
const scene="LOC-TE-07/reception",alcove="LOC-TE-07/alcove";
const log=(s,type,data={})=>s.log.push({type,round:s.round,turn:s.turn?.id??null,...structuredClone(data)});
const actor=(s,id)=>id==="boss"?s.boss:s.pcs[id];
const living=p=>p&&!p.dead&&p.hp>0;
const enabled=(s,k)=>s.gear[k].issued&&!s.gear[k].suppressed&&s.gear[k].hp>0;
const activeCharter=s=>s.charter&&s.alcove.hp>0;
const local=(s,id,other)=>actor(s,id)?.scene===actor(s,other)?.scene;
const geometry=(s,from,to,e,max)=>check(local(s,from,to)&&e.visible===true&&int(e.distance,0,max),"not locally visible/in range");
const ready=(s,id)=>{check(s.turn?.id===id&&living(actor(s,id)),"not active turn");return s.turn};
const action=(s,id,kind="action")=>{const t=ready(s,id);check(t[kind],"action spent");t[kind]=false};
export function eligible(s,id){const p=s.pcs[id];return !!p&&p.title&&!p.exempt&&!p.standDown&&!(p.pauseUntil>s.clock)}
export function allowed(s,id,method){
 const p=s.pcs[id];if(!p||!living(s.boss)||!living(p)||!local(s,"boss",id))return false;
 if(p.defense&&method!=="bow")return true;
 if(p.defense&&method==="bow"&&p.defenseBow&&!p.restricted)return true;
 return eligible(s,id)&&s.noticeUntil!==null&&s.clock>=s.noticeUntil&&(method!=="bow"||!p.restricted&&s.bowIssued);
}
export function createExecutioner({party,order,withheld=[],bowIssued=true,charter=true,location=scene,noticeLearned=[],restricted=[],preWard=[],verifiedPrepared=false}={}){
 check(Array.isArray(party)&&party.length>0&&party.every(p=>typeof p.id==="string"&&p.id!=="boss"&&int(p.hp,1,300)&&int(p.ac,1,30)),"invalid party");
 const pcs=Object.fromEntries(party.map(p=>[p.id,{...p,max:p.hp,scene:p.scene??location,title:p.title!==false,exempt:false,standDown:false,restricted:restricted.includes(p.id),pauseUntil:0,pausedOnce:false,defense:false,defenseBow:false,temp:p.temp??0,wardUntil:preWard.includes(p.id)?28800:0,dead:false,stable:false,fails:0,success:0,blindUntil:0}]));
 check(Object.keys(pcs).length===party.length&&withheld.every(k=>gearKeys.includes(k))&&[...noticeLearned,...restricted,...preWard].every(id=>pcs[id]),"invalid setup");
 check(verifiedPrepared||(!withheld.length&&bowIssued&&charter&&!restricted.length&&!preWard.length&&!noticeLearned.length),"conditional preparation not established");
 order=order??["boss",...Object.keys(pcs)];check(order.length===party.length+1&&new Set(order).size===order.length&&order.includes("boss")&&Object.keys(pcs).every(id=>order.includes(id)),"invalid initiative");
 return {pcs,boss:{hp:297,max:297,temp:0,ac:21,scene:location,dead:false,unconscious:false,body:1,aid:3,lr:4,legendary:0,gazeUsed:false},order:[...order],round:0,clock:0,cursor:0,turn:null,after:null,noticeUntil:null,noticeLearned:[...noticeLearned],gear:Object.fromEntries(gearKeys.map(k=>[k,{issued:!withheld.includes(k),suppressed:false,hp:20,progress:0}])),bowIssued,charter,alcove:{hp:60},bellUntil:0,bellInRange:false,bellSpent:false,pending:null,warnings:{},log:[]};
}
function restore(s){
 const b=s.boss;b.hp=297;b.temp=0;b.dead=false;b.unconscious=false;b.body++;b.scene=alcove;b.position=null;b.legendary=0;b.gazeUsed=true;s.pending=null;
 log(s,"restored",{body:b.body,scene:b.scene}); // actual relocation; no automatic pursuit or further attacks this turn
}
function actualDeath(s){
 const b=s.boss;check(!b.dead,"already dead");b.hp=0;b.dead=true;b.temp=0;b.unconscious=false;b.legendary=0;
 if(s.turn?.id==="boss"){s.turn.action=false;s.turn.bonus=false;s.turn.attacks=2}
 log(s,"boss-death",{scene:b.scene});
 if(activeCharter(s)&&b.scene!==alcove){
  if(s.bellUntil>s.clock&&s.bellInRange)s.pending={deathScene:b.scene,position:b.position??null};
  else restore(s);
 }
}
function resolvePending(s){
 if(!s.pending)return;
 if(!activeCharter(s)){s.pending=null;return}
 if(s.bellUntil<=s.clock||!s.bellInRange)restore(s);
}
function bossDamage(s,parts,lethal){
 const b=s.boss;check(living(b),"boss not alive");
 check(Array.isArray(parts)&&parts.length&&parts.every(([kind,n])=>typeof kind==="string"&&int(n,0,300)),"invalid damage");
 const amount=parts.filter(([k])=>!["radiant","poison"].includes(k)).reduce((n,[,d])=>n+d,0);
 const absorb=Math.min(b.temp,amount);b.temp-=absorb;const before=b.hp;b.hp=Math.max(0,b.hp-amount+absorb);log(s,"boss-damage",{hp:before-b.hp,temp:absorb});
 if(!b.hp){if(lethal)actualDeath(s);else{b.unconscious=true;b.legendary=0;log(s,"boss-unconscious")}}
}
function pcDeath(s,id){const p=s.pcs[id];p.hp=0;p.dead=true;p.stable=false;log(s,"pc-death",{id})}
function damage(s,id,n,crit=false){
 const p=s.pcs[id];if(p.dead||!n)return;
 const before=p.hp,absorb=Math.min(p.temp,n);p.temp-=absorb;const amount=n-absorb;
 if(!amount&&before)return;
 if(before&&amount>=before&&p.wardUntil>s.clock){p.hp=1;p.wardUntil=0;log(s,"ward",{id,kind:"damage"});return}
 if(amount-before>=p.max){pcDeath(s,id);return}
 p.hp=Math.max(0,before-amount);
 if(!before){p.stable=false;p.fails+=crit?2:1;if(p.fails>=3)pcDeath(s,id)}
 else if(!p.hp){p.fails=0;p.success=0;p.stable=false;p.prone=true;log(s,"down",{id})}
}
function save(s,id,e,kind,dc){
 const p=s.pcs[id],warning=!!s.warnings[id]&&["bow","gaze"].includes(kind);
 check(Array.isArray(e.rolls)&&e.rolls.length===2&&e.rolls.every(x=>int(x,1,20)),"two resolved save rolls required");
 check(int(e.mod,-5,20),"invalid save modifier");
 if(warning)delete s.warnings[id];
 const adv=warning||e.adv===true,dis=e.dis===true;
 const roll=adv===dis?e.rolls[0]:adv?Math.max(...e.rolls):Math.min(...e.rolls);
 const total=roll+e.mod;log(s,"save",{id,kind,warning,total,dc});return total>=dc;
}
function attackSlot(s,method){
 const t=ready(s,"boss");check(t.attacks<2&&(t.action||t.attacks>0)&&(!t.bow||method!=="bow"),"multiattack exhausted");
 if(!t.attacks)action(s,"boss");t.attacks++;if(method==="bow")t.bow=true;
}
function legendary(s){check(!s.turn&&s.after&&s.after!=="boss"&&s.boss.legendary>0&&living(s.boss),"legendary unavailable");s.after=null;s.boss.legendary--}
function heal(s,id,n){const p=s.pcs[id];check(!p.dead&&int(n,1,100),"healing unavailable");const down=!p.hp;p.hp=Math.min(p.max,p.hp+n);if(down){p.stable=false;p.fails=0;p.success=0;log(s,"revived",{id})}}
function mutate(s,e){
 const b=s.boss;
 switch(e.type){
 case "start":{
  check(!s.turn&&s.order[s.cursor]===e.id,"initiative order");if(s.cursor===0){s.round++;s.clock=(s.round-1)*6;resolvePending(s)}
  const id=e.id;s.after=null;for(const k of Object.keys(s.warnings))if(s.warnings[k]===id)delete s.warnings[k];
  s.turn={id,action:living(actor(s,id)),bonus:living(actor(s,id)),attacks:0,bow:false,slotted:false};
  if(id==="boss"&&living(b)){b.legendary=3;b.gazeUsed=false;if(enabled(s,"clasp"))b.temp=40}
  break;
 }
 case "end":{
  check(s.turn?.id===e.id,"wrong turn");const p=s.pcs[e.id];if(p&&!p.hp&&!p.dead&&!p.stable)check(s.turn.deathSaved,"death save required");
  s.turn=null;s.after=p?.dead?null:e.id;s.cursor=(s.cursor+1)%s.order.length;break;
 }
 case "notice":
  ready(s,"boss");check(s.noticeUntil===null&&e.audible===true,"notice unavailable");s.noticeUntil=s.clock+6;log(s,"notice");break;
 case "present":{
  check(s.pcs[e.id]&&local(s,e.id,"boss")&&e.received===true,"presentation not received");action(s,e.id);
  const valid=e.authenticated===true&&e.actualDocument===true&&Array.isArray(e.targets)&&e.targets.length&&new Set(e.targets).size===e.targets.length&&e.targets.every(id=>s.pcs[id]);
  if(!valid){log(s,"invalid-document",{id:e.id});break}
  if(["resign","immunity","standdown","protect","restrict"].includes(e.kind)){
   for(const id of e.targets){const p=s.pcs[id];if(e.kind==="resign")p.title=false;else if(e.kind==="immunity")p.exempt=true;else if(e.kind==="restrict")p.restricted=true;else p.standDown=true}
   log(s,"amendment",{kind:e.kind,targets:e.targets});
  }else throw Error("unsupported document scope");
  break;
 }
 case "pause":{
  check(s.pcs[e.id]&&e.evidence===true&&e.received===true&&local(s,e.id,"boss")&&!s.pcs[e.id].defense&&!s.pcs[e.id].pausedOnce,"pause unavailable");
  action(s,e.id);s.pcs[e.id].pauseUntil=s.clock+300;s.pcs[e.id].pausedOnce=true;break;
 }
 case "cease":check(s.pcs[e.id]&&e.verified===true,"cessation not verified");s.pcs[e.id].defense=false;s.pcs[e.id].defenseBow=false;break;
 case "study":{
  check(s.noticeLearned.includes(e.id)&&living(b)&&local(s,e.id,"boss")&&e.seesOrHears===true&&int(e.distance,0,120),"study unavailable");
  if(e.ally!==undefined)check(e.ally!==e.id&&living(s.pcs[e.ally])&&local(s,e.id,e.ally)&&e.hears===true&&int(e.allyDistance,0,30),"ally unavailable");
  action(s,e.id);for(const id of [e.id,e.ally].filter(Boolean))if(!s.warnings[id])s.warnings[id]=e.id;break;
 }
 case "sword":{
  check(allowed(s,e.target,"sword"),"target not eligible");geometry(s,"boss",e.target,e,e.ranged?120:10);
  const p=s.pcs[e.target],m=e.roll===20?2:1;check([0,2,5].includes(e.cover??0)&&int(e.roll,1,20)&&int(e.slash,4*m+8,24*m+8)&&int(e.radiant,8*m,64*m),"invalid sword rolls");
  attackSlot(s,"sword");const hit=e.roll===20||e.roll!==1&&e.roll+15>=p.ac+(e.cover??0);if(hit)damage(s,e.target,e.slash+e.radiant,e.roll===20);log(s,"sword",{target:e.target,hit});break;
 }
 case "bow":{
  check(s.bowIssued&&allowed(s,e.target,"bow"),"bow not authorized");geometry(s,"boss",e.target,e,600);
  const p=s.pcs[e.target];attackSlot(s,"bow");
  if(save(s,e.target,e,"bow",enabled(s,"calibrator")?24:21))break;
  if(p.hp<=100){if(p.wardUntil>s.clock){p.wardUntil=0;log(s,"ward",{id:e.target,kind:"instant"})}else pcDeath(s,e.target)}
  else{check(int(e.piercing,10,38)&&int(e.radiant,8,64),"invalid bow damage");damage(s,e.target,e.piercing+e.radiant)}
  break;
 }
 case "gaze":{
  check(!b.gazeUsed&&allowed(s,e.target,"gaze"),"gaze unavailable");geometry(s,"boss",e.target,e,120);legendary(s);b.gazeUsed=true;
  if(!save(s,e.target,e,"gaze",25))s.pcs[e.target].blindUntil=s.clock+60;break;
 }
 case "teleport":{
  check(e.scene===b.scene&&e.visible===true&&e.unoccupied===true&&int(e.distance,0,enabled(s,"brooch")?90:60)&&Array.isArray(e.targets)&&new Set(e.targets.map(t=>t.id)).size===e.targets.length&&e.exactArea===true&&Array.isArray(e.destination)&&e.destination.length===2&&e.destination.every(Number.isFinite)&&int(e.damage,2,20),"invalid teleport");
  check(Object.keys(s.pcs).some(id=>allowed(s,id,"sword")),"no active confrontation");
  for(const t of e.targets)check(s.pcs[t.id]&&local(s,"boss",t.id)&&t.inArea===true&&int(t.distance,0,10)&&(eligible(s,t.id)&&s.noticeUntil!==null&&s.clock>=s.noticeUntil||s.pcs[t.id].defense),"non-target or invalid area");
  legendary(s);b.position=[...e.destination];
  for(const t of e.targets)damage(s,t.id,save(s,t.id,t,"teleport",25)?Math.floor(e.damage/2):e.damage);
  log(s,"teleport",{destination:e.destination,targets:e.targets.map(t=>t.id)});break;
 }
 case "aid":{
  check(b.aid>0&&int(e.amount,14,42),"aid unavailable");action(s,"boss","bonus");b.aid--;b.hp=Math.min(b.max,b.hp+e.amount);break;
 }
 case "pcAttack":{
  check(s.pcs[e.id]&&living(b)&&Array.isArray(e.hits)&&e.hits.length>0&&e.hits.length<=(s.pcs[e.id].attackLimit??1),"invalid attack");
  check([5,120,150].includes(e.range)&&[0,2,5].includes(e.cover??0),"invalid range/cover");geometry(s,e.id,"boss",e,e.range);action(s,e.id);s.pcs[e.id].defense=true;
  const body=b.body;for(const h of e.hits){check(int(h.roll,1,20)&&int(h.bonus,-5,30)&&typeof h.lethal==="boolean","invalid hit");if(b.dead||b.unconscious||b.body!==body)break;if(h.roll===20||h.roll!==1&&h.roll+h.bonus>=21+(e.cover??0))bossDamage(s,h.parts,h.lethal)}
  break;
 }
 case "pcSpell":{
  check(s.pcs[e.id]&&living(b)&&int(e.dc,1,30)&&Array.isArray(e.rolls)&&e.rolls.length===2&&e.rolls.every(n=>int(n,1,20))&&int(e.mod,-5,20)&&typeof e.lethal==="boolean","invalid spell");
  geometry(s,e.id,"boss",e,150);const p=s.pcs[e.id];check(!e.slot||p.slots?.[e.slot]>0&&!s.turn.slotted,"slot unavailable");action(s,e.id);if(e.slot){p.slots[e.slot]--;s.turn.slotted=true}p.defense=true;
  const success=Math.max(...e.rolls)+e.mod>=e.dc;check(!e.useLR||!success&&b.lr>0,"resistance unavailable");if(e.useLR)b.lr--;
  check(Array.isArray(e.parts)&&e.parts.length&&e.parts.every(([k,n])=>typeof k==="string"&&int(n,0,300)),"invalid spell damage");
  const parts=e.parts.map(([k,n])=>[k,success||e.useLR?(e.half?Math.floor(n/2):0):n]);bossDamage(s,parts,e.lethal);break;
 }
 case "heal":{
  const p=s.pcs[e.id],q=s.pcs[e.target];check(p&&q&&!q.dead&&local(s,e.id,e.target)&&e.visible===true,"healing unavailable");
  if(e.kind==="wind"){check(e.id===e.target&&p.role==="fighter"&&p.wind>0&&int(e.amount,12,21),"wind unavailable");action(s,e.id,"bonus");p.wind--}
  else if(e.kind==="lay"){check(p.role==="paladin"&&p.lay>=e.amount&&int(e.distance,0,5),"lay unavailable");action(s,e.id,"bonus");p.lay-=e.amount}
  else{check(e.kind==="word"&&p.role==="cleric"&&[1,2,3].includes(e.slot)&&p.slots[e.slot]>0&&!s.turn.slotted&&int(e.distance,0,60)&&int(e.amount,2*e.slot+5,8*e.slot+5),"word unavailable");action(s,e.id,"bonus");p.slots[e.slot]--;s.turn.slotted=true}
  heal(s,e.target,e.amount);break;
 }
 case "deathSave":{
  const p=s.pcs[e.id];check(p&&!p.hp&&!p.dead&&!p.stable&&s.turn?.id===e.id&&!s.turn.deathSaved&&int(e.roll,1,20),"death save unavailable");s.turn.deathSaved=true;
  if(e.roll===20){heal(s,e.id,1);s.turn.action=true;s.turn.bonus=true}
  else if(e.roll<10){p.fails+=e.roll===1?2:1;if(p.fails>=3)pcDeath(s,e.id)}
  else if(++p.success>=3){p.stable=true;p.fails=0;p.success=0}
  break;
 }
 case "ward":{
  const p=s.pcs[e.id],q=s.pcs[e.target];check(p?.role==="cleric"&&q&&!q.dead&&local(s,e.id,e.target)&&e.visible===true&&int(e.distance,0,5)&&p.slots[4]>0&&!s.turn.slotted,"ward unavailable");action(s,e.id);p.slots[4]--;s.turn.slotted=true;q.wardUntil=s.clock+28800;break;
 }
 case "gearSuppression":{
  check(gearKeys.includes(e.key)&&e.verified===true&&typeof e.on==="boolean","gear suppression unverified");s.gear[e.key].suppressed=e.on;if(e.key==="clasp"&&e.on)b.temp=0;break;
 }
 case "removeGear":{
  const g=s.gear[e.key];check(g?.issued&&local(s,e.id,"boss")&&int(e.distance,0,5)&&(e.cooperation===true||e.key==="calibrator"&&e.bowFree===true||b.unconscious||b.dead),"gear removal unavailable");action(s,e.id);
  if(++g.progress>=(e.key==="calibrator"?2:1)){g.issued=false;if(e.key==="clasp")b.temp=0}break;
 }
 case "charter":check(!s.turn&&e.verified===true&&e.elapsed>=900&&e.authorized===true,"charter revocation unverified");s.charter=false;resolvePending(s);break;
 case "alcoveAttack":{
  check(s.alcove.hp>0&&actor(s,e.id)?.scene===alcove&&e.access===true&&int(e.distance,0,5)&&int(e.roll,1,20)&&int(e.bonus,-5,30)&&int(e.damage,0,300),"alcove inaccessible");action(s,e.id);
  if(e.roll!==1&&(e.roll===20||e.roll+e.bonus>=19)&&e.damage>=10&&!["poison","psychic"].includes(e.damageType)){s.alcove.hp=Math.max(0,s.alcove.hp-e.damage);resolvePending(s)}break;
 }
 case "bell":{
  check(e.verified===true&&typeof e.inRange==="boolean"&&int(e.until,s.clock,s.clock+60)&&(!s.bellSpent||e.until===s.bellUntil),"bell state unverified");s.bellSpent=true;s.bellUntil=e.until;s.bellInRange=e.inRange;resolvePending(s);break;
 }
 case "actualDeath":check(b.unconscious&&e.verified===true,"death not established");actualDeath(s);break;
 case "externalRevive":check(b.dead&&e.verified===true&&int(e.hp,1,297)&&e.scene===b.scene,"revival unverified");b.dead=false;b.hp=e.hp;s.pending=null;break;
 default:throw Error("unknown event");
 }
}
export function step(s,e){const next=structuredClone(s);mutate(next,e);Object.assign(s,next);return s}

// Selected static local engagement policy. Distance/visibility are conditional
// fixture inputs; no automatic movement, destination or offsite pursuit.
export const portfolios={
 raw:{withheld:[],charter:true,study:false,ward:false,restrict:false},
 reviewed:{withheld:["clasp","calibrator","brooch"],charter:true,study:true,ward:true,restrict:false},
 method:{withheld:["clasp","calibrator","brooch"],charter:true,study:true,ward:true,restrict:true},
 sealed:{withheld:["clasp","calibrator","brooch"],charter:false,study:true,ward:true,restrict:true}
};
const comps={balanced:["fighter","paladin","cleric","wizard"],martial:["fighter","fighter","paladin","cleric"],caster:["fighter","cleric","wizard","wizard"]};
const hps={fighter:103,paladin:103,cleric:91,wizard:68},acs={fighter:19,paladin:20,cleric:18,wizard:15};
export function battle({composition="balanced",portfolio="raw",fresh=true,seed=1,rounds=20}={}){
 check(comps[composition]&&portfolios[portfolio]&&int(rounds,1,20),"invalid battle profile");
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)},dice=(n,d)=>Array.from({length:n},()=>die(d)).reduce((a,b)=>a+b,0);
 const d20=(adv=0)=>{const a=die(20);return adv>0?Math.max(a,die(20)):adv<0?Math.min(a,die(20)):a};
 const config=portfolios[portfolio],party=comps[composition].map((role,i)=>({id:"p"+i,role,hp:hps[role],ac:acs[role],title:true,attackLimit:role==="fighter"?3:role==="paladin"?2:1,slots:(role==="cleric"||role==="wizard"?[0,4,3,3,3,2,1]:[0,0,0,0,0,0,0]).map((n,j)=>Math.max(0,(fresh?n:Math.floor(n/2))-(role==="wizard"&&j===1?1:0))),wind:role==="fighter"?(fresh?4:2):0,lay:role==="paladin"?(fresh?55:27):0}));
 const cleric=party.find(p=>p.role==="cleric"),wards=config.ward?party.filter(p=>p.hp<=100).slice(0,cleric.slots[4]).map(p=>p.id):[];cleric.slots[4]-=wards.length;
 const s=createExecutioner({party,withheld:config.withheld,charter:config.charter,noticeLearned:config.study?party.map(p=>p.id):[],restricted:config.restrict?party.map(p=>p.id):[],preWard:wards,verifiedPrepared:true});
 if(!fresh)for(const p of Object.values(s.pcs))p.hp=Math.floor(p.max/2);
 const ids=Object.keys(s.pcs),p=id=>s.pcs[id],go=(type,e)=>step(s,{type,...e}),targets=method=>ids.filter(id=>allowed(s,id,method)).sort((a,b)=>p(a).hp-p(b).hp||a.localeCompare(b));
 const stats={outcome:"round-limit",firstDeath:false,rounds:0};
 const saveRoll=(id,kind)=>({rolls:[die(20),die(20)],mod:kind==="gaze"?(p(id).role==="fighter"?7:p(id).role==="wizard"?2:3):p(id).role==="wizard"?2:1});
 function bossTurn(){
  if(s.noticeUntil===null){go("notice",{audible:true});return}
  if(s.boss.hp<=250&&s.boss.aid)go("aid",{amount:dice(4,8)+10});
  for(let i=0;i<2;i++){
   const bow=targets("bow")[0],id=targets("sword")[0];
   if(i===0&&bow){go("bow",{target:bow,visible:true,distance:5,...saveRoll(bow,"bow"),piercing:dice(4,8)+6,radiant:dice(8,8)});continue}
   if(!id)break;const r=d20(p(id).blindUntil>s.clock?1:0),m=r===20?2:1;
   go("sword",{target:id,visible:true,distance:5,ranged:false,roll:r,slash:dice(4*m,6)+8,radiant:dice(8*m,8)});
  }
 }
 function pcTurn(id){
  const role=p(id).role;
  if(role==="fighter"&&p(id).wind&&p(id).max-p(id).hp>=20)go("heal",{id,target:id,kind:"wind",visible:true,distance:0,amount:11+die(10)});
  if(role==="paladin"&&p(id).lay){const t=ids.filter(x=>!p(x).dead&&p(x).hp<=35).sort((x,y)=>p(x).hp-p(y).hp)[0];if(t)go("heal",{id,target:t,kind:"lay",visible:true,distance:5,amount:Math.min(p(id).lay,p(t).max-p(t).hp,25)})}
  if(role==="cleric"){const t=ids.filter(x=>!p(x).dead&&p(x).hp<=35).sort((x,y)=>p(x).hp-p(y).hp)[0],slot=[3,2,1].find(n=>p(id).slots[n]);if(t&&slot)go("heal",{id,target:t,kind:"word",slot,visible:true,distance:5,amount:dice(2*slot,4)+5})}
  if(s.clock<s.noticeUntil){
   // Study warnings on actual first safe turn, not an automatic prebuff.
   if(config.study){const ally=ids.find(x=>x!==id&&living(p(x))&&!s.warnings[x]);go("study",{id,seesOrHears:true,distance:5,ally,hears:true,allyDistance:5})}
   return;
  }
  if(role==="wizard"&&p(id).slots[6]){
   const rolls=[die(20),die(20)],mod=6;go("pcSpell",{id,visible:true,distance:5,dc:17,rolls,mod,slot:6,half:true,useLR:Math.max(...rolls)+mod<17&&s.boss.lr>0,lethal:true,parts:[["lightning",dice(10,8)]]});return;
  }
  // The Solar is radiant/poison immune; Paladin's selected radiant rider grants no HP damage.
  const hits=Array.from({length:p(id).attackLimit},()=>{const roll=d20(p(id).blindUntil>s.clock||p(id).prone||role==="wizard"?-1:0),m=roll===20?2:1;return {roll,bonus:role==="cleric"?7:9,lethal:true,parts:role==="fighter"?[["slashing",dice(2*m,6)+5]]:role==="paladin"?[["slashing",dice(m,8)+7],["radiant",dice(m,8)]]:role==="cleric"?[["bludgeoning",dice(m,6)+3]]:[["fire",dice(3*m,10)]]}});
  go("pcAttack",{id,visible:true,distance:5,range:role==="wizard"?120:5,hits});
 }
 outer:for(let i=0;i<rounds;i++){
  for(const id of s.order){
   go("start",{id});
   if(id==="boss"){if(living(s.boss))bossTurn()}
   else{
    if(!p(id).hp&&!p(id).dead&&!p(id).stable)go("deathSave",{id,roll:die(20)});
    if(living(p(id))){if(p(id).prone)p(id).prone=false;pcTurn(id)}
   }
   go("end",{id});
   if(s.boss.dead||s.boss.body>1){stats.firstDeath=true;stats.outcome=s.boss.body>1?"restored-offsite":s.pending?"pending-restoration":"permanent-defeat";break outer}
   if(id!=="boss"&&s.after&&s.boss.legendary&&!s.boss.gazeUsed){const t=targets("gaze")[0];if(t)go("gaze",{target:t,visible:true,distance:5,...saveRoll(t,"gaze")})}
  }
  if(ids.every(id=>p(id).dead||!p(id).hp&&p(id).stable)){stats.outcome="party-incapacitated";break}
 }
 stats.rounds=s.round;stats.standing=ids.filter(id=>living(p(id))).length;stats.deaths=ids.filter(id=>p(id).dead).length;
 return {s,stats};
}
