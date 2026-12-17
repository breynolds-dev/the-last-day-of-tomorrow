// Conditional actual-turn ENC-08 fixture; runtime ledger is separate authority.
const check=(x,m)=>{if(!x)throw Error(m)},int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const gallery="LOC-CI-03",throne="LOC-CI-04",energy="LOC-CI-05",keys=["life","form","power","rule"];
const actor=(s,id)=>id==="boss"?s.boss:s.pcs[id],alive=p=>p&&!p.dead&&p.hp>0;
const local=(s,id)=>s.pcs[id]?.scene===s.boss.scene;
const incapacitated=(s,p)=>p.incapUntil>=p.turnNumber&&p.incapUntil>0;
const log=(s,type,data={})=>s.log.push({type,round:s.round,...data});
export const bellActive=s=>s.bell.until>s.clock&&s.bell.inRange;
export const anchorActive=(s,k)=>s.anchors[k].connected&&!s.anchors[k].suppressed&&!(["life","form"].includes(k)&&bellActive(s));
const canAct=(s,id)=>alive(actor(s,id))&&(id==="boss"||!incapacitated(s,actor(s,id)));
const ready=(s,id)=>{check(s.turn?.id===id&&canAct(s,id),"not active or incapacitated");return s.turn};
const spend=(s,id,key="action")=>{const t=ready(s,id);check(t[key],"action spent");t[key]=false};
const geometry=(s,id,e,max)=>check(local(s,id)&&e.visible===true&&int(e.distance,0,max),"local visible range not established");
const eligible=(s,id)=>s.hostile&&local(s,id)&&alive(s.pcs[id]);
function diceRoll(e,adv=false,dis=false){check(Array.isArray(e.rolls)&&e.rolls.length===2&&e.rolls.every(n=>int(n,1,20)),"two dice required");return adv===dis?e.rolls[0]:adv?Math.max(...e.rolls):Math.min(...e.rolls)}
export function createMalachar({party,scene=gallery,cut=[],divine=[],learned=[],bellHolder=null,swordHolder=null,shearsHolder=null,verified=false,sourceConnected=true,hostile=true}={}){
 check(Array.isArray(party)&&party.length&&party.every(p=>typeof p.id==="string"&&p.id!=="boss"&&int(p.hp,1,300)&&int(p.ac,1,30)),"invalid party");
 const pcs=Object.fromEntries(party.map(p=>[p.id,{...p,max:p.hp,scene:p.scene??scene,dead:false,stable:false,fails:0,success:0,temp:p.temp??0,ward:0,incapUntil:0,turnNumber:0,divine:divine.includes(p.id)}]));
 check(Object.keys(pcs).length===party.length&&cut.every(k=>keys.includes(k))&&[...divine,...learned,...[bellHolder,swordHolder,shearsHolder].filter(Boolean)].every(id=>pcs[id]),"invalid preparation");
 check(verified||(!cut.length&&!divine.length&&!learned.length&&!bellHolder&&!swordHolder&&!shearsHolder&&sourceConnected&&hostile),"unverified assumptions");
 return {pcs,boss:{hp:450,max:450,ac:24,scene,dead:false,unconscious:false,pending:false,body:1,lr:4,legendary:0,legendaryScepter:false,explained:false,reaction:false,counter:3,catastrophe:true,scepter:true,spells:{pwk:1,disintegrate:1,meteor:1}},anchors:Object.fromEntries(keys.map(k=>[k,{connected:!cut.includes(k),suppressed:false,hp:60,progress:0,repair:0,durable:false}])),sourceConnected,hostile,agreement:false,exchanges:0,learned:[...learned],warnings:{},bell:{holder:bellHolder,spent:false,until:0,inRange:false},sword:{holder:swordHolder,spent:false},shears:{holder:shearsHolder,spent:false},clock:0,round:0,cursor:0,order:["boss",...Object.keys(pcs)],turn:null,after:null,log:[]};
}
function sever(s,k,durable=false){const a=s.anchors[k];a.connected=false;a.progress=0;a.repair=0;a.durable=a.durable||durable;if(k==="life")s.boss.pending=false;log(s,"sever",{key:k,durable:a.durable})}
function death(s){const b=s.boss;b.hp=0;b.dead=true;b.unconscious=false;b.legendary=0;b.reaction=false;b.pending=s.anchors.life.connected;log(s,"body-death",{body:b.body,pending:b.pending})}
function bossDamage(s,id,n,lethal=true){
 check(int(n,0,500)&&alive(s.boss),"invalid boss damage");if(anchorActive(s,"form")&&!s.pcs[id].divine){log(s,"form-block",{id,n});return}
 const b=s.boss,old=b.hp;b.hp=Math.max(0,b.hp-n);log(s,"boss-damage",{hp:old-b.hp});if(!b.hp){if(lethal)death(s);else{b.unconscious=true;b.legendary=0;b.reaction=false}}
}
function pcDeath(s,id){const p=s.pcs[id];p.dead=true;p.hp=0;p.stable=false;log(s,"pc-death",{id})}
function instant(s,id){const p=s.pcs[id];if(p.ward>s.clock){p.ward=0;log(s,"ward",{id,kind:"instant"});return}pcDeath(s,id)}
function damage(s,id,n,crit=false){
 const p=s.pcs[id];if(p.dead||!n)return;const old=p.hp,absorb=Math.min(p.temp,n);p.temp-=absorb;n-=absorb;if(!n)return;
 if(old&&n>=old&&p.ward>s.clock){p.hp=1;p.ward=0;log(s,"ward",{id,kind:"damage"});return}
 if(n-old>=p.max){pcDeath(s,id);return}
 p.hp=Math.max(0,old-n);
 if(old&&!p.hp){p.prone=true;p.fails=0;p.success=0;p.stable=false;log(s,"down",{id})}
 else if(!old){p.stable=false;p.fails+=crit?2:1;if(p.fails>=3)pcDeath(s,id)}
}
function heal(s,id,n){const p=s.pcs[id];check(p&&!p.dead&&int(n,1,100),"healing unavailable");const down=!p.hp;p.hp=Math.min(p.max,p.hp+n);if(down){p.fails=0;p.success=0;p.stable=false;log(s,"revived",{id})}}
function save(s,id,e,kind,dc){check(int(e.mod,-5,30),"invalid save mod");const warning=!!s.warnings[id]&&["catastrophe","explain"].includes(kind);if(warning)delete s.warnings[id];const total=diceRoll(e,warning||e.adv===true,e.dis===true)+e.mod;log(s,"save",{id,kind,warning,total,dc});return total>=dc}
function scepter(s,e){
 check(s.boss.scepter&&eligible(s,e.target),"scepter unavailable");geometry(s,e.target,e,10);const p=s.pcs[e.target],r=diceRoll(e,p.prone&&e.distance<=5||e.adv===true,e.dis===true),crit=r===20;
 check(int(e.damage,crit?26:17,crit?152:80)&&[0,2,5].includes(e.cover??0),"invalid scepter roll");
 if(r===20||r!==1&&r+17>=p.ac+(e.cover??0))damage(s,e.target,e.damage,crit);log(s,"scepter",{id:e.target});
}
function legend(s){check(!s.turn&&s.after&&s.after!=="boss"&&alive(s.boss)&&s.boss.legendary>0,"legendary unavailable");s.after=null;s.boss.legendary--}
function hostility(s){s.hostile=true;s.agreement=false;s.exchanges=0}
function counter(s,id,e){if(!e.counter)return false;const b=s.boss;check(alive(b)&&s.hostile&&b.reaction&&b.counter>0&&e.counter.components===true,"counter unavailable");geometry(s,id,e.counter,60);b.counter--;b.reaction=false;const blocked=!save(s,id,e.counter,"counter",27);log(s,"counter",{id,blocked});return blocked}
function mutate(s,e){
 const b=s.boss,p=s.pcs[e.id],t=s.turn,a=s.anchors[e.key];
 switch(e.type){
 case "start":{
  check(!t&&s.order[s.cursor]===e.id,"initiative order");if(s.cursor===0){s.round++;s.clock=(s.round-1)*6}
  s.after=null;for(const k of Object.keys(s.warnings))if(s.warnings[k]===e.id)delete s.warnings[k];
  if(e.id==="boss"){
   if(b.dead&&b.pending&&anchorActive(s,"life")){b.dead=false;b.pending=false;b.hp=450;b.scene=gallery;b.body++;log(s,"restore",{body:b.body})}
   if(alive(b)){b.legendary=3;b.legendaryScepter=false;b.explained=false;b.reaction=true;if(anchorActive(s,"power")&&s.sourceConnected)b.hp=Math.min(450,b.hp+100);if(!b.catastrophe){check(int(e.recharge,1,6),"recharge roll required");b.catastrophe=e.recharge>=5}}
  }
  if(p)p.turnNumber++;s.turn={id:e.id,action:canAct(s,e.id),bonus:canAct(s,e.id),attacks:0,slotted:false};break;
 }
 case "end":check(t?.id===e.id,"wrong turn");if(p&&!p.hp&&!p.dead&&!p.stable)check(t.deathSaved,"death save required");if(p&&p.incapUntil<=p.turnNumber)p.incapUntil=0;s.turn=null;s.after=p&&!p.dead?e.id:null;s.cursor=(s.cursor+1)%s.order.length;break;
 case "scepter":ready(s,"boss");check(t.attacks<2&&(t.action||t.attacks>0),"multiattack unavailable");if(!t.attacks)spend(s,"boss");t.attacks++;scepter(s,e);break;
 case "legendScepter":check(!b.legendaryScepter,"legendary scepter spent");legend(s);b.legendaryScepter=true;scepter(s,e);break;
 case "rebuke":check(eligible(s,e.target)&&int(e.damage,6,48),"rebuke unavailable");geometry(s,e.target,e,60);legend(s);damage(s,e.target,save(s,e.target,e,"rebuke",25)?Math.floor(e.damage/2):e.damage);break;
 case "explain":check(eligible(s,e.target)&&!b.explained&&local(s,e.target)&&e.hearing===true&&int(e.distance,0,30),"explanation unavailable");legend(s);b.explained=true;if(!save(s,e.target,e,"explain",22))s.pcs[e.target].incapUntil=s.pcs[e.target].turnNumber+1;break;
 case "teleport":check(s.hostile&&e.visible===true&&e.unoccupied===true&&int(e.distance,0,60)&&e.scene===b.scene&&Array.isArray(e.destination)&&e.destination.length===2&&e.destination.every(Number.isFinite),"teleport unavailable");legend(s);b.position=[...e.destination];break;
 case "catastrophe":case "meteor":{
  const cat=e.type==="catastrophe";check(s.hostile&&(cat?b.catastrophe&&b.scepter&&e.telegraphed===true:b.spells.meteor>0),"area unavailable");
  check(e.exactArea===true&&Array.isArray(e.saves)&&e.saves.length>0&&new Set(e.saves.map(x=>x.id)).size===e.saves.length&&e.saves.every(x=>s.pcs[x.id]&&local(s,x.id)&&!s.pcs[x.id].dead&&x.inArea===true),"area evidence required");
  check(cat?int(e.damage,20,120):int(e.fire,20,120)&&int(e.bludgeoning,20,120)&&e.fourVisiblePoints===true&&e.objectsResolved===true,"invalid area damage/evidence");
  spend(s,"boss");if(cat)b.catastrophe=false;else b.spells.meteor--;
  for(const q of e.saves){const n=cat?e.damage:e.fire+e.bludgeoning;damage(s,q.id,save(s,q.id,q,cat?"catastrophe":"meteor",cat?25:27)?Math.floor(n/2):n)}break;
 }
 case "pwk":case "disintegrate":{
  check(eligible(s,e.target)&&b.spells[e.type]>0,"daily spell unavailable");geometry(s,e.target,e,60);spend(s,"boss");b.spells[e.type]--;const q=s.pcs[e.target];
  if(e.type==="pwk"){if(q.hp<=100)instant(s,e.target);else{check(int(e.damage,12,144),"invalid psychic roll");damage(s,e.target,e.damage)}}
  else{check(int(e.damage,50,100),"invalid force roll");if(!save(s,e.target,e,"disintegrate",27)){damage(s,e.target,e.damage);if(!q.hp){if(!q.dead)pcDeath(s,e.target);q.disintegrated=true}}}break;
 }
 case "study":check(p&&s.learned.includes(e.id)&&local(s,e.id)&&e.seesOrHears===true&&int(e.distance,0,60),"study unavailable");if(e.ally!==undefined)check(e.ally!==e.id&&alive(s.pcs[e.ally])&&local(s,e.ally)&&e.signal===true&&int(e.allyDistance,0,30),"ally unavailable");spend(s,e.id);for(const id of [e.id,e.ally].filter(Boolean))if(!s.warnings[id])s.warnings[id]=e.id;break;
 case "attack":{
  check(p&&alive(b)&&Array.isArray(e.hits)&&e.hits.length&&e.hits.length<=(p.attackLimit??1)&&[5,80,150].includes(e.range)&&[0,2,5].includes(e.cover??0),"invalid attack");geometry(s,e.id,e,e.range);spend(s,e.id);hostility(s);
  for(const h of e.hits){if(!alive(b))break;check(int(h.bonus,-5,30)&&int(h.damage,0,200),"invalid attack roll");const r=diceRoll(h,h.adv===true,p.prone||h.dis===true);
   if(r===20||r!==1&&r+h.bonus>=24+(e.cover??0)){
    if(h.execute){check(s.sword.holder===e.id&&!s.sword.spent&&e.range===5&&e.attuned===true,"sword unavailable");s.sword.spent=true;if(anchorActive(s,"form"))log(s,"execution-blocked");else death(s)}
    else bossDamage(s,e.id,h.damage,h.lethal!==false)
   }else check(!h.execute,"execution requires a hit");
  }break;
 }
 case "spell":{
  check(p&&alive(b)&&p.slots?.[e.slot]>0&&!t?.slotted&&int(e.dc,1,30)&&["dex","con","wis"].includes(e.save)&&int(e.damage,0,200),"invalid PC spell");geometry(s,e.id,e,e.range??60);spend(s,e.id);hostility(s);if(counter(s,e.id,e))break;
  p.slots[e.slot]--;t.slotted=true;const mod={dex:13,con:16,wis:15}[e.save],success=diceRoll(e,true,false)+mod>=e.dc;
  check(!e.lr||!success&&b.lr>0,"LR unavailable");if(e.lr)b.lr--;bossDamage(s,e.id,success||e.lr?e.half?Math.floor(e.damage/2):0:e.damage);break;
 }
 case "heal":{
  const q=s.pcs[e.target];check(p&&q&&!q.dead&&p.scene===q.scene&&e.visible===true,"healing unavailable");
  if(e.kind==="wind"){check(e.id===e.target&&p.role==="fighter"&&p.wind>0&&int(e.amount,12,21),"wind unavailable");spend(s,e.id,"bonus");p.wind--}
  else if(e.kind==="lay"){check(p.role==="paladin"&&int(e.distance,0,5)&&int(e.amount,1,p.lay),"lay unavailable");spend(s,e.id,"bonus");p.lay-=e.amount}
  else{check(e.kind==="word"&&p.role==="cleric"&&int(e.slot,1,3)&&p.slots[e.slot]>0&&!t?.slotted&&int(e.distance,0,60)&&int(e.amount,2*e.slot+5,8*e.slot+5),"word unavailable");spend(s,e.id,"bonus");if(counter(s,e.id,e))break;p.slots[e.slot]--;t.slotted=true}heal(s,e.target,e.amount);break;
 }
 case "ward":check(p?.role==="cleric"&&s.pcs[e.target]&&!s.pcs[e.target].dead&&p.scene===s.pcs[e.target].scene&&e.visible===true&&int(e.distance,0,5)&&p.slots[4]>0&&!t?.slotted,"ward unavailable");spend(s,e.id);p.slots[4]--;t.slotted=true;s.pcs[e.target].ward=s.clock+28800;break;
 case "deathSave":check(p&&!p.dead&&!p.hp&&!p.stable&&t?.id===e.id&&!t.deathSaved&&int(e.roll,1,20),"death save unavailable");t.deathSaved=true;if(e.roll===20){heal(s,e.id,1);t.action=t.bonus=!incapacitated(s,p)}else if(e.roll<10){p.fails+=e.roll===1?2:1;if(p.fails>=3)pcDeath(s,e.id)}else if(++p.success>=3){p.stable=true;p.fails=0;p.success=0}break;
 case "stand":ready(s,e.id);check(p?.prone&&e.movementAvailable===true,"stand unavailable");p.prone=false;break;
 case "disconnect":check(p&&a?.connected&&p.scene===gallery&&e.access===true&&int(e.distance,0,5),"housing inaccessible");spend(s,e.id);if(++a.progress>=(e.key==="power"?1:2))sever(s,e.key);break;
 case "housingAttack":{check(p&&a?.hp>0&&p.scene===gallery&&e.access===true&&int(e.distance,0,5)&&int(e.bonus,-5,30)&&int(e.damage,0,200),"housing inaccessible");spend(s,e.id);const r=diceRoll(e,false,p.prone);if((r===20||r!==1&&r+e.bonus>=20)&&e.damage>=10&&!["poison","psychic"].includes(e.damageType)){a.hp=Math.max(0,a.hp-e.damage);if(!a.hp)sever(s,e.key,true)}break}
 case "repair":check(e.id==="boss"&&a&&!a.connected&&!a.durable&&a.hp>0&&b.scene===gallery&&e.access===true&&int(e.distance,0,5)&&s.hostile,"repair unavailable");spend(s,"boss");if(++a.repair===2){a.connected=true;a.progress=0;a.repair=0}break;
 case "suppress":check(a&&e.verified===true&&typeof e.on==="boolean","suppression unverified");a.suppressed=e.on;break;
 case "bell":check(p&&s.bell.holder===e.id&&!s.bell.spent&&e.magicLegal===true&&typeof e.inRange==="boolean","bell unavailable");spend(s,e.id);s.bell.spent=true;s.bell.until=s.clock+60;s.bell.inRange=e.inRange;break;
 case "bellRange":check(s.bell.spent&&e.verified===true&&typeof e.inRange==="boolean","bell range unverified");s.bell.inRange=e.inRange;break;
 case "shears":check(p&&s.shears.holder===e.id&&!s.shears.spent&&a?.connected&&p.scene===gallery&&e.identified===true&&e.magicLegal===true&&e.access===true&&int(e.distance,0,5),"shears unavailable");spend(s,e.id);s.shears.spent=true;sever(s,e.key,true);break;
 case "legalRule":check(p&&p.scene===gallery&&a===s.anchors.rule&&e.authenticated===true&&e.scope===true&&e.access===true&&int(e.distance,0,5),"rule order unverified");spend(s,e.id);if(++a.progress>=2)sever(s,"rule",true);break;
 case "cease":check(e.verified===true&&e.allParticipants===true,"cessation unverified");s.hostile=false;break;
 case "negotiate":check(p&&!s.hostile&&local(s,e.id)&&e.communication===true&&e.stage===["overload","consequence","alternative"][s.exchanges]&&e.evidence===true,"exchange invalid");if(e.stage==="alternative")check(e.capacity===true&&e.timing===true,"safe alternative not demonstrated");spend(s,e.id);s.exchanges++;break;
 case "agree":ready(s,"boss");check(!s.hostile&&s.exchanges===3&&e.consent===true,"agreement not established");s.agreement=true;break;
 case "surrender":check(e.id==="boss"&&s.agreement&&!s.hostile&&b.scepter&&e.custody===true,"surrender unavailable");spend(s,"boss");b.scepter=false;break;
 case "sourceState":check(!t&&e.verified===true&&typeof e.connected==="boolean","actual ledger source state required");s.sourceConnected=e.connected;break;
 case "travel":check(!t&&actor(s,e.id)&&e.verified===true&&e.actualTravel===true&&typeof e.scene==="string"&&e.scene!==actor(s,e.id).scene&&!actor(s,e.id).dead,"travel unverified");actor(s,e.id).scene=e.scene;break;
 case "actualDeath":check(b.unconscious&&e.verified===true,"death not established");death(s);break;
 case "externalRevive":check(b.dead&&e.verified===true&&int(e.hp,1,450),"revival unverified");b.dead=false;b.pending=false;b.hp=e.hp;break;
 default:throw Error("unsupported event");
 }
}
export function malacharStep(s,e){const n=structuredClone(s);mutate(n,e);Object.assign(s,n);return s}

export const portfolios={
 raw:{cut:[],divine:[],learned:false},
 power:{cut:["power"],divine:[],learned:false},
 formPower:{cut:["form","power"],divine:[],learned:true},
 all:{cut:["life","form","power","rule"],divine:[],learned:true},
 divine:{cut:["life","power"],divine:["p0","p1"],learned:true}
};
export function malacharBattle({portfolio="raw",fresh=true,seed=1}={}){
 const cfg=portfolios[portfolio];check(cfg,"unknown portfolio");
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)},dice=(n,d)=>Array.from({length:n},()=>die(d)).reduce((a,b)=>a+b,0),rolls=()=>[die(20),die(20)];
 const party=["fighter","paladin","cleric","wizard"].map((role,i)=>({id:"p"+i,role,hp:[103,103,91,68][i],ac:[19,20,18,15][i],attackLimit:[3,2,1,1][i],wind:fresh?4:2,lay:fresh?55:27,slots:(i>=2?[0,4,3,3,3,2,1]:[0,0,0,0,0,0,0]).map(n=>fresh?n:Math.floor(n/2))}));
 const names=party.map(p=>p.id),s=createMalachar({party,verified:true,cut:cfg.cut,divine:cfg.divine,learned:cfg.learned?names:[]});
 if(!fresh)for(const p of Object.values(s.pcs))p.hp=Math.floor(p.max/2);
 const p=id=>s.pcs[id],go=(type,e={})=>malacharStep(s,{type,...e}),targets=()=>names.filter(id=>eligible(s,id)).sort((a,b)=>p(a).hp-p(b).hp||a.localeCompare(b));
 const save=(id,kind)=>({rolls:rolls(),mod:kind==="wis"?[1,3,8,5][names.indexOf(id)]:kind==="dex"?[2,1,1,2][names.indexOf(id)]:[7,3,3,2][names.indexOf(id)]});
 function strike(type,id){const rr=rolls(),r=p(id).prone?Math.max(...rr):rr[0],c=r===20?2:1;go(type,{target:id,visible:true,distance:5,rolls:rr,damage:dice(9*c,8)+8})}
 function counter(id){return s.boss.reaction&&s.boss.counter?{...save(id,"con"),visible:true,distance:5,components:true}:undefined}
 function bossTurn(){
  const target=targets()[0];if(!target)return;
  if(s.boss.spells.pwk&&p(target).hp<=100){go("pwk",{target,visible:true,distance:5});return}
  if(s.boss.catastrophe&&targets().length>=2){go("catastrophe",{telegraphed:true,exactArea:true,saves:targets().filter((_,i)=>i<2).map(id=>({id,inArea:true,...save(id,"dex")})),damage:dice(20,6)});return}
  if(s.boss.spells.disintegrate){go("disintegrate",{target,visible:true,distance:5,...save(target,"dex"),damage:dice(10,6)+40});return}
  for(let i=0;i<2;i++){const id=targets()[0];if(id)strike("scepter",id)}
 }
 function pcTurn(id){
  const a=p(id),role=a.role;
  if(a.prone)go("stand",{id,movementAvailable:true});
  if(role==="fighter"&&a.wind&&a.max-a.hp>=20)go("heal",{id,target:id,kind:"wind",visible:true,distance:0,amount:11+die(10)});
  const needy=names.filter(k=>!p(k).dead&&p(k).hp<=35).sort((x,y)=>p(x).hp-p(y).hp)[0];
  if(role==="paladin"&&a.lay&&needy)go("heal",{id,target:needy,kind:"lay",visible:true,distance:5,amount:Math.min(a.lay,p(needy).max-p(needy).hp,25)});
  if(role==="cleric"&&needy){const slot=[3,2,1].find(n=>a.slots[n]);if(slot)go("heal",{id,target:needy,kind:"word",visible:true,distance:5,slot,amount:dice(2*slot,4)+5,counter:counter(id)})}
  if(!alive(s.boss)||!local(s,id))return;
  // Selected warning policy spends actual action while Form blocks ordinary hits.
  if(cfg.learned&&!a.divine&&anchorActive(s,"form")&&!s.warnings[id]){
   const ally=names.find(k=>k!==id&&alive(p(k))&&!s.warnings[k]);go("study",{id,ally,distance:5,seesOrHears:true,allyDistance:5,signal:true});return;
  }
  if(role==="wizard"&&a.slots[6]&&!s.turn.slotted){const rr=rolls();go("spell",{id,visible:true,distance:5,range:60,slot:6,save:"dex",dc:17,rolls:rr,lr:Math.max(...rr)+13<17&&s.boss.lr>0&&!anchorActive(s,"form"),half:false,damage:dice(10,6)+40,counter:counter(id)});return}
  const hits=Array.from({length:a.attackLimit},()=>{const rr=rolls(),dis=role==="cleric"||role==="wizard",c=(dis?Math.min(...rr):rr[0])===20?2:1;return {rolls:rr,dis,bonus:role==="cleric"?6:9,damage:dice(c*(role==="wizard"?3:1),role==="wizard"?10:8)+(role==="wizard"?0:role==="cleric"?2:5)}});
  go("attack",{id,visible:true,distance:5,range:role==="wizard"?150:role==="cleric"?80:5,hits});
 }
 let outcome="round-limit";
 outer:for(let r=0;r<20;r++)for(const id of s.order){
  go("start",{id,recharge:die(6)});
  if(id==="boss"&&alive(s.boss))bossTurn();
  else if(id!=="boss"){
   if(canAct(s,id))pcTurn(id);
   else if(!p(id).dead&&!p(id).hp&&!p(id).stable)go("deathSave",{id,roll:die(20)});
  }
  go("end",{id});
  if(!alive(s.boss)&&!s.boss.pending){outcome="body-defeated";break outer}
  if(!names.some(k=>alive(p(k)))){outcome="incapacitated";break outer}
  if(id!=="boss"&&s.after&&s.boss.legendary&&alive(s.boss)){
   const k=targets()[0];if(k){if(!s.boss.legendaryScepter)strike("legendScepter",k);else if(!s.boss.explained)go("explain",{target:k,hearing:true,distance:5,...save(k,"wis")});else go("rebuke",{target:k,visible:true,distance:5,...save(k,"wis"),damage:dice(6,8)})}
  }
  if(!names.some(k=>alive(p(k)))){outcome="incapacitated";break outer}
 }
 return {outcome,rounds:s.round,deaths:names.filter(k=>p(k).dead).length,standing:names.filter(k=>alive(p(k))).length,damage:s.log.filter(x=>x.type==="boss-damage").reduce((n,x)=>n+x.hp,0),blocked:s.log.filter(x=>x.type==="form-block").length,returns:s.boss.body-1,spells:3-Object.values(s.boss.spells).reduce((a,b)=>a+b,0),counters:3-s.boss.counter};
}
